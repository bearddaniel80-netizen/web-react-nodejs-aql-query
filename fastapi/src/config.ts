import { existsSync, readFileSync } from "node:fs";

/** Docker secret first, then an environment variable (local development). */
export function readSecret(name: string): string {
  const path = `/run/secrets/${name}`;
  if (existsSync(path)) {
    return readFileSync(path, "utf8").trim();
  }
  const value = process.env[name];
  if (value === undefined) {
    throw new Error(`Missing secret or environment variable: ${name}`);
  }
  return value;
}

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

const [minioHost, minioPort] = (process.env.MINIO_ENDPOINT ?? "minio:9000").split(":");

export const config = {
  port: Number(process.env.PORT ?? 8000),
  corsOrigins: (process.env.CORS_ORIGINS ?? "http://localhost:5173").split(",").map((s) => s.trim()),
  minio: {
    endPoint: minioHost,
    port: Number(minioPort ?? 9000),
    useSSL: false,
    accessKey: readSecret("minio_app_user"),
    secretKey: readSecret("minio_app_password"),
    bucket: required("MINIO_BUCKET"),
  },
};
