import { describe, expect, it } from "vitest";
import { votesOpen } from "../../src/features/fistoffive/votesOpen";

describe("votesOpen", () => {
  it("keeps the votes hidden while a phone has not voted", () => {
    expect(votesOpen(false, 0, 3)).toBe(false);
    expect(votesOpen(false, 2, 3)).toBe(false);
  });

  it("opens the votes when every phone has voted", () => {
    expect(votesOpen(false, 3, 3)).toBe(true);
  });

  it("does not open them for the first phone, which is still alone", () => {
    expect(votesOpen(false, 1, 1)).toBe(false);
  });

  it("opens them at once when somebody taps Show", () => {
    expect(votesOpen(true, 1, 3)).toBe(true);
  });
});
