import { GrantProgram, Organization } from "./types";

/* ============================================================
   AI GRANT WRITER — deterministic draft generation.
   The writer NEVER invents facts: anything not provided by the
   user or the grant record becomes an explicit [PLACEHOLDER].
   Output is fully editable. When an LLM key is configured
   (LLM_ROUTER_URL env), the same section skeleton can be
   enriched by a language model under human review.
   ============================================================ */

export interface WriterInput {
  projectTitle: string;
  location: string;
  durationMonths: number;
  problemStatement: string;
  objectives: string;
  activities: string;
  expectedResults: string;
  targetGroups: string;
  partners: string;
}

export interface DraftSection { heading: string; body: string; hint: string; }

function lines(s: string): string[] {
  return s.split(/\n|;|,(?=\s)/).map((x) => x.trim()).filter(Boolean);
}

function money(v: number | null, c: string | null): string {
  if (v === null) return "[confirm amount in the official call document]";
  return `${v.toLocaleString("en-US")} ${c || ""}`.trim();
}

export function generateDraft(grant: GrantProgram, org: Organization | null | undefined, input: WriterInput): DraftSection[] {
  const title = input.projectTitle || "[Project title — 5–10 words, action + beneficiary + place]";
  const askMax = grant.funding_max;
  const sections: DraftSection[] = [];

  sections.push({
    heading: "1. Executive Summary",
    hint: "One paragraph a reviewer reads first: what, for whom, where, how much, expected change.",
    body:
      `${title} is a ${input.durationMonths || "[X]"}-month initiative implemented in ${input.location || "[location]"} ` +
      `by ${org?.name || "[applicant legal name]"}${org?.legalForm ? ` (${org.legalForm})` : ""}. ` +
      `The project addresses ${input.problemStatement ? "the problem outlined below" : "[core problem]"} and delivers ` +
      `${input.expectedResults ? "measurable results" : "[key results]"} for ${input.targetGroups || "[target groups]"}. ` +
      `Total requested funding: ${money(askMax, grant.currency)}. ${grant.co_financing_required ? "The program requires co-financing; the applicant confirms availability of own/contributed funds." : "No co-financing is published as mandatory for this call."}`
  });

  sections.push({
    heading: "2. Problem Statement",
    hint: "Evidence-based description. Cite official statistics — do not invent numbers.",
    body:
      `${input.problemStatement || "[Describe the problem: who is affected, since when, with which official data source (e.g. national statistics office, OECD, Eurostat). Do not fabricate figures.]"}\n\n` +
      `Relevance to the call “${grant.title}”: ${grant.summary || "[align with the official call objectives — insert the exact wording from the source document]"}`
  });

  sections.push({
    heading: "3. Objectives",
    hint: "SMART objectives: specific, measurable, achievable, relevant, time-bound.",
    body: lines(input.objectives).map((o, i) => `O${i + 1}. ${o}`).join("\n") ||
      "O1. [Specific objective 1]\nO2. [Specific objective 2]\nO3. [Specific objective 3]"
  });

  sections.push({
    heading: "4. Activities",
    hint: "Work packages mapped to objectives. Each activity needs an owner and timing.",
    body: lines(input.activities).map((a, i) => `A${i + 1}. ${a} — responsible: [role], timing: months [x–y]`).join("\n") ||
      "A1. [Activity] — responsible: [role], timing: months [x–y]\nA2. [Activity] — responsible: [role], timing: months [x–y]"
  });

  sections.push({
    heading: "5. Expected Results & KPI",
    hint: "Quantify. Indicators must have baseline and target values.",
    body:
      (lines(input.expectedResults).map((r, i) => `R${i + 1}. ${r} — indicator: [indicator], baseline: [baseline], target: [target]`).join("\n") ||
        "R1. [Result] — indicator: [indicator], baseline: [baseline], target: [target]") +
      `\n\nKPI summary table:\n| Indicator | Baseline | Target | Source of verification |\n|---|---|---|---|\n| [KPI 1] | [x] | [y] | [report/survey] |\n| [KPI 2] | [x] | [y] | [report/survey] |`
  });

  sections.push({
    heading: "6. Impact",
    hint: "Longer-term effect beyond project duration, aligned with program priorities.",
    body:
      `Beyond the direct results, the project contributes to the program priorities of “${grant.title}”` +
      `${grant.categories.length ? ` (${grant.categories.join(", ")})` : ""}. ` +
      `Long-term impact: [describe expected systemic change after the project ends — economic, social, environmental]. ` +
      `Beneficiaries: ${input.targetGroups || "[target groups]"}.`
  });

  sections.push({
    heading: "7. Sustainability",
    hint: "Who maintains results and pays running costs after the grant ends.",
    body:
      `After project completion, results will be sustained by ${org?.name || "[applicant]"}: ` +
      `[explain the continuation model — own budget line, user fees, municipal budget, partner agreement]. ` +
      `Key risks to sustainability and mitigations are listed in the risk section.`
  });

  sections.push({
    heading: "8. Logical Framework (logframe)",
    hint: "Standard donor matrix connecting objectives, outputs, indicators and assumptions.",
    body:
      `| Level | Description | Indicators | Means of verification | Assumptions |\n|---|---|---|---|---|\n` +
      `| Goal | [long-term change] | [impact indicators] | [statistics] | [external conditions] |\n` +
      `| Outcomes | ${lines(input.objectives)[0] || "[objective 1]"} | [outcome indicators] | [surveys/registers] | [assumptions] |\n` +
      `| Outputs | ${lines(input.activities)[0] || "[activity 1]"} | [output indicators] | [project reports] | [assumptions] |\n` +
      `| Inputs | budget ${money(askMax, grant.currency)} | [spent vs plan] | [financial reports] | [timely disbursement] |`
  });

  sections.push({
    heading: "9. Budget Summary",
    hint: "Line items must match the Budget Generator export. Never inflate market prices.",
    body:
      `Requested grant: ${money(askMax, grant.currency)}${grant.co_financing_required ? " + mandatory co-financing: [amount and source]" : ""}.\n\n` +
      `| Budget line | Amount | % |\n|---|---|---|\n| Personnel | [x] | [x] |\n| Equipment & works | [x] | [x] |\n| Services & travel | [x] | [x] |\n| Indirect costs (max [n]% per call rules) | [x] | [x] |\n| TOTAL | ${money(askMax, grant.currency)} | 100% |\n\n` +
      `Use the Budget Generator tool to produce a detailed, arithmetically verified table and attach it to the application.`
  });

  sections.push({
    heading: "10. Risk Assessment",
    hint: "Honest risks with mitigations. Reviewers distrust 'no risks' claims.",
    body:
      `| Risk | Likelihood | Impact | Mitigation |\n|---|---|---|---|\n` +
      `| Procurement delays | Medium | Medium | [framework agreements, early tendering] |\n` +
      `| Key staff turnover | Low | Medium | [documented procedures, deputy roles] |\n` +
      `| Exchange-rate / inflation | Medium | Low | [budget contingency line if allowed by call rules] |\n` +
      `| [Project-specific risk] | [x] | [x] | [mitigation] |`
  });

  sections.push({
    heading: "11. Timeline",
    hint: "Gantt-style months 1..N with milestones (M).",
    body:
      `Project duration: ${input.durationMonths || "[X]"} months starting [start date].\n` +
      lines(input.activities).map((a, i) => `M${i + 1}: ${a} — months [x–y], milestone: [deliverable + acceptance evidence]`).join("\n") ||
      `M1: [milestone] — month [x]\nM2: [milestone] — month [y]`
  });

  sections.push({
    heading: "12. Partnerships",
    hint: "List only real, confirmed partners with their roles and commitment letters.",
    body:
      lines(input.partners).map((x) => `• ${x} — role: [role], commitment: [letter of intent attached / to be attached]`).join("\n") ||
      "• [Partner 1 — legal name] — role: [role], commitment: [letter of intent attached]\n• [Partner 2] — [role] …"
  });

  sections.push({
    heading: "13. Application Checklist (from the official call)",
    hint: "Verify each item against the official call documents before submission.",
    body:
      `- [ ] Registration/eligibility documents of ${org?.name || "[applicant]"}\n` +
      `- [ ] Budget in the exact template required by the donor\n` +
      `- [ ] Official application form of the call\n` +
      `- [ ] Co-financing confirmation${grant.co_financing_required ? " (MANDATORY for this call)" : " (if applicable)"}\n` +
      `- [ ] Supporting letters from partners\n` +
      `- [ ] Submission before deadline: ${grant.is_rolling ? "rolling intake" : grant.deadline_at || "[see official source]"}\n` +
      `- Official source: ${grant.source_url || "[record official URL]"}`
  });

  return sections;
}
