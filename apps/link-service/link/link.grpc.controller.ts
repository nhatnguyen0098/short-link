import { Controller } from '@nestjs/common';
import { GrpcMethod, RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { LinkService } from './link.service';

/** Proto snake_case vs @grpc/proto-loader default camelCase in JS */
type CreateReq = { original_url?: string; originalUrl?: string };
type ResolveReq = { short_code?: string; shortCode?: string };

function pickOriginalUrl(data: CreateReq): string {
  return (data.original_url ?? data.originalUrl ?? '').trim();
}

function pickShortCode(data: ResolveReq): string {
  return (data.short_code ?? data.shortCode ?? '').trim();
}

@Controller()
export class LinkGrpcController {
  constructor(private readonly linkService: LinkService) {}

  @GrpcMethod('LinkService', 'CreateShortLink')
  async createShortLink(data: CreateReq): Promise<{
    short_code: string;
    short_url: string;
  }> {
    const originalUrl = pickOriginalUrl(data);
    if (!originalUrl) {
      throw new RpcException({
        code: status.INVALID_ARGUMENT,
        message: 'original_url is required',
      });
    }
    const { shortCode, shortUrl } =
      await this.linkService.createShortLink(originalUrl);
    return { short_code: shortCode, short_url: shortUrl };
  }

  @GrpcMethod('LinkService', 'ResolveShortLink')
  async resolveShortLink(data: ResolveReq): Promise<{
    original_url: string;
    found: boolean;
  }> {
    const r = await this.linkService.resolveShortLink(pickShortCode(data));
    return { original_url: r.originalUrl, found: r.found };
  }
}
