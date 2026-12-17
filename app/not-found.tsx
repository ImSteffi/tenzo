// Every address the site does not have: the copy over a Newton's cradle the visitor can swing (app/_404/cradle.tsx),
// in the colours and type of /new4, whose stylesheet it borrows.
import type { Metadata } from "next";
import Link from "next/link";
import { BrandLogo } from "@/app/(home)/home";
import { PointerCursor } from "@/app/(home)/PointerCursor";
import Cradle from "./_404/cradle";
import "./new4/luxe/luxe.css";
import "./new4/luxe/pointer.css";
import "./_404/not-found.css";

export const metadata: Metadata = { title: "Page not found · Shap3D", robots: { index: false, follow: false } };

export default function NotFound() {
  return (
    <div className="lx nf">
      <Cradle />
      <header className="nf-top"><div className="lx-brand"><BrandLogo href="/" /><span className="lx-tag">Visualize the future</span></div></header>
      <main className="nf-copy">
        <p className="nf-code">404 · Page not found</p>
        <h1 className="nf-title"><span>This room isn&apos;t</span> <span>in the tour.</span></h1>
        <p className="nf-text">The page you&apos;re looking for doesn&apos;t exist or has moved. Give the cradle a swing, then head back in.</p>
        <Link className="lx-btn lx-btn-lime" href="/">Back to the front page</Link>
      </main>
      <div className="t2-pointer-effects"><PointerCursor topLayer /></div>
    </div>
  );
}
