import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const DIR = path.join(process.cwd(), "public/annotations");
const TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/** Dev only: the annotation editor writes into the repo, never on the live site. */
export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development") {
    return new Response("Not found", { status: 404 });
  }
  const form = await request.formData();
  const id = String(form.get("id") || "");
  const file = form.get("file");
  if (!/^ann-\d+$/.test(id) || !(file instanceof File)) {
    return new Response("Invalid upload", { status: 400 });
  }
  const ext = TYPES[file.type];
  if (!ext) return new Response("Unsupported type", { status: 400 });
  if (file.size > 4 * 1024 * 1024) {
    return new Response("Too large", { status: 413 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  await mkdir(DIR, { recursive: true });
  const name = `${id}.${ext}`;
  await writeFile(path.join(DIR, name), bytes);
  return Response.json({ url: `/annotations/${name}` });
}
