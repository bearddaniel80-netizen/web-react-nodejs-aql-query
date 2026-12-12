import { Router } from "express";
import { HttpError } from "../errors";
import { asyncHandler } from "../http";
import { title } from "../jobs";
import { runAql } from "../process";
import { requireInternalKey } from "../security";

const SOURCES = [
  "aggregates",
  "docs",
  "docs_filter",
  "operators",
  "scalars",
  "stdin_sources",
  "table_functions",
  "transformers",
];

/** The Python version interpolated :source into a command and file name; whitelist it instead. */
function requireKnown(source: string): void {
  if (!SOURCES.includes(source)) {
    throw new HttpError(404, "Unknown system source");
  }
}

export function systemRouter(): Router {
  const router = Router();
  router.use(requireInternalKey);

  router.get("/list", (_req, res) => {
    res.json({ result: SOURCES });
  });

  router.get(
    "/fields/:source",
    asyncHandler(async (req, res) => {
      const { source } = req.params;
      requireKnown(source);
      const describe: { name: string }[] = await runAql(`DESCRIBE ${source}`);
      res.json({ fields: describe.map((c) => c.name) });
    }),
  );

  router.get(
    "/:source",
    asyncHandler(async (req, res) => {
      const { source } = req.params;
      requireKnown(source);
      const data = await runAql(`SHOW ${source}`);
      const describe: { name: string; type: string }[] = await runAql(`DESCRIBE ${source}`);
      const columns = describe.map((c) => ({ key: c.name, label: title(c.name), type: c.type }));
      res.json({ columns, results: data });
    }),
  );

  return router;
}
