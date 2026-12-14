# Phase II — Expert Evaluation Run Book

Phase II is the expert half of the validation plan: **Level 2, content validity
(CVI)** and **Level 3, heuristic evaluation**. Both run at `/review` and both
write to the same database as Phase III study mode.

Run Phase II *before* Phase III, and fix what it finds before any participant
sees the system. Problems found after Phase III has started belong in Phase IV,
because changing the system mid-phase makes the SUS scores incomparable.

## Setup

The database and facilitator token are the same ones study mode uses, so if
`/study` already works, the only new step is the second migration:

1. Run `drizzle/0001_phase2_evaluation.sql` in the Neon SQL editor (or
   `pnpm exec drizzle-kit migrate` locally). It adds `evaluators`,
   `cvi_ratings` and `heuristic_issues`.
2. Confirm `DATABASE_URL` and `STUDY_ADMIN_TOKEN` are set, and that Vercel
   password protection is on for the deployment.
3. Open `/review`. If setup is incomplete the page says so.

## Who takes part

| Instrument | Code | Who | How many |
|---|---|---|---|
| Content validity (CVI) | `E-01`, `E-02`, … | Clinical pharmacologists, clinical pharmacists, physicians — ≥3 years' experience, familiar with PGx or CDS | 5–7 |
| Heuristic evaluation | `H-01`, `H-02`, … | Trained in usability evaluation, UI design or health informatics | 3–5 |

Nobody who worked on RxGenomics may take part in either, and nobody may do both
on the same version. Written informed consent is taken **on paper** before the
code is issued: the system stores no names, so consent cannot be captured here.

The code prefix decides which instrument opens, so an expert cannot land in the
heuristic form by mistake.

## Level 2 — Content validity

Six output screens are rated, each on a 4-point scale for **relevance** and
**clarity** (`lib/study/cvi.ts`):

| | Screen | What the expert is judging |
|---|---|---|
| S1 | Drug selection | Choosing the medication, and seeing which gene applies |
| S2 | Genotype entry | Entering the result as a laboratory report states it |
| S3 | Recommendation and alert | The headline action, phenotype, and how it was derived |
| S4 | Evidence detail | Full CPIC text, evidence strength, implications, links |
| S5 | Case profile entry | Entering several pharmacogene results at once |
| S6 | Full case report | Every affected Level A drug, most serious first |

Experts rate the **clarity, relevance and clinical usability of the output** —
not whether the recommendation matches CPIC. The knowledge base is built from
CPIC, so that agreement is true by construction and is explicitly not a study
outcome (protocol, Validation Approach, Level 2). The instrument says this on
screen so an expert does not spend their time re-checking CPIC.

Ratings save per screen, so a panel member can stop and return: re-entering the
same code reloads what they have already rated and resumes at the first screen
they have not.

### How it is scored

- **I-CVI** = experts rating 3 or 4 ÷ experts who rated that screen.
  Threshold **≥ 0.78**.
- **S-CVI/Ave** = mean of the I-CVIs. Threshold **≥ 0.90**. This is the
  protocol's scale-level endpoint.
- **S-CVI/UA** = proportion of screens every expert endorsed. Reported
  alongside Ave because it is the stricter of the two and they are often
  confused in write-ups.
- **κ\*** = I-CVI corrected for chance agreement (Polit & Beck 2006).
  >0.74 excellent, 0.60–0.74 good, 0.40–0.59 fair.

A screen only counts the experts who actually rated it, so a half-finished
panel reports honestly instead of treating a missing rating as a rejection.
`/review/admin` marks the panel provisional until five experts have rated.

## Level 3 — Heuristic evaluation

Each evaluator inspects `/`, `/interactions` and `/panel` **alone** and logs
every problem they find: the page, the heuristic violated (Nielsen's ten), a
severity rating (0–4), a description and an optional suggested fix. Adding
`?expert=1` to the evaluator reveals the S1–S4 screen tags, so a report can name
the exact screen.

Evaluators never see each other's reports. Independent inspection is the whole
point of the method — showing one evaluator another's list first would bias what
they find.

Severity is Nielsen's scale: 0 not a problem, 1 cosmetic, 2 minor, 3 major,
4 catastrophic.

### Merging duplicates

Two evaluators will often find the same defect. The protocol's "number of
problems" endpoint means distinct defects, so after all evaluators have
finished, the facilitator opens `/review/admin` and marks the later report
**Duplicate**. Duplicates and severity-0 entries are excluded from the counts
and from mean severity; the raw rows stay in the export either way.

Merging is deliberately a human step. The system does not guess that two
descriptions are the same defect.

## Results and export

`/review/admin` (facilitator token) shows the I-CVI table with values below 0.78
flagged, S-CVI/Ave and /UA per dimension, expert comments, problems grouped by
heuristic and by severity, and the full problem log with triage controls.

Three CSVs, all SPSS/PSPP-ready:

| File | One row per |
|---|---|
| `cvi` | screen × dimension — I-CVI, κ\*, thresholds met |
| `ratings` | expert × screen — the raw 1–4 ratings and comments |
| `issues` | reported problem, with heuristic, severity and triage status |

The summary file is recomputed from the raw ratings on every download, so it can
never drift from the data it came from.

## Feeding Phase IV

Every rating and problem records the `platform_version` it was made against.
When a problem is fixed, set its status to **Fixed** and record the version in
"Fixed in version". That is what lets the report say which Phase II problems
were addressed, and in which build — the protocol's Phase IV refinement step.

Bump `lib/version.ts` when you ship those fixes, and keep the Phase II export
from before the change.

## Checklist

- [ ] IEC approval obtained (Phase II involves human participants)
- [ ] `drizzle/0001_phase2_evaluation.sql` run
- [ ] Written consent on paper from every expert and evaluator
- [ ] Codes issued: E-01… to experts, H-01… to usability evaluators
- [ ] 5–7 experts have rated all six screens
- [ ] 3–5 evaluators have completed their inspection
- [ ] Duplicates merged in `/review/admin`
- [ ] All three CSVs exported and stored
- [ ] Screens below I-CVI 0.78 and problems of severity ≥ 3 fixed
- [ ] `lib/version.ts` bumped, `pnpm test` green, data re-exported
