import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { of } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { GatewayModule } from '../apps/gateway/gateway.module';

describe('Gateway (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const mockClient = {
      getService: () => ({
        CreateShortLink: () =>
          of({ short_code: 'a', short_url: 'http://localhost:3000/a' }),
        ResolveShortLink: () =>
          of({ original_url: 'https://example.com', found: true }),
      }),
    } as unknown as ClientGrpc;

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [GatewayModule],
    })
      .overrideProvider('LINK_PACKAGE')
      .useValue(mockClient)
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('POST /links creates short link', () => {
    return request(app.getHttpServer())
      .post('/links')
      .send({ original_url: 'https://example.com/path' })
      .expect(201)
      .expect((res) => {
        const body = res.body as { short_code: string; short_url: string };
        expect(body.short_code).toBe('a');
        expect(body.short_url).toBe('http://localhost:3000/a');
      });
  });

  it('GET /:code redirects when found', () => {
    return request(app.getHttpServer())
      .get('/x')
      .expect(302)
      .expect('Location', 'https://example.com');
  });
});
