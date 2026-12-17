import { headers } from "next/headers";
import { brandForHost } from "./brand";

export async function getRequestBrand() {
  const store = await headers();
  return brandForHost(store.get("x-forwarded-host") ?? store.get("host"));
}
