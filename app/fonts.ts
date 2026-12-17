import { Alexandria } from "next/font/google";

/** Alexandria (Google) - display + UI. Trial swap over General Sans. */
export const tenzoDisplay = Alexandria({
  subsets: ["latin", "latin-ext"],
  variable: "--tenzo-display",
  display: "swap",
});

export const tenzoBody = Alexandria({
  subsets: ["latin", "latin-ext"],
  variable: "--tenzo-body",
  display: "swap",
});
