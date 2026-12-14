import { NextFunction, Request, Response } from 'express';
import { DatabaseSync } from 'node:sqlite';
import { findSessionUser } from '../services/sessions';
import { User, UserRole } from '../types';
import { sendError } from '../utils/respond';

declare global {
  namespace Express {
    interface Request {
      user?: User;
      sessionToken?: string;
    }
  }
}

export function createAuthenticateMiddleware(db: DatabaseSync) {
  return function authenticate(req: Request, res: Response, next: NextFunction) {
    const header = req.headers.authorization;

    if (!header) {
      return sendError(
        res,
        401,
        'UNAUTHORIZED',
        'Authentication token is missing. Send it as "Authorization: Bearer <token>".'
      );
    }

    const parts = header.trim().split(/\s+/);
    const [scheme, token] = parts;

    if (parts.length !== 2 || scheme.toLowerCase() !== 'bearer' || !token) {
      return sendError(
        res,
        401,
        'UNAUTHORIZED',
        'Authorization header must use the format "Bearer <token>".'
      );
    }

    const lookup = findSessionUser(db, token);

    if (lookup.status === 'expired') {
      return sendError(res, 401, 'UNAUTHORIZED', 'Your session has expired. Sign in again.');
    }
    if (lookup.status === 'invalid') {
      return sendError(res, 401, 'UNAUTHORIZED', 'Authentication token is invalid.');
    }

    req.user = lookup.user;
    req.sessionToken = token;
    next();
  };
}

export function requireRole(...allowedRoles: UserRole[]) {
  return function roleGuard(req: Request, res: Response, next: NextFunction) {
    if (!req.user) {
      return sendError(res, 401, 'UNAUTHORIZED', 'Authentication required.');
    }
    if (!allowedRoles.includes(req.user.role)) {
      return sendError(
        res,
        403,
        'FORBIDDEN',
        `Access denied (FR-01). Role "${req.user.role}" cannot perform this action. Required: ${allowedRoles.join(' or ')}.`
      );
    }
    next();
  };
}
