import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { join } from 'node:path';
import { getConfig } from 'libs/config/get-config';
import { LinkGatewayController } from './link-gateway.controller';

@Module({
  imports: [
    ClientsModule.register([
      {
        name: 'LINK_PACKAGE',
        transport: Transport.GRPC,
        options: {
          package: 'link',
          protoPath: join(process.cwd(), 'libs/proto/link.proto'),
          url: `${getConfig('LINK_GRPC_URL')}:${getConfig('LINK_GRPC_PORT')}`,
          loader: { keepCase: true },
        },
      },
    ]),
  ],
  controllers: [LinkGatewayController],
})
export class GatewayModule {}
