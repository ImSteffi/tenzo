import type { Metadata } from "next";
import HomeScan from "@/components/HomeScan";

// Internal preview of the home-scan animation before it replaces the hero media.
export const metadata: Metadata = { title: "Home scan preview", robots: { index: false, follow: false } };

export default function ScanPreview() {
  return (
    <main style={{ background: "#faf9fd", minHeight: "100dvh", padding: "48px 16px" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto", aspectRatio: "16 / 10" }}>
        <HomeScan label="A house is scanned into a digital 3D model, taken apart floor by floor and put back together" />
      </div>
    </main>
  );
}
