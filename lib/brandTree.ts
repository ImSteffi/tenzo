import { Children, cloneElement, isValidElement, type ReactNode } from "react";
import { brandContent, type Brand } from "./brand";

// Text a visitor reads or hears; addresses, class names and keys are left alone.
const SPOKEN = ["alt", "aria-label", "title", "placeholder", "label"] as const;

/**
 * What a component is about to render, with the site's name as the domain it is served on has it: every string in the
 * tree, and the spoken attributes, go through brandContent. It reaches whatever the component wrote or looked up itself,
 * and what it hands to other components as children, but not what those components write on their own.
 * An element marked data-brand-keep is left as written, for sentences that are about both names.
 */
export function brandTree(node: ReactNode, brand: Brand): ReactNode {
  if (brand === "Shap3D") return node;
  if (typeof node === "string") return brandContent(node, brand);
  if (Array.isArray(node)) return Children.map(node, (child) => brandTree(child, brand));
  if (!isValidElement<Record<string, unknown>>(node)) return node;
  const props = node.props;
  if (props["data-brand-keep"] !== undefined) return node;
  const next: Record<string, unknown> = {};
  for (const name of SPOKEN) if (typeof props[name] === "string") next[name] = brandContent(props[name], brand);
  const children = props.children as ReactNode;
  if (children === undefined || typeof children === "function") return Object.keys(next).length ? cloneElement(node, next) : node;
  const mapped = Array.isArray(children) ? children.map((child) => brandTree(child as ReactNode, brand)) : brandTree(children, brand);
  return Array.isArray(mapped) ? cloneElement(node, next, ...mapped) : cloneElement(node, next, mapped);
}
