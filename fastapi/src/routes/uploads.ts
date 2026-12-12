import { randomUUID } from "node:crypto";
import { Router } from "express";
import { Client } from "minio";
import { config } from "../config";
import { HttpError } from "../errors";
import { asyncHandler } from "../http";
import { requireInternalKey } from "../security";

const minio = new Client({
  endPoint: config.minio.endPoint,
  port: config.minio.port,
  useSSL: config.minio.useSSL,
  accessKey: config.minio.accessKey,
  secretKey: config.minio.secretKey,
});
const { bucket } = config.minio;

const SAFE_EXTENSION = /^[A-Za-z0-9]{1,10}$/;

export function uploadsRouter(): Router {
  const router = Router();

  router.post(
    "/api/uploads",
    requireInternalKey,
    asyncHandler(async (req, res) => {
      const { content_type, filename } = req.body ?? {};
      if (typeof content_type !== "string" || !content_type || typeof filename !== "string" || !filename) {
        throw new HttpError(422, "content_type and filename are required");
      }

      const dot = filename.lastIndexOf(".");
      const ext = dot >= 0 ? filename.slice(dot + 1) : "";
      const objectName = `${randomUUID()}${SAFE_EXTENSION.test(ext) ? `.${ext}` : ""}`;

      try {
        const url = await minio.presignedPutObject(bucket, objectName, 24 * 60 * 60);
        res.json({ object_name: objectName, url });
      } catch (e) {
        throw new HttpError(500, (e as Error).message);
      }
    }),
  );

  // NOTE: like the Python original, this endpoint does not check the internal key.
  router.get(
    "/api/downloads/*",
    asyncHandler(async (req, res) => {
      const objectName = (req.params as Record<string, string>)[0];
      try {
        const url = await minio.presignedGetObject(bucket, objectName, 10 * 60);
        res.json({ url });
      } catch (e) {
        throw new HttpError(500, (e as Error).message);
      }
    }),
  );

  return router;
}
