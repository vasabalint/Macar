import crypto from 'node:crypto';
import { Router } from 'express';
import { DatabaseSync } from 'node:sqlite';
import { getAllUsers } from '../db/repository';
import { createAuthenticateMiddleware } from '../middleware/authenticate';
import { UserRole } from '../types';
import { sendError, sendSuccess } from '../utils/respond';

export function createAuthRouter(db: DatabaseSync): Router {
  const router = Router();
  const authenticate = createAuthenticateMiddleware(db);

  // Public list of demo accounts (never exposes passwords or tokens)
  router.get('/users', (_req, res) => {
    return sendSuccess(res, 200, 'Platform users retrieved successfully.', getAllUsers(db));
  });

  // Login via email+password OR demo persona userId (demo persona switch)
  router.post('/login', (req, res) => {
    const body = req.body as Record<string, unknown> | null;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Request body must be a JSON object.', [
        { field: 'body', message: 'Provide { email, password } or { userId }.' },
      ]);
    }

    if (typeof body.userId === 'string' && body.userId.trim()) {
      const row = db
        .prepare('SELECT id, name, email, role, api_token, student_id FROM users WHERE id = ?')
        .get(body.userId.trim()) as
        | { id: string; name: string; email: string; role: UserRole; api_token: string | null; student_id: string | null }
        | undefined;

      if (!row) {
        return sendError(res, 401, 'UNAUTHORIZED', 'Unknown user account.');
      }

      let token = row.api_token;
      if (!token) {
        token = `macar-${crypto.randomBytes(12).toString('hex')}`;
        db.prepare('UPDATE users SET api_token = ? WHERE id = ?').run(token, row.id);
      }

      return sendSuccess(res, 200, 'Authenticated successfully.', {
        user: {
          id: row.id,
          name: row.name,
          email: row.email,
          role: row.role,
          studentId: row.student_id,
        },
        token,
      });
    }

    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email || !password) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Email and password are required.', [
        ...(!email ? [{ field: 'email', message: 'Email is required.' }] : []),
        ...(!password ? [{ field: 'password', message: 'Password is required.' }] : []),
      ]);
    }

    const row = db
      .prepare('SELECT id, name, email, password, role, api_token, student_id FROM users WHERE LOWER(email) = ?')
      .get(email) as
      | {
          id: string;
          name: string;
          email: string;
          password: string;
          role: UserRole;
          api_token: string | null;
          student_id: string | null;
        }
      | undefined;

    if (!row || row.password !== password) {
      return sendError(res, 401, 'UNAUTHORIZED', 'Invalid email or password.');
    }

    let token = row.api_token;
    if (!token) {
      token = `macar-${crypto.randomBytes(12).toString('hex')}`;
      db.prepare('UPDATE users SET api_token = ? WHERE id = ?').run(token, row.id);
    }

    return sendSuccess(res, 200, 'Login successful.', {
      user: {
        id: row.id,
        name: row.name,
        email: row.email,
        role: row.role,
        studentId: row.student_id,
      },
      token,
    });
  });

  router.get('/me', authenticate, (req, res) => {
    return sendSuccess(res, 200, 'Current user retrieved.', req.user);
  });

  return router;
}
