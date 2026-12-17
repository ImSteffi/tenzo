import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { middleware } from "@/middleware";

function run(path: string, host = "www.shap3d.io") {
  return middleware(new NextRequest(`https://${host}${path}`, { headers: { host } }));
}

/** Where a redirect sends the visitor, as a path with its query. */
function target(path: string) {
  const res = run(path);
  const location = res.headers.get("location");
  return { status: res.status, to: location ? new URL(location).pathname + new URL(location).search : null };
}

/** The internal path a rewrite serves. */
function rewrite(path: string, host?: string) {
  const header = run(path, host).headers.get("x-middleware-rewrite");
  return header ? new URL(header).pathname : null;
}

describe("middleware redirects (old links in emails and ads must keep working)", () => {
  it.each([
    ["/new4", 307, "/"],
    ["/asia", 308, "/"],
    ["/amea/scan", 308, "/scan"],
    ["/americas/scan?lang=ja", 308, "/scan?lang=ja"],
  ])("%s -> %i %s", (path, status, to) => {
    expect(target(path)).toEqual({ status, to });
  });
});

describe("middleware pass-through", () => {
  it("passes ordinary pages straight through, on every brand domain", () => {
    for (const host of ["www.shap3d.io", "tenzo.ee", "localhost"]) {
      for (const path of ["/", "/scan", "/stage"]) {
        const res = run(path, host);
        expect(res.status).toBe(200);
        expect(res.headers.get("location")).toBeNull();
        expect(rewrite(path, host)).toBeNull();
      }
    }
  });
});
