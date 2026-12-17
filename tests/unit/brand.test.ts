import { describe, expect, it } from "vitest";

import { brandContent, brandForHost, hostnameForHost } from "@/lib/brand";

describe("hostnameForHost", () => {
  it("strips port, trailing dot, case and proxy lists", () => {
    expect(hostnameForHost("WWW.Tenzo.ee:3000")).toBe("www.tenzo.ee");
    expect(hostnameForHost("shap3d.io.")).toBe("shap3d.io");
    expect(hostnameForHost("tenzo.ee, proxy.internal")).toBe("tenzo.ee");
    expect(hostnameForHost(null)).toBe("");
  });
});

describe("brandForHost", () => {
  it("serves Tenzo on the Tenzo domains and Shap3D everywhere else", () => {
    expect(brandForHost("tenzo.ee")).toBe("Tenzo");
    expect(brandForHost("www.tenzo.ee:443")).toBe("Tenzo");
    expect(brandForHost("www.shap3d.io")).toBe("Shap3D");
    expect(brandForHost("shap3d.dk")).toBe("Shap3D");
    expect(brandForHost("localhost:3000")).toBe("Shap3D");
    expect(brandForHost(undefined)).toBe("Shap3D");
  });
});

describe("brandContent", () => {
  it("leaves Shap3D copy untouched", () => {
    const copy = { title: "Shap3D tours" };
    expect(brandContent(copy, "Shap3D")).toBe(copy);
  });

  it("renames the display name but keeps domains and email addresses", () => {
    expect(brandContent("Shap3D builds tours. Visit Shap3D.io or write to Shap3D@example.com. Ask Shap3D.", "Tenzo"))
      .toBe("Tenzo builds tours. Visit Shap3D.io or write to Shap3D@example.com. Ask Tenzo.");
    expect(brandContent("SHAP3D", "Tenzo")).toBe("TENZO");
  });

  it("walks nested objects and arrays, leaving non-strings alone", () => {
    const out = brandContent({ a: ["Shap3D", 3], b: { c: "Hi Shap3D" }, d: null }, "Tenzo");
    expect(out).toEqual({ a: ["Tenzo", 3], b: { c: "Hi Tenzo" }, d: null });
  });
});
