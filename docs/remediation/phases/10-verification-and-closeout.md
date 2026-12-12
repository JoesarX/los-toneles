# Phase 10 — Verification & closeout

- **Fixes:** nothing new — proves 02–09 together and closes the remediation.
- **Depends on:** 02–09 all ☑ in STATE.md. **Agents:** orchestrator runs; fresh `explore`
  subagent does an independent criterion-by-criterion audit (adversarial pass); reviewer on the PR diff.
- **Est.:** S + human QA time.

## Goal
One green, evidenced end-state: no Critical/High from the health check remains open,
prod deploy of the `remediation` branch is a documented, gated, reversible action.

## Steps

1. **Full gates, clean tree:** fresh `npm ci` → typecheck → lint → build → test → `npm audit`
   (record counts). Any red = phase reopens, note in STATE.md.
2. **Criterion sweep:** for every C/H row in `00-MASTER-PLAN.md` §1, the orchestrator
   re-verifies the acceptance evidence (not just "phase done" — the actual behavior:
   tamper attempt fails, cron fails closed, empty-DB migrate works, cart rehydrate
   recomputes, SW updates). `explore` subagent independently re-checks a sample and reports
   discrepancies. Update STATE.md table row-by-row.
3. **Manual QA script** (run against shadow/staging DB; user runs the till-flow items):
   site order (immediate + scheduled + closed-hours rejection) → admin orders page →
   POS register sale with cash open/close → stats page numbers vs export CSV totals match →
   favorites add/remove → feedback submit/view → offline PWA opens home.
4. **Docs closeout:** README gets a minimal "without touching boilerplate-ness" patch —
   actually: replace stock README setup section with real env/build/migrate instructions
   (`.env.example` link, `npm run build`, migration deploy command). Mark deferred
   Mediums/Lows (§7 of master plan) as a follow-up issue list in STATE.md.
5. **Merge checklist (human-gated):** PR `remediation → Production` with per-phase commit
   list; pre-merge: prod backup confirmed, `CRON_SECRET` set in Vercel, migration deploy
   runbook (Phase 05 step 5) scheduled *before/with* code deploy; post-merge: health route
   + one real order smoke. Agent stops at "PR ready" — merge/deploy is the user's action.
6. **STATE.md final entry:** branch merged (sha), deploy date, audit counts, deferred list,
   and "remediation closed" — then this plan is inert history. Modernize branch: recommend
   deletion after merge (user's call).

## Acceptance criteria
- [ ] All gates green from clean install; audit residue explicitly accepted/listed.
- [ ] Every C1–C5 / H1–H6 criterion re-verified with evidence linked in STATE.md.
- [ ] QA script executed; till-flow items signed by user.
- [ ] PR opened (or ready-to-open diff summary) with deploy order: backup → env → migrate → deploy → smoke.
- [ ] STATE.md shows all phases ☑ with reviewer sign-offs; no ⚠ without owner.

## Verification
The phase *is* verification. Attach: gate outputs, tamper/cron test transcripts,
migrate-status output, audit summary, QA checklist results.

## Risks / rollback
Deploy-order mistakes (code before migration) are the classic failure — the runbook order
in step 5 is mandatory. Rollback post-deploy = previous Vercel deployment + DB restore
from pre-deploy backup if Phase 05 DDL already applied (state this in the PR description).
