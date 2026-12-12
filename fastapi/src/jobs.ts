import { randomUUID } from "node:crypto";
import { runAql } from "./process";

export interface Column {
  key: string;
  label: string;
  type: string;
}

export interface QueryJob {
  jobId: string;
  status: "pending" | "running" | "completed" | "failed";
  results: unknown[];
  columns: Column[];
  error?: string;
}

// Demo storage. Use Redis or a database in production.
const jobs = new Map<string, QueryJob>();

/** Equivalent of Python's str.title(). */
export function title(s: string): string {
  let newWord = true;
  let out = "";
  for (const c of s) {
    if (/\p{L}/u.test(c)) {
      out += newWord ? c.toUpperCase() : c.toLowerCase();
      newWord = false;
    } else {
      out += c;
      newWord = true;
    }
  }
  return out;
}

function dataType(value: unknown): string {
  if (typeof value === "boolean") return "boolean";
  if (typeof value === "number") return "number";
  if (typeof value === "string") return "string";
  return "unknown";
}

function columnsOf(output: unknown): Column[] {
  if (!Array.isArray(output) || output.length === 0 || typeof output[0] !== "object" || output[0] === null) {
    return [];
  }
  return Object.entries(output[0] as Record<string, unknown>).map(([key, value]) => ({
    key,
    label: title(key),
    type: dataType(value),
  }));
}

async function execute(job: QueryJob, query: string): Promise<void> {
  job.status = "running";
  try {
    const output = await runAql(query);
    job.results = output;
    job.columns = columnsOf(output);
    job.status = "completed";
  } catch (e) {
    job.error = (e as Error).message;
    job.status = "failed";
  }
}

export function submitJob(query: string): QueryJob {
  const job: QueryJob = { jobId: randomUUID(), status: "pending", results: [], columns: [] };
  jobs.set(job.jobId, job);
  void execute(job, query); // fire and forget; execute() never rejects
  return job;
}

export function getJob(jobId: string): QueryJob | undefined {
  return jobs.get(jobId);
}
