"use client";
// The look chosen on the design panel, for the pages it is applied to.
import { fonts } from "./professional";
import { useSaved } from "./saved";

export const nearest = (weights: number[], wanted: number) =>
  weights.reduce((a, b) => (Math.abs(b - wanted) < Math.abs(a - wanted) ? b : a));

export function useDesign() {
  const { font: name, values, capitals } = useSaved();
  const font = fonts.find(f => f.name === name) ?? fonts[0];
  return { font, weight: nearest(font.weights, values.weight), values, capitals };
}
