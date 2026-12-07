import "server-only";

import { mkdir, readFile, realpath, unlink, writeFile } from "node:fs/promises";
import { isAbsolute, relative, resolve, sep } from "node:path";

function containsPath(parent: string, child: string) {
  const relation = relative(parent, child);
  return relation === "" || (!relation.startsWith(`..${sep}`) && relation !== ".." && !isAbsolute(relation));
}

export function getResumeStorageRoot() {
  const setting = process.env.RESUME_STORAGE_DIR?.trim() || ".private/resumes";
  const root = isAbsolute(setting) ? resolve(/* turbopackIgnore: true */ setting) : resolve(/* turbopackIgnore: true */ process.cwd(), setting);
  const publicRoot = resolve(process.cwd(), "public");
  if (containsPath(publicRoot, root) || containsPath(root, publicRoot)) {
    throw new Error("RESUME_STORAGE_DIR must be private and separate from the public folder.");
  }
  return root;
}

function filePath(storageKey: string) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(storageKey)) {
    throw new Error("Invalid private file key.");
  }
  return storageKey;
}

async function verifiedRoot() {
  const configuredRoot = getResumeStorageRoot();
  await mkdir(configuredRoot, { recursive: true, mode: 0o700 });
  const [root, publicRoot] = await Promise.all([
    realpath(configuredRoot), realpath(resolve(process.cwd(), "public")),
  ]);
  if (containsPath(publicRoot, root) || containsPath(root, publicRoot)) {
    throw new Error("Private resume storage resolves to a path exposed by the application.");
  }
  return root;
}

export async function writePrivateResume(storageKey: string, bytes: Uint8Array) {
  const root = await verifiedRoot();
  await writeFile(resolve(root, filePath(storageKey)), bytes, { flag: "wx", mode: 0o600 });
}

export async function readPrivateResume(storageKey: string) {
  return readFile(resolve(await verifiedRoot(), filePath(storageKey)));
}

export async function deletePrivateResume(storageKey: string) {
  await unlink(resolve(await verifiedRoot(), filePath(storageKey)));
}
