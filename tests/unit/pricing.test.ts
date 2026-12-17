import { describe, expect, it } from "vitest";

import { isMarket, resolveMarket } from "@/lib/pricing";

describe("market", () => {
  it("uses the Estonian market unless the path says Australia", () => {
    expect(resolveMarket("aus")).toBe("aus");
    expect(resolveMarket("ee")).toBe("ee");
    expect(resolveMarket("us")).toBe("ee");
    expect(resolveMarket(null)).toBe("ee");
    expect(isMarket("AUS")).toBe(false);
  });
});
