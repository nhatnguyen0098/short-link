import 'dotenv/config';
import type { EnvironmentVariableKey } from './type';
import { configMap } from './config-map-default';

const hasEnvConfig = (value: string | undefined): value is string =>
  value !== undefined && value.trim().length > 0;

export const getConfig = (configKey: EnvironmentVariableKey): string => {
  const configuredValue = process.env[configKey];
  if (hasEnvConfig(configuredValue)) return configuredValue;

  return configMap[configKey];
};
