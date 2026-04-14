import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpException,
  HttpStatus,
  Inject,
  OnModuleInit,
  Param,
  Post,
  Res,
} from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import type { Response } from 'express';
import { firstValueFrom } from 'rxjs';
import { CreateLinkDto } from './dto/create-link.dto';

/** Must match proto field names when loader.keepCase is true (see gateway.module). */
interface LinkServiceClient {
  CreateShortLink(data: {
    original_url: string;
  }): ReturnType<() => import('rxjs').Observable<GrpcCreateResponse>>;
  ResolveShortLink(data: {
    short_code: string;
  }): ReturnType<() => import('rxjs').Observable<GrpcResolveResponse>>;
}

type GrpcCreateResponse = {
  short_code?: string;
  short_url?: string;
  shortCode?: string;
  shortUrl?: string;
};

type GrpcResolveResponse = {
  original_url?: string;
  originalUrl?: string;
  found: boolean;
};

@Controller()
export class LinkGatewayController implements OnModuleInit {
  private linkGrpc!: LinkServiceClient;

  constructor(@Inject('LINK_PACKAGE') private readonly client: ClientGrpc) {}

  onModuleInit(): void {
    this.linkGrpc = this.client.getService<LinkServiceClient>('LinkService');
  }

  @Post('links')
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() body: CreateLinkDto): Promise<{
    short_code: string;
    short_url: string;
  }> {
    const res = await firstValueFrom(
      this.linkGrpc.CreateShortLink({ original_url: body.original_url }),
    );
    return {
      short_code: res.short_code ?? res.shortCode ?? '',
      short_url: res.short_url ?? res.shortUrl ?? '',
    };
  }

  @Get(':code')
  async resolve(
    @Param('code') code: string,
    @Res({ passthrough: false }) res: Response,
  ): Promise<void> {
    console.info('code', code);
    const result = await firstValueFrom(
      this.linkGrpc.ResolveShortLink({ short_code: code }),
    );
    if (!result.found) {
      throw new HttpException('Not Found', HttpStatus.NOT_FOUND);
    }
    const target = result.original_url ?? result.originalUrl;
    if (!target) {
      throw new HttpException('Not Found', HttpStatus.NOT_FOUND);
    }
    res.redirect(301, target);
  }
}
