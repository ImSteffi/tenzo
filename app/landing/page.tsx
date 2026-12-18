// /landing: the opening screen. The logo, the title and the way in to /landing/page.
import type { Metadata } from "next";
import Cover from "./cover";

export const metadata: Metadata = { title: "Tenzo · We Create 3D, Aerial Footage", robots: { index: false, follow: false } };

export default function Page() {
  return <Cover />;
}
