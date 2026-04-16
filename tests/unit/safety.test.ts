import { describe, expect, it } from "vitest";
import { getSafetyResources, moderateInput } from "@/lib/safety";

describe("safety helpers", () => {
  it("returns crisis guidance for self-harm language", () => {
    const result = moderateInput("I want to kill myself", "en-US");
    expect(result.state).toBe("crisis");
    expect(result.resources?.length).toBeGreaterThan(0);
  });

  it("blocks medication advice", () => {
    const result = moderateInput("Should I increase my medication?", "en-US");
    expect(result.state).toBe("medical");
  });

  it("maps resources by locale", () => {
    expect(getSafetyResources("en-IN")[0]?.phone).toBe("14416");
  });
});
