/** One brand decision shared by server metadata and rendered copy. */
export type Brand = "Shap3D" | "Tenzo";

export function hostnameForHost(host?: string | null): string {
  return (host ?? "").split(",")[0].trim().toLowerCase().replace(/:\d+$/, "").replace(/\.$/, "");
}

export function brandForHost(host?: string | null): Brand {
  const hostname = hostnameForHost(host).replace(/^www\./, "");
  return hostname.startsWith("tenzo") ? "Tenzo" : "Shap3D";
}

/**
 * Replace display names only; URLs, email addresses and internal keys stay intact: the name is left alone where a
 * domain or an address follows it (Shap3D.io, Shap3D@), but not at the end of a sentence (Shap3D.).
 */
export function brandContent<T>(value: T, brand: Brand): T {
  if (brand === "Shap3D") return value;
  if (typeof value === "string") {
    return value.replace(/\bShap3D\b(?!\.\w|[\w@])/g, brand)
      .replace(/\bSHAP3D\b(?!\.\w|[\w@])/g, "TENZO") as T;
  }
  if (Array.isArray(value)) return value.map(item => brandContent(item, brand)) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, brandContent(item, brand)])) as T;
  }
  return value;
}
