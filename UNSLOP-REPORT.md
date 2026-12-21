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
