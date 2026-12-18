// /landing/page: the real landing page, dressed in the look chosen on the design panel.
import type { Metadata } from "next";
import Preview from "./preview";

export const metadata: Metadata = { title: "Tenzo · Landing page", robots: { index: false, follow: false } };

export default function Page() {
  return <Preview />;
}
