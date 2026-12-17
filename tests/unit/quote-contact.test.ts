import { describe, expect, it } from "vitest";

import { isContact } from "@/app/new4/luxe/quick-demo";

describe("isContact (quote form: where we send the quote)", () => {
  it.each(["buyer@example.com", "a.b+c@example.ee", "+372 5555 1234", "(02) 9999-1234", "555123"])("accepts %s", (value) => {
    expect(isContact(value)).toBe(true);
  });

  it.each(["", "buyer@", "buyer@example", "not an email", "12345", "a b@c.d"])("refuses %j", (value) => {
    expect(isContact(value)).toBe(false);
  });
});
