import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto';

const KEY_LENGTH = 32;
const COST = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const PIN_DIGITS = 6;

export const newKey = (): string => randomBytes(24).toString('base64url');
export const newPin = (): string => String(randomInt(10 ** PIN_DIGITS)).padStart(PIN_DIGITS, '0');
/** Links and sessions are long random words. A plain hash is enough for them. */
export const fingerprint = (key: string): string => createHash('sha256').update(key).digest('hex');

const slowHash = (pin: string, salt: Buffer): Promise<Buffer> =>
  new Promise((resolve, reject) => {
    scrypt(pin, salt, KEY_LENGTH, COST, (error, key) => (error ? reject(error) : resolve(key)));
  });

/** A PIN is short, so its hash has to be slow and has its own salt. */
export async function hashPin(pin: string): Promise<string> {
  const salt = randomBytes(16);
  return `${salt.toString('hex')}:${(await slowHash(pin, salt)).toString('hex')}`;
}

export async function isPin(pin: string, stored: string): Promise<boolean> {
  const [salt = '', hash = ''] = stored.split(':');
  return timingSafeEqual(await slowHash(pin, Buffer.from(salt, 'hex')), Buffer.from(hash, 'hex'));
}
