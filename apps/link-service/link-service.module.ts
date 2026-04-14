import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { getConfig } from 'libs/config/get-config';
import { RedisModule } from 'libs/redis/redis.module';
import { Link } from './link/link.entity';
import { LinkModule } from './link/link.module';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: getConfig('DATABASE_URL'),
      entities: [Link],
      synchronize: true,
    }),
    RedisModule,
    LinkModule,
  ],
})
export class LinkServiceAppModule {}
