import type { Response } from "express";

interface SuccessPayload<T> {
  statusCode?: number;
  message?: string;
  data?: T;
  meta?: Record<string, unknown>;
}

export function sendSuccess<T>(
  res: Response,
  {
    statusCode = 200,
    message = "Operation successful",
    data = {} as T,
    meta = {},
  }: SuccessPayload<T>,
) {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
    meta,
  });
}
