import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const DEFAULT_FILE = path.join(process.cwd(), "public/annotations.json");
const NOTES_ROOT = path.resolve(process.cwd(), "public", "annotations");

function fileFor(request: Request): string | null {
  const notes = new URL(request.url).searchParams.get("notes");
  if (!notes) return DEFAULT_FILE;
  if (!/^[a-z0-9-]{1,40}$/.test(notes)) return null;
  const file = path.resolve(NOTES_ROOT, `${notes}.json`);
  if (path.dirname(file) !== NOTES_ROOT) return null;
  return file;
}

type AnnotationSpec = {
  id: string;
  position: [number, number, number];
  text: string;
  image?: string;
};

function isSpec(value: unknown): value is AnnotationSpec {
  if (!value || typeof value !== "object") return false;
  const spec = value as Partial<AnnotationSpec>;
  const imageOk =
    spec.image == null ||
    spec.image === "" ||
    (typeof spec.image === "string" &&
      /^\/annotations\/ann-\d+\.(jpg|jpeg|png|webp)$/.test(spec.image));
  return (
    typeof spec.id === "string" &&
    typeof spec.text === "string" &&
    imageOk &&
    Array.isArray(spec.position) &&
    spec.position.length === 3 &&
    spec.position.every((n) => typeof n === "number")
  );
}

export async function GET(request: Request) {
  const file = fileFor(request);
  if (!file) return new Response("Invalid annotations", { status: 400 });
  try {
    const raw = await readFile(file, "utf8");
    return new Response(raw, {
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store",
      },
    });
  } catch {
    return Response.json([]);
  }
}

/** Dev only: the annotation editor writes into the repo, never on the live site. */
export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development") {
    return new Response("Not found", { status: 404 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return new Response("Invalid JSON", { status: 400 });
  }
  if (!Array.isArray(body) || !body.every(isSpec)) {
    return new Response("Invalid annotations", { status: 400 });
  }
  const file = fileFor(request);
  if (!file) return new Response("Invalid annotations", { status: 400 });
  await writeFile(file, `${JSON.stringify(body, null, 2)}\n`, "utf8");
  return Response.json({ ok: true });
}
