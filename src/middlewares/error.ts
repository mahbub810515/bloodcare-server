import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { MongoServerError } from "mongodb";
import { ApiError } from "../utils/ApiError.js";
import { env } from "../config/env.js";

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  let statusCode = 500;
  let message = "Internal server error";
  let errors: unknown[] = [];

  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    message = "Validation failed";
    errors = err.issues.map((issue) => ({
      field: issue.path.join(".") || "body",
      message: issue.message,
    }));
  } else if (err instanceof MongoServerError && err.code === 11000) {
    statusCode = 409;
    message = "Resource already exists";
  } else if (
    err instanceof SyntaxError &&
    typeof err === "object" &&
    err !== null &&
    "status" in err &&
    (err as { status?: number }).status === 400
  ) {
    statusCode = 400;
    message = "Invalid JSON body";
  }

  if (statusCode >= 500 && env.NODE_ENV !== "test") {
    console.error("Unhandled error", err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    errors,
  });
}
