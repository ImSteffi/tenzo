// The front page (/): the /new4 design. shap3d.dk still gets its Danish page (middleware rewrites / to /global there).
import type { Metadata } from "next";
import { brandContent } from "@/lib/brand";
import { getRequestBrand } from "@/lib/requestBrand";
import Luxe from "./new4/luxe/luxe";
import "./new4/luxe/luxe.css";
import "./new4/luxe/pointer.css";

const title = "Shap3D · Phone photos, walkable home";
const description = "Take photos of a home on your phone. Shap3D turns them into a 3D home your buyers walk through from any browser, at any hour.";
const image = { url: "/scenes/lxhome.webp", width: 1600, height: 1000, alt: "A furnished apartment in 3D in Shap3D" };

// Written as Shap3D; said in the name of the domain it is served on.
export async function generateMetadata(): Promise<Metadata> {
  return brandContent<Metadata>({
    title,
    description,
    alternates: { canonical: "/" },
    openGraph: { title, description, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  }, await getRequestBrand());
}

export default function Page() {
  return <Luxe />;
}
