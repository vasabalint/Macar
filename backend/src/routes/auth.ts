import { Router } from 'express';
import { DatabaseSync } from 'node:sqlite';
import { getAllUsers } from '../db/repository';
import { createAuthenticateMiddleware } from '../middleware/authenticate';
import { createSession, deleteSession } from '../services/sessions';
import { UserRole } from '../types';
import { DUMMY_HASH, verifyPassword } from '../utils/passwords';
import { sendError, sendSuccess } from '../utils/respond';

export function createAuthRouter(db: DatabaseSync): Router {
  const router = Router();
  const authenticate = createAuthenticateMiddleware(db);

  // Public list of demo accounts (never exposes passwords or tokens)
  router.get('/users', (_req, res) => {
    return sendSuccess(res, 200, 'Platform users retrieved successfully.', getAllUsers(db));
  });

  // Every session requires credentials, including seeded demo accounts.
  router.post('/login', (req, res) => {
    const body = req.body as Record<string, unknown> | null;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Request body must be a JSON object.', [
        { field: 'body', message: 'Provide { email, password }.' },
      ]);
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
      .prepare('SELECT id, name, email, password, role, student_id FROM users WHERE LOWER(email) = ?')
      .get(email) as
      | {
          id: string;
          name: string;
          email: string;
          password: string;
          role: UserRole;
          student_id: string | null;
        }
      | undefined;

    // Always run one hash comparison so response time does not reveal whether the email exists.
    const passwordOk = verifyPassword(password, row ? row.password : DUMMY_HASH);
    if (!row || !passwordOk) {
      return sendError(res, 401, 'UNAUTHORIZED', 'Invalid email or password.');
    }

    const { token, expiresAt } = createSession(db, row.id);

    return sendSuccess(res, 200, 'Login successful.', {
      user: {
        id: row.id,
        name: row.name,
        email: row.email,
        role: row.role,
        studentId: row.student_id,
      },
      token,
      expiresAt,
    });
  });

  router.post('/logout', authenticate, (req, res) => {
    if (req.sessionToken) deleteSession(db, req.sessionToken);
    return sendSuccess(res, 200, 'Signed out.', null);
  });

  router.get('/me', authenticate, (req, res) => {
    return sendSuccess(res, 200, 'Current user retrieved.', req.user);
  });

  return router;
}
