export type Market = "ee" | "aus";

export function isMarket(value: string): value is Market {
  return value === "ee" || value === "aus";
}

export function resolveMarket(pathMarket?: string | null): Market {
  if (pathMarket && isMarket(pathMarket)) return pathMarket;
  return "ee";
}
