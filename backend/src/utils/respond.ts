import { Response } from 'express';

export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'METHOD_NOT_ALLOWED'
  | 'CONFLICT'
  | 'INSUFFICIENT_STOCK'
  | 'SHIFT_CONFLICT'
  | 'TOO_MANY_REQUESTS'
  | 'INTERNAL_ERROR';

export interface ErrorDetail {
  field: string;
  message: string;
}

export interface ListMeta {
  total: number;
  page: number;
  perPage: number;
  totalPages?: number;
}

export function sendSuccess(
  res: Response,
  status: number,
  message: string,
  data: unknown,
  meta?: ListMeta
): Response {
  return res.status(status).json(
    meta ? { success: true, message, data, meta } : { success: true, message, data }
  );
}

export function sendError(
  res: Response,
  status: number,
  code: ErrorCode,
  message: string,
  details?: ErrorDetail[]
): Response {
  return res.status(status).json({
    success: false,
    error: details && details.length > 0 ? { code, message, details } : { code, message },
  });
}
