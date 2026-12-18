import type { ReactNode } from "react";
import DesignPanel from "./design-panel";
import "./landing.css";

export default function LandingLayout({ children }: { children: ReactNode }) {
  return <DesignPanel>{children}</DesignPanel>;
}
