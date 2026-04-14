import { customAlphabet } from 'nanoid';
import { getConfig } from 'libs/config/get-config';

/** 0-9, a-z, A-Z — URL path–safe, no hyphen/underscore. */
const ALPHABET =
  '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

let generator: ReturnType<typeof customAlphabet> | null = null;

function getGenerator(): ReturnType<typeof customAlphabet> {
  if (!generator) {
    const len = Number.parseInt(getConfig('NANOID_LENGTH'), 10) || 8;
    generator = customAlphabet(ALPHABET, len);
  }
  return generator;
}

export function generateShortCode(): string {
  return getGenerator()();
}
