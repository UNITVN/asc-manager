import { describe, it, expect } from "vitest";
import { territoryNameFromAlpha2 } from "../../src/lib/territories.js";

describe("territoryNameFromAlpha2", () => {
  it("names territories outside the short built-in list", () => {
    expect(territoryNameFromAlpha2("KZ")).toBe("Kazakhstan");
    expect(territoryNameFromAlpha2("bd")).toBe("Bangladesh");
  });

  it("keeps the input when it is not a region code", () => {
    expect(territoryNameFromAlpha2("1A")).toBe("1A");
  });
});
