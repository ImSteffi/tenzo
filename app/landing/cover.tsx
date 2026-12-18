"use client";
// The opening screen: the logo, the title and the way in.
import Link from "next/link";
import { useDesign } from "./design";
import { useSaved } from "./saved";

export default function Cover() {
  const { font, weight, values, capitals } = useDesign();
  const { title } = useSaved();
  return (
    <div className="landing-group" style={{ fontFamily: `${font.family}, sans-serif` }}>
      {/* The brand mark (components/BrandMark.tsx) cropped to its own edges, so it is centred by what you see. */}
      <svg className="landing-logo" viewBox="8 5 48.5 54" fill="none" role="img" aria-label="Tenzo">
        <path d="M32 5 8 19v26l24 14z" fill="#B0FC38" />
        <path d="M37 10.5 54 20.5v23L37 53.5z" stroke="#B0FC38" strokeWidth="5" strokeLinejoin="round" />
      </svg>
      <h1
        style={{
          ["--size" as string]: `${title.computer.px}px`,
          fontWeight: weight,
          letterSpacing: `${values.spacing / 100}em`,
          lineHeight: values.leading / 100,
          textTransform: capitals ? "uppercase" : "none",
        }}
      >
        We Create 3D, Aerial Footage for Businesses, Startups and Creators
      </h1>
      <Link href="/landing/page">Proceed</Link>
    </div>
  );
}
