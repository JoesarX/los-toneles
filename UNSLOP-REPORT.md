# Unslop report — Los Toneles (experiment, `unslop-experiment` branch)

Skill: `.agents/skills/unslop/` (unslop by Damir Sokolovsky, CC BY 4.0).

## Verdict before editing

**Light slop, polish mode.** This is not a generic AI template: it already has a real
brand (warm cream/sand ramp, deep-blue `tonel`, terracotta, Fraunces display +
Manrope, real food photography, a barrel-glyph logo mark). Per the skill's polish
mode, the palette, typefaces, section order and photography stay; only audited
signs are fixed. No image generation (none paid, per task rules), no new
dependencies. Content, routes, data logic, Prisma and auth are untouched.

Screens audited: home (`src/app/(site)/page.tsx` + HeroCarousel, FeaturedProducts,
CategoryCard, ProductCard, SiteHeader, SiteFooter) and the menu landing
(`src/app/(site)/menu/page.tsx`). There is no reservations route in this repo;
`/contact-us` (hours/location) is the closest equivalent and was scanned by grep
only (same eyebrow/blob patterns noted as follow-up at the end).

## Audit (sign → where it lives)

### Color
- Blurred color blob behind content — `CategoryCard.tsx:32-35` (`blur-3xl` orb behind the photo), `menu/page.tsx:18-21` and header gradient `from-sand/60` on the menu hero.
- Hue-less gradient as surface — `ProductCard.tsx:26` (`bg-gradient-to-br from-sand/70 …`) behind every product photo.
- Terracotta used as small text at 3.62:1 on cream (measured) — eyebrows in `page.tsx`, `FeaturedProducts.tsx`, `menu/page.tsx`; category slug in `ProductCard.tsx:57`. Repo rule + tokens require terracotta-deep (5.10:1 on cream) for text.
- White on `terracotta` at 3.99:1 — cart button `SiteHeader.tsx:65`. Must be terracotta-deep (5.63:1).
- Muted text below contrast — `text-espresso/50` (3.12:1) stat labels `page.tsx:97,131`, footer `text-cream/45` (3.41:1) labels `SiteFooter.tsx:46,66,98`. `/65` espresso (4.86:1) and cream/70 (6.01:1) are the passing floors.
- Accent spread everywhere (terracotta + amber + olive + tonel all competing in chrome) — mostly contained already; fixing the blobs/eyebrow color quiets it. Amber on dark (7.42:1) and espresso-on-amber (7.42:1) pass and stay in the hero/dark section only.

### Type
- Uppercase tracked-out labels (`text-xs font-bold uppercase tracking-[0.28em]`) — every section eyebrow (home ×4, FeaturedProducts, menu), footer labels, header tagline, stat labels. Classic sign.
- Weights: `font-bold` (700) on labels/buttons/badges throughout — tokens cap emphasis at 600.
- Negative tracking is global (`globals.css:77`, `-0.02em` on all headings incl. small card titles) — left as-is for large display; not worsened.
- Numbers: decorative step numerals formatted `01/02/03` (`page.tsx:183`); prices lack `tabular-nums`.

### Icons
- `Sparkles` icon as pure decoration on the "Pedidos en línea muy pronto" pill (`page.tsx:167`) — the sparkle sign.
- Mixed icon sizes: 24px (`h-6 w-6`) feature/step icons vs 16px inline icons vs 20px elsewhere — no single size.

### Spacing
- Radius is one-off everywhere: `rounded-[2rem]` / `rounded-[2.5rem]` on nearly every card and panel (home, ProductCard, CategoryCard, menu) — everything the same oversized pill-ish radius, no nested-radius math.
- Buttons are full pills (`rounded-full`) including nav, cart, hero CTAs — "not everything is a pill".
- Section rhythm itself is actually on the 4px scale (py-10/12, gap-6, p-6) — kept.

### Copy
- No exclamation hype, no greeting headline, no fake proof — copy is already specific ("Desde 1973", real hours/address from `site` data). The `¡Gracias!` toast in feedback is Spanish grammar, not hype; left alone.
- Hero slide 2 headline is the vaguest ("Con el mismo sabor y calidad de siempre") but it is real brand copy and the task says keep content — left, noted here only.

### Components / landing
- Glowing pills for counts: cart count badge is fine (functional), but "Favorito" star pill on ProductCard + category kicker pills + sold-out pill are three pill styles competing on one card.
- The story-overlap photo has a gradient overlay div with nothing over it (`page.tsx:91`) — dead decoration.
- Hero is already a real scene (full-bleed food photos, text on the calm left) — the strongest part of the page; kept as-is except button radius/motion.

### Motion
- `hover:-translate-y-1` + `hover:shadow-lift` on ProductCard/CategoryCard; `group-hover:scale-105` on card images; `group-hover:-rotate-6` on the logo (`SiteHeader.tsx:133`); bare `transition` (all properties) on buttons; `transition-all` on hero dots (`HeroCarousel.tsx:141`); `--animate-float` defined in globals (unused on public site).
- Skeleton `animate-pulse` is a genuine loading state — kept.
- Focus-visible ring already exists in globals — kept.

## Direction (5 lines)

- **Product.** Los Toneles is a Honduran family restaurant in Tegucigalpa (since 1973) whose site shows the menu, the story and how to visit/order for pickup.
- **Character.** warm, homemade, a little formal — like a family dining room, not a fast-food app.
- **World.** wood, cream tablecloths and clay/terracotta kitchenware: warm neutrals, terracotta-deep accent, Fraunces headlines over real dish photography.
- **Moments.** (1) The full-bleed hero food photographs carrying all the color; (2) the dark-blue "Cómo pedir" band with amber numerals. Everything else stays quiet cream/sand.
- **Signature.** The short terracotta rule before each section eyebrow (already in the code) — kept, but sentence-case and deepened to pass contrast; plus the barrel glyph in the logo.

## Passes applied

Applied in skill order, polish mode (palette, typefaces, layout, photography and
all copy kept; only the audited signs changed):

1. **Spacing / radius** — every `rounded-[2rem]`/`rounded-[2.5rem]` card and panel
   on home, menu and the shared cards became `rounded-2xl` (16px); CTA buttons
   stopped being full pills (`rounded-full` → `rounded-lg`); small badges became
   `rounded-md`. Section padding/gaps were already on the 4px scale and stayed.
2. **Color** — removed the blurred color orbs (`CategoryCard`, menu header), the
   menu header gradient wash and the `ProductCard` gradient backdrop (now flat
   `bg-sand/40`); removed the dead gradient overlay on the story photo. Text that
   failed contrast now uses the passing floor: `terracotta` → `terracotta-deep`
   for eyebrow/category/icon text (3.62:1 → 5.10:1 on cream), cart button
   `terracotta` → `terracotta-deep` (white text 3.99:1 → 5.63:1), `espresso/50`
   labels → `espresso/70` (3.12:1 → ~5.5:1), footer `cream/45` → `cream/70`
   (3.41:1 → 6.01:1), sold-out badge → `terracotta-deep`. The warm ramp, tonel and
   amber stays exactly as the brand had it.
3. **Icons** — removed the decorative `Sparkles` icon (and its pill became quiet
   text); removed the `Star` inside the "Favorito" badge; feature/step tile icons
   normalized from 24px to 20px (`h-5 w-5`), inline icons stay 16px. One lucide
   set throughout (already the case).
4. **Copy** — kept verbatim (task rule: keep all content). Verified: no hype
   words, no greeting headline, no invented proof on the audited screens. Only
   presentation changed: labels are sentence case as written in the data.
5. **Type** — every tracked uppercase label (`OVERVIEW`-style eyebrows, stat
   labels, footer headings, header tagline, badges) is now sentence case,
   `font-semibold` (600) instead of bold (700), at 12–14px with normal tracking.
   Prices, stats and the cart count got `tabular-nums`; decorative step numerals
   `01/02/03` became `1/2/3`. Fraunces + Manrope kept (real brand type, fits the
   "warm, homemade, a little formal" character).
6. **Layout** — unchanged by design (polish mode): sections, order and the
   full-bleed photo hero (text on the calm left of the dish photo) already match
   the skill's scene-hero pattern, so nothing moved.
7. **Details** — quieter cards: hover-lift and big warm shadows removed from
   product/category cards (border deepens instead); the per-category colored
   badges became one quiet `sand` badge style; nested radii now follow the
   16px card / 8px control scale. Logo barrel mark kept flat, no shadow.
8. **Visuals** — no new imagery (no paid generation): the moments are the real
   hero food photography and the dark-blue "Cómo pedir" band, which were already
   the richest parts. Decorative filler (orbs, gradient washes, dead overlay)
   was the only visual removal.
9. **Motion** — removed `hover:-translate-y-1`, image `group-hover:scale-105`,
   logo `group-hover:-rotate-6`, and the cards' `hover:shadow-lift`. Bare
   `transition` became `transition-colors` (named properties, 200ms) on buttons
   and links; hero dots now transition named `width,background-color` instead of
   `transition-all`. The loading skeleton pulse stays (it is a real loading
   state). Focus-visible ring was already in place.

## Verification

- `npm run typecheck` — pass. `npm run lint` — 0 errors (1 pre-existing warning
  in the untracked `.agents/` skill script, not this work). `npm test` — 54/54
  pass. `npm run build` — pass.
- Visual: built site served locally and screenshotted (headless Edge) at 375px
  and 1280px for home and menu, and viewed. Horizontal overflow measured via
  Edge CDP at 375px: `scrollWidth - innerWidth = 0`. (A naive `--window-size`
  screenshot clips at 375px without mobile emulation — that is an Edge capture
  artifact, not page overflow; verified with proper device emulation.)
- Contrast numbers above were computed from the actual hex tokens.

## How to preview

    npm run build
    npm start            # or the detached variant used in this session

then open http://localhost:3000/ (and /menu). For dev: `npm run dev` (detached —
see repo anti-hang rules).

## Follow-ups (not changed here, same patterns)

- `/contact-us`, `/feedback`, `/cart`, `/orders`, product and category pages
  repeat the same eyebrow/blob/full-pill patterns; apply the same pass there
  when touched (the category cards already changed via the shared component).
- Hero slide 2 headline is the vaguest copy on the page; tightening it is a
  copy decision for the owner, not a unslop fix.
- No reservations route exists in this repo; nothing to unslop there.

Credit: unslop by Damir Sokolovsky (@heydamir), CC BY 4.0.

---

# Admin unslop run (`unslop-admin`, from `modernize`)

Scope: `src/app/(admin)/**`, `src/components/admin/**`, `src/components/AdminNavBar.tsx`.
Hard constraints honored: no workflow, data, API, auth or handler changes; POS tap
targets raised where they were under 40px, never reduced; density (9–12px POS
type) kept because POS speed depends on it — polish mode, same as the public run.

## Admin audit (sign → where it lives)

- **Tracked uppercase bold micro-labels everywhere** — `font-bold uppercase
  tracking-[0.14em–0.24em]` at 9–12px in every POS panel (CartPanel, TenderPanel,
  CashSessionModal, OnlineOrdersStrip), page eyebrows (orders, products, stats,
  feedback), form labels (ProductForm), table headers (stats). The single most
  repeated sign in admin.
- **Weight 700 as the default** — `font-bold` on names, prices, buttons, badges
  and labels throughout; no 400/500/600 hierarchy (tokens cap emphasis at 600).
- **Numbers not tabular** — money (`formatMoney`) and stats render in proportional
  figures that jitter while counting/typing (POS totals, tender input, stats
  cards, order amounts). One inherited `tabular-nums` fixes all of it.
- **Hue gradients in charts** — stats bars `bg-gradient-to-t from-terracotta
  to-amber` (timeline) and `bg-gradient-to-r …` (top-products bars); every other
  bar is already solid terracotta — the gradient bar is the odd one out.
- **Gradient/photo backdrops** — `bg-gradient-to-br from-sand/60 to-cream` behind
  catalog thumbnails (CatalogPanel), product-form image preview and admin product
  cards; `backdrop-blur` on product-card status pills (products page).
- **Pill-everything buttons** — POS header actions, category chips, filter tabs,
  empty-state CTAs, modal buttons are all `rounded-full`; cards are
  `rounded-3xl`/`rounded-[2rem]`-era radii with `shadow-lift` modals and
  `shadow-soft` on primary buttons (colored/warm glow shadows).
- **Contrast failures at small sizes (measured)** — `text-olive` on `bg-olive/10`
  = 4.12:1 (PosHeader "Solo efectivo" chip, sound-on state, TenderPanel "Exacto",
  CartPanel "Cambio:" line); `text-tonel/60` = 3.46:1 (CashSessionModal label);
  `text-espresso/60` = 4.34:1 (CartPanel last-sale subtext). Passing already:
  espresso/65 on white 5.07:1, on sand 4.64:1; terracotta-deep on terracotta/10
  4.99:1; amber on tonel 5.27:1; large olive change figure at 20px is large-text
  legal (≥3:1) and stays.
- **Motion** — catalog thumbnail `group-hover:scale-105`, product button
  `hover:shadow-md`, bare `transition` (all properties) on most POS/admin
  buttons, `transition` on chart bars. Skeleton `animate-pulse` and `Loader2`
  spins are real loading states — kept.
- **Copy** — `placeholder="Buscar producto..."` and `placeholder="Describe el
  producto para el menú..."` (wordy ellipsis placeholders); no hype, no
  exclamation marks in admin UI text. Modal overlays use `backdrop-blur-sm`
  over the POS (blur cost on every modal open).
- **Icons** — mixed 12/14/16/24px in the same rows (POS header 14px icons next to
  16px; table/card icons 16px; stats section icons 16px; empty-state icons
  20–24px). Dense POS micro-icons (12px in 28px steppers) are tied to tap-target
  fixes below rather than cosmetic bumps.
- **Tap targets under 40px in the POS** — cart quantity steppers `h-7 w-7` (28px),
  tender bill cells `h-8` (32px), header icon button `h-9` (36px), category chips
  ~26px, text buttons ("Vaciar", "Limpiar") with no padding. Raised to ≥40px;
  the register layout is a flex column with `min-h-0` scroll areas, so the extra
  height is absorbed by the item list, not page overflow.

## Admin direction (5 lines)

- **Product.** The internal tool staff use all shift to ring sales at the till,
  manage orders/products, and read the day's numbers.
- **Character.** fast, plain, a little warm — a sturdy till drawer, not a dashboard poster.
- **World.** the same dining room as the public site (cream, sand, tonel, terracotta) but the chrome goes quieter and denser because staff live in it for hours.
- **Moments.** the POS totals/change figures and the stats revenue chart — the only places color gets loud (solid terracotta accent, tabular figures).
- **Signature.** the same short terracotta rule before section eyebrows as the public site (sentence-case now), so admin and site read as one product.

## Admin passes applied

In skill order, visual only — no handler, query, API or workflow code touched
(every change is a class string or a placeholder string):

1. **Spacing / tap targets** — POS density kept, but every interactive target
   that was under 40px is now ≥40px: cart quantity/remove steppers 28px → 40px
   (icons 12px → 16px), tender bill cells and "Exacto" 32px → 40px, POS header
   buttons get `min-h-10` (sound toggle 40×40), catalog category chips get
   `min-h-10`, strip/modal/text buttons ("Vaciar", "Limpiar", "Descartar",
   online-order alerts) get `min-h-10`. The register flex layout (`min-h-0`
   scroll areas) absorbs the extra height in the item list.
2. **Color / contrast** — olive small text moved off its failing tint:
   "Solo efectivo" chip, sound-on state and "Exacto" are now white with an
   olive border (olive on white 4.64:1 vs 4.12:1 on olive/10); CartPanel
   "Cambio:" line olive → tonel, its subtext espresso/60 → /70 (4.34:1 → ~5.5:1);
   CashSessionModal `tonel/60` label (3.46:1) → espresso/70. Hue gradients in
   stats bars (`from-terracotta to-amber`) → solid terracotta like every other
   bar; thumbnail/image gradient backdrops → flat `bg-sand/40`; modal
   `backdrop-blur-sm` removed (also removes blur cost per POS modal open);
   modal `shadow-lift` → `shadow-soft`, button `shadow-soft` removed.
3. **Icons** — header/strip/nav icons normalized to 16px (`h-4 w-4`) where they
   sat at 14px or 12px next to 16px icons; 12px icons remain only inside dense
   non-header POS chips where the parent target is a status label, not a button
   (noted, not chased cosmetically).
4. **Copy** — placeholders shortened ("Buscar producto...", "Describe el
   producto para el menú..." → short labels). No other copy changed; no
   exclamation marks or hype existed in admin UI text.
5. **Type** — all tracked uppercase micro-labels (45+ instances) are now
   sentence case at `font-semibold`; `font-bold` (700) → `font-semibold` (600)
   across admin. **Tabular numbers:** one inherited
   `[font-variant-numeric:tabular-nums]` on the admin layout wrapper, so every
   money figure, total, tender input, stat and table number in admin aligns
   without touching a single component's logic.
6. **Layout** — unchanged (POS proportions and workflows are the product).
7. **Details** — control radius consistency: pill buttons (`rounded-full`) →
   `rounded-lg` on POS header, chips, filter tabs, modal actions, empty-state
   CTAs and AdminNavBar links; cards/modals `rounded-3xl` → `rounded-2xl`.
   Status dots, count badges, avatars and progress bars stay round (they are
   dots/counts, not buttons).
8. **Visuals** — no imagery touched; the "moment" remains the POS totals and
   stats chart, now with solid-accent bars and tabular figures.
9. **Motion** — catalog thumbnail zoom and product-button hover shadow removed;
   every bare `transition` (all-properties) on buttons/inputs became named
   `transition-colors`; stats bars use `transition-opacity`. Loading spinners
   and skeleton pulses kept (real loading states).

A scripted first pass produced one artifact (`p-3-sm`/`p-4-sm` where a
`backdrop-blur-sm` removal landed mid-class on the three modal overlays);
caught by reading the diff, fixed by hand, and re-grepped clean.

## Admin verification

- `npm run typecheck` ✓ · `npm run lint` ✓ (0 errors; 1 pre-existing warning in
  the untracked `.agents/` skill script) · `npm test` ✓ 54/54 ·
  `npm run build` ✓.
- **Screenshots: not reachable in this environment.** Admin routes sit behind
  `getServerSession` + a Prisma `isAdmin` re-read in the JWT callback; the local
  `.env` database (localhost Postgres) is not running here, so a minted test
  cookie (attempted per repo AGENTS guidance, values never printed) cannot pass
  the server-side check. No auth was weakened to force this. The changes are
  class-string-only (verified by diff), so visual risk is confined to the
  intended styling; please eyeball `/admin/register` first on a machine with
  the DB up — especially the cart column, where steppers/tender now take
  ~40px more vertical space than before (absorbed by the scrolling item list
  in the flex layout).
- Preview: with the DB running, `npm run build && npm start`, sign in as an
  admin, open `/admin/register`, `/admin/orders`, `/admin/products`,
  `/admin/stats`, `/admin/feedback`.

Credit: unslop by Damir Sokolovsky (@heydamir), CC BY 4.0.

