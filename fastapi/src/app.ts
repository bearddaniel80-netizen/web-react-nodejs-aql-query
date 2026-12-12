import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import { config } from "./config";
import { AqlError, HttpError } from "./errors";
import { asyncHandler } from "./http";
import { runProcess } from "./process";
import { queryRouter } from "./routes/query";
import { systemRouter } from "./routes/system";
import { uploadsRouter } from "./routes/uploads";
import { requireInternalKey } from "./security";

export function createApp() {
  const app = express();

  app.use(cors({ origin: config.corsOrigins, credentials: true }));
  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.get("/api/data", requireInternalKey, (_req, res) => {
    res.json({ message: "Hello from Express" });
  });

  app.get(
    "/api/index",
    requireInternalKey,
    asyncHandler(async (_req, res) => {
      const dir = await mkdtemp(join(tmpdir(), "readme-"));
      const output = join(dir, "README.html");
      try {
        const result = await runProcess("pandoc", [
          "-f",
          "markdown-yaml_metadata_block",
          join(process.cwd(), "README.md"),
          "-o",
          output,
        ]);
        if (result.code !== 0) {
          throw new AqlError(`pandoc failed: ${result.stderr}`);
        }
        res.type("html").send(await readFile(output, "utf8"));
      } finally {
        await rm(dir, { recursive: true, force: true });
      }
    }),
  );

  app.use("/api/query", queryRouter());
  app.use("/api/system", systemRouter());
  app.use(uploadsRouter());

  // FastAPI-style {"detail": "..."} error bodies.
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) return next(err);
    if (err instanceof HttpError) {
      return res.status(err.status).json({ detail: err.detail });
    }
    console.error(err);
    const message = err instanceof Error ? err.message : "Internal Server Error";
    res.status(500).json({ detail: message });
  });

  return app;
}
