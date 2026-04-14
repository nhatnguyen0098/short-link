import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { join } from 'node:path';
import { getConfig } from 'libs/config/get-config';
import { LinkServiceAppModule } from './link-service.module';

async function bootstrap() {
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    LinkServiceAppModule,
    {
      transport: Transport.GRPC,
      options: {
        package: 'link',
        protoPath: join(process.cwd(), 'libs/proto/link.proto'),
        url: `0.0.0.0:${getConfig('LINK_GRPC_PORT')}`,
        loader: { keepCase: true },
      },
    },
  );
  await app.listen();
}

void bootstrap();
