import { timingSafeEqual } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { readSecret } from "./config";
import { HttpError } from "./errors";

const expected = Buffer.from(readSecret("fastapi_internal_key"));

/** Rejects requests whose x-internal-key header doesn't match the shared secret. */
export function requireInternalKey(req: Request, _res: Response, next: NextFunction): void {
  const header = req.header("x-internal-key");
  const provided = Buffer.from(header ?? "");
  if (header === undefined || provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
    return next(new HttpError(403, "Forbidden"));
  }
  next();
}
