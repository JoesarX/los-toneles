<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## UI changes REQUIRE visual + workflow verification (mandatory, user rule)

Every change that touches UI (pages, components, styles, layout, copy placement)
must be verified visually **before** committing. "It compiles" is not verification.

1. **Screenshot every affected route** — including modals, dialogs, and open/expanded
   states — at widths **320, 375, 768, 1024, 1280, 1440**. Headless Edge/Chrome via
   `playwright-core` in a TEMP harness is fine (do not add browser-automation deps to
   this repo's `package.json` for verification). Actually **view** the screenshots.
2. **Measure overflow**: `document.scrollingElement.scrollWidth - innerWidth` must be
   `0` at every width, including with long titles, large prices, and many items.
   Fixed widths, `shrink-0` clusters, and grid columns are the usual suspects.
3. **Exercise workflows, not just page loads**: primary flows at mobile, tablet, and
   desktop widths — form submits, modal open/Close/Escape, quantity/tender/stepper
   controls, filters, toggles. Empty, loading, and error states included.
4. **Check colors with numbers**: small text needs contrast ≥ 4.5:1 (measure it).
   Muted text below ~65% opacity on cream/white fails; white text on `terracotta`
   fails — use `terracotta-deep` for text and solid buttons (see `src/lib/money.ts`
   era contrast audit: terracotta-deep = 5.1:1 on cream, 5.6:1 under white).
5. **Edge cases**: sold-out/disabled states, long names overflowing their containers,
   10+ options/items in lists and modals (scroll caps!), keyboard focus visibility,
   touch targets ≥ 36px on POS controls.
6. **Evidence**: gates (typecheck/lint/test/build) **plus** the screenshot/metric
   results go in the commit/PR description. No visual claim without captured evidence.

For authenticated admin pages, mint a local test session instead of weakening auth:
the NextAuth JWT callback re-reads `isAdmin` from the DB by email, so a cookie minted
with `next-auth/jwt`'s `encode` + the local `NEXTAUTH_SECRET` for an existing admin
user works against the local dev server. Never print secrets or session values.

Environment prerequisite: **Node 22.x locally** (Prisma 7 requires ≥20.19;
`engines` declares 22.x). Verify with `node --version` before running gates.

## Anti-hang rules (hard rules, added 2026-12-12)

OpenCode on this PC repeatedly hung on foreground commands whose child processes held the pipe open. These rules prevent that:

- **Never run servers, streaming, interactive, or watch commands in the foreground**: `next dev` / `npm run dev`, `vercel logs`, `vercel login`, `openclaw gateway run`, `ollama serve` / `ollama run`, `tail -f`, any `--watch` mode, REPLs, or anything that waits for input.
- **Start daemons detached**: `Start-Process -WindowStyle Hidden` with stdout/stderr redirected to log files (`-RedirectStandardOutput` / `-RedirectStandardError`). Verify in a separate short call; read logs with `Get-Content -Tail`.
- **No `Start-Sleep` polling loops**: do a single check, report the result, and re-check next turn. If a sleep is unavoidable, cap total sleep at 60 seconds.
- **Never pipe native executables to `Select-Object`** (PowerShell 5.1 pipe-EOF hang): redirect output to a file, then `Get-Content -Tail` the file.
- **Every bash call gets an explicit timeout of 120 seconds or less**, unless it is known-long (builds/installs) â€” and state why if longer.
- **Non-interactive always**: `--yes` / `-y` flags, `CI=true` where relevant, no prompts.
- **Never start OpenClaw / `start-assistant.ps1`** unless Josue explicitly asks in that conversation.
- **Prefer a fresh session per task**; compact proactively instead of marathon contexts.


## Agent map
Read `docs/agent/MAP.md` first. Do not rediscover the tree. Update it when structure/routes/commands/deploy flow change. No Superpowers/heavy skill workflows unless Josue explicitly asks.
