import crypto from 'node:crypto';

const KEY_LENGTH = 64;
const PREFIX = 'scrypt';

/** Hashes a password with a random salt. Format: scrypt$<salt hex>$<hash hex>. */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, KEY_LENGTH);
  return `${PREFIX}$${salt.toString('hex')}$${hash.toString('hex')}`;
}

export function isPasswordHash(value: string): boolean {
  return value.startsWith(`${PREFIX}$`);
}

/** Constant-time comparison against a stored hash. Plain-text values never match. */
export function verifyPassword(password: string, stored: string): boolean {
  const [prefix, saltHex, hashHex] = stored.split('$');
  if (prefix !== PREFIX || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = crypto.scryptSync(password, Buffer.from(saltHex, 'hex'), expected.length);
  return crypto.timingSafeEqual(actual, expected);
}

// Used to keep response time similar when the email does not exist.
export const DUMMY_HASH = hashPassword('macar-dummy-password');
