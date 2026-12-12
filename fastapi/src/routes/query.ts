import { Router } from "express";
import { HttpError } from "../errors";
import { getJob, submitJob } from "../jobs";
import { requireInternalKey } from "../security";

export function queryRouter(): Router {
  const router = Router();
  router.use(requireInternalKey);

  router.post("/submit/:query", (req, res) => {
    const job = submitJob(req.params.query);
    res.json({ jobId: job.jobId, status: "pending" });
  });

  router.get("/results/:jobId", (req, res) => {
    const job = getJob(req.params.jobId);
    if (!job) throw new HttpError(404, "Query job not found");
    res.json(job);
  });

  return router;
}
