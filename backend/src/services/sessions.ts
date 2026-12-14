import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { User, UserRole } from '../types';

export const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

/** Only a SHA-256 hash of the token is stored, so a copy of the database cannot be used to sign in. */
export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function createSession(
  db: DatabaseSync,
  userId: string,
  now: number = Date.now(),
  ttlMs: number = SESSION_TTL_MS
): { token: string; expiresAt: string } {
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(new Date(now).toISOString());
  const token = `macar-${crypto.randomBytes(32).toString('hex')}`;
  const expiresAt = new Date(now + ttlMs).toISOString();
  db.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)').run(
    hashToken(token),
    userId,
    new Date(now).toISOString(),
    expiresAt
  );
  return { token, expiresAt };
}

export type SessionLookup = { status: 'ok'; user: User } | { status: 'invalid' } | { status: 'expired' };

export function findSessionUser(db: DatabaseSync, token: string, now: number = Date.now()): SessionLookup {
  const row = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.role, u.student_id, s.expires_at
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`
    )
    .get(hashToken(token)) as
    | { id: string; name: string; email: string; role: UserRole; student_id: string | null; expires_at: string }
    | undefined;

  if (!row) return { status: 'invalid' };
  if (new Date(row.expires_at).getTime() <= now) return { status: 'expired' };
  return {
    status: 'ok',
    user: { id: row.id, name: row.name, email: row.email, role: row.role, studentId: row.student_id },
  };
}

export function deleteSession(db: DatabaseSync, token: string): void {
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token));
}
