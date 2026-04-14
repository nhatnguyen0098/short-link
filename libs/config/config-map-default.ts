import { EnvironmentVariableKey } from './type';

export const configMap: { [key in EnvironmentVariableKey]: string } = {
  PORT: '3000',
  LINK_GRPC_URL: '127.0.0.1',
  LINK_GRPC_PORT: '50051',
  DATABASE_URL: 'postgresql://postgres:postgres@127.0.0.1:5432/shortlink',
  REDIS_URL: 'redis://127.0.0.1:6379',
  SHORT_LINK_BASE_URL: 'http://localhost:3000',
  REDIS_CACHE_TTL_SECONDS: '86400',
  NANOID_LENGTH: '8',
};
