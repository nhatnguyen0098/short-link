import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { generateShortCode } from 'libs/short-code/generate-short-code';
import { getConfig } from 'libs/config/get-config';
import { RedisService } from 'libs/redis/redis.service';
import { Link } from './link.entity';

const cacheKey = (code: string): string => `short:url:${code}`;

const MAX_SHORT_CODE_ATTEMPTS = 12;

/** Same URL string after trim (DB stores this form for new rows). */
function normalizeOriginalUrl(input: string): string {
  return input.trim();
}

function isPostgresUniqueViolation(err: unknown): boolean {
  if (!(err instanceof QueryFailedError)) return false;
  const code = (err as QueryFailedError & { driverError?: { code?: string } })
    .driverError?.code;
  return code === '23505';
}

@Injectable()
export class LinkService {
  constructor(
    @InjectRepository(Link)
    private readonly linkRepo: Repository<Link>,
    private readonly redis: RedisService,
  ) {}

  private cacheTtlSeconds(): number {
    return Number.parseInt(getConfig('REDIS_CACHE_TTL_SECONDS'), 10) || 86400;
  }

  private shortUrlBase(): string {
    return getConfig('SHORT_LINK_BASE_URL').replace(/\/$/, '');
  }

  async createShortLink(
    originalUrl: string,
  ): Promise<{ shortCode: string; shortUrl: string }> {
    const normalized = normalizeOriginalUrl(originalUrl);
    if (!normalized) {
      throw new Error('original_url is empty');
    }

    const existing = await this.linkRepo.findOne({
      where: { originalUrl: normalized },
      order: { id: 'ASC' },
    });
    if (existing?.shortCode) {
      const ttl = this.cacheTtlSeconds();
      await this.redis.set(cacheKey(existing.shortCode), normalized, ttl);
      return {
        shortCode: existing.shortCode,
        shortUrl: `${this.shortUrlBase()}/${existing.shortCode}`,
      };
    }

    for (let i = 0; i < MAX_SHORT_CODE_ATTEMPTS; i++) {
      const shortCode = generateShortCode();
      try {
        const link = this.linkRepo.create({
          originalUrl: normalized,
          shortCode,
        });
        await this.linkRepo.save(link);

        await this.redis.set(
          cacheKey(shortCode),
          normalized,
          this.cacheTtlSeconds(),
        );

        const shortUrl = `${this.shortUrlBase()}/${shortCode}`;
        return { shortCode, shortUrl };
      } catch (err) {
        if (!isPostgresUniqueViolation(err)) {
          throw err;
        }
        const raced = await this.linkRepo.findOne({
          where: { originalUrl: normalized },
          order: { id: 'ASC' },
        });
        if (raced?.shortCode) {
          await this.redis.set(
            cacheKey(raced.shortCode),
            normalized,
            this.cacheTtlSeconds(),
          );
          return {
            shortCode: raced.shortCode,
            shortUrl: `${this.shortUrlBase()}/${raced.shortCode}`,
          };
        }
        continue;
      }
    }
    throw new Error('Could not allocate a unique short code');
  }

  async resolveShortLink(shortCode: string): Promise<{
    originalUrl: string;
    found: boolean;
  }> {
    const normalized = shortCode.trim();
    if (!normalized) {
      return { originalUrl: '', found: false };
    }

    const cached = await this.redis.get(cacheKey(normalized));
    if (cached) {
      return { originalUrl: cached, found: true };
    }

    const row = await this.linkRepo.findOne({
      where: { shortCode: normalized },
    });
    if (!row) {
      return { originalUrl: '', found: false };
    }

    await this.redis.set(
      cacheKey(normalized),
      row.originalUrl,
      this.cacheTtlSeconds(),
    );
    return { originalUrl: row.originalUrl, found: true };
  }
}
