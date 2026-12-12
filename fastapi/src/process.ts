import { spawn } from "node:child_process";
import { AqlError } from "./errors";

export interface ProcessResult {
  code: number | null;
  stdout: string;
  stderr: string;
}

/** Runs a command without a shell, collecting stdout and stderr separately. */
export function runProcess(command: string, args: string[]): Promise<ProcessResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args);
    const out: Buffer[] = [];
    const err: Buffer[] = [];

    child.stdout.on("data", (chunk: Buffer) => out.push(chunk));
    child.stderr.on("data", (chunk: Buffer) => err.push(chunk));
    child.on("error", (e) => reject(new AqlError(`Failed to start ${command}: ${e.message}`)));
    child.on("close", (code) =>
      resolve({
        code,
        stdout: Buffer.concat(out).toString("utf8"),
        stderr: Buffer.concat(err).toString("utf8"),
      }),
    );
  });
}

/** Runs "aql query <query>" and parses stdout as JSON. */
export async function runAql(query: string): Promise<any> {
  const result = await runProcess("aql", ["query", query]);

  if (result.code !== 0) {
    throw new AqlError(result.stderr || "Query execution failed");
  }
  try {
    return JSON.parse(result.stdout);
  } catch (e) {
    throw new AqlError(`Invalid JSON returned by AQL: ${(e as Error).message}`);
  }
}
