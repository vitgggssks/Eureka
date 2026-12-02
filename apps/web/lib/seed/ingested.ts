import { readFileSync } from "fs";
import { join } from "path";
import { GrantProgram } from "../types";

/* ============================================================
   INGESTED BASELINE — real records collected by the GRANTWORLD
   ingestion pipeline from official public APIs.

   Data lives in ingested.json (written by workers/ingestion/gen-seed.mjs)
   and is loaded at runtime via fs. Keeping the catalog in JSON — not inlined
   as a TS array — avoids an enormous bundle that overflows the build.

   Sources (current): NIH RePORTER (US awards), NIH Guide for Grants and
   Contracts (US open FOAs), Australian Research Council (AU), UK Gateway
   to Research (GB), OpenAIRE (EU + national). Every record keeps its
   source URL — nothing is fabricated.
   ============================================================ */

let _baseline: GrantProgram[] | null = null;

export function ingestedBaseline(): GrantProgram[] {
  if (_baseline) return _baseline;
  _baseline = JSON.parse(
    readFileSync(join(process.cwd(), "lib/seed/ingested.json"), "utf8")
  ) as GrantProgram[];
  return _baseline;
}

// Backward-compatible re-export for any caller that expects a value.
export const ingestedBaselineValue: GrantProgram[] = ingestedBaseline();
