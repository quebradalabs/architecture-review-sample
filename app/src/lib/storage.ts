import "server-only";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";

// Local disk storage. Swap for S3/R2 later; callers only see storage keys.
export const UPLOAD_DIR = path.join(process.cwd(), "storage", "uploads");

const MAX_FILE_BYTES = 40 * 1024 * 1024;

function safeName(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]+/g, "-").slice(-80) || "file";
}

export async function saveUpload(projectId: string, file: File) {
  if (file.size > MAX_FILE_BYTES) {
    throw new Error(`${file.name} is larger than 40 MB.`);
  }
  const key = `${projectId}/${randomBytes(8).toString("hex")}-${safeName(file.name)}`;
  const full = path.join(UPLOAD_DIR, key);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, Buffer.from(await file.arrayBuffer()));
  return {
    storageKey: key,
    name: file.name,
    size: file.size,
    mimeType: file.type || guessMime(file.name),
  };
}

export async function readUpload(storageKey: string) {
  const full = path.resolve(UPLOAD_DIR, storageKey);
  if (!full.startsWith(UPLOAD_DIR + path.sep)) throw new Error("Invalid key");
  return readFile(full);
}

export function guessMime(name: string) {
  const ext = name.split(".").pop()?.toLowerCase();
  switch (ext) {
    case "pdf":
      return "application/pdf";
    case "png":
      return "image/png";
    case "jpg":
    case "jpeg":
      return "image/jpeg";
    case "webp":
      return "image/webp";
    case "svg":
      return "image/svg+xml";
    default:
      return "application/octet-stream";
  }
}

/** Real non-empty files from a multipart form field. */
export function filesFromForm(formData: FormData, field: string) {
  return formData
    .getAll(field)
    .filter((v): v is File => typeof v === "object" && v !== null && "size" in v && v.size > 0);
}
