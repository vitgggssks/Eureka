import { describe, expect, it } from "vitest";
import { parseAmount, normalizeDate, detectCountries } from "../src/normalize";
import { jaccard, findDuplicates } from "../src/dedupe";

describe("normalize.parseAmount", () => {
  it("parses euro millions", () => {
    expect(parseAmount("up to €1.5 million")).toEqual({ amount: 1_500_000, currency: "EUR" });
  });
  it("parses comma thousands", () => {
    expect(parseAmount("$250,000")).toEqual({ amount: 250_000, currency: "USD" });
  });
  it("parses k shorthand", () => {
    expect(parseAmount("50k UAH").amount).toBe(50_000);
  });
  it("returns null on empty", () => {
    expect(parseAmount("")).toBeNull();
  });
});

describe("normalize.normalizeDate", () => {
  it("passes ISO dates through", () => {
    expect(normalizeDate("2027-02-28")).toBe("2027-02-28");
  });
  it("parses RFC dates", () => {
    expect(normalizeDate("Mon, 01 Dec 2026 00:00:00 GMT")).toBe("2026-12-01");
  });
  it("null on garbage", () => {
    expect(normalizeDate("not a date")).toBeNull();
    expect(normalizeDate(null)).toBeNull();
  });
});

describe("normalize.detectCountries", () => {
  it("detects country adjectives", () => {
    expect(detectCountries("support for Ukrainian manufacturers")).toContain("UA");
  });
  it("falls back to given list", () => {
    expect(detectCountries("nothing here", ["PL"])).toEqual(["PL"]);
  });
});

describe("dedupe", () => {
  it("jaccard similarity", () => {
    expect(jaccard(["a", "b"], ["a", "b"])).toBe(1);
    expect(jaccard(["a"], ["b"])).toBe(0);
  });
  it("flags exact URL duplicates", () => {
    const dupes = findDuplicates([
      { key: "https://x/1", title: "Grant for energy" },
      { key: "https://x/1", title: "Grant for energy (copy)" }
    ]);
    expect(dupes).toEqual([1]);
  });
  it("flags near-title duplicates", () => {
    const dupes = findDuplicates([
      { key: "https://x/1", title: "Renewable energy production facilities modernization" },
      { key: "https://x/2", title: "Renewable energy production facilities modernization program" }
    ]);
    expect(dupes).toEqual([1]);
  });
  it("keeps distinct records", () => {
    const dupes = findDuplicates([
      { key: "https://x/1", title: "Education grants" },
      { key: "https://x/2", title: "Fisheries development fund" }
    ]);
    expect(dupes).toEqual([]);
  });
});
