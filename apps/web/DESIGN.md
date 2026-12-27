# english.now design system

One idea runs through both the marketing site and the app: **speak first, fix as you go.** Every screen is built around real spoken English — human tutors on live calls, word-level pronunciation feedback, inline mistake corrections, and short daily practice. Everything around those moments stays quiet on crisp white paper so the product itself carries the page.

What makes it ours:

- **Sunlit sky blue, deep midnight ink, and white paper.** Cool, clear, iOS-native restraint — warm human photography supplies the warmth, not a cream background.
- **Living product fragments instead of feature cards.** Real conversations, pronunciation rings, spaced-repetition decks, and iPhone frames show the product working rather than describing it.
- **Two clear brand characters.** A glossy midnight-indigo mascot (with blinking pearl eyes) for brand moments and onboarding, and eight 3D studio tutors (Emma, Jack, Priya, Leo, Maya, Marcus, Chloe, David) for speaking practice.
- **Selective Liquid Glass.** Tactile translucent glass appears only on three signature touchpoints — the dashboard tutor call card, the onboarding mascot bubble, and the mobile floating tab bar. Everywhere else stays flat, crisp, and quiet.

---

## 1. Anti-slop rules

Treat these as hard constraints on every new page, component, and refactor.

### Never use these visual defaults

- **No AI cliché palettes:** no warm cream (`#F4F1EA`) with terracotta/clay, no dark-mode acid green, no purple-to-pink SaaS gradients, and **no legacy lime (`#D8FF76`)** in new UI.
- **No broadsheet rail grids:** no full-height `border-x` vertical rails boxing the page. Use open white space and clean alignment.
- **No SaaS card-kit monotony:** never lay out features as identical white boxes with an icon circle, a title, two lines of copy, identical border-radius, and `shadow-md`. Vary container material, scale, and live UI inside each tile.
- **No template chrome:**
  - No tracked-out `ALL-CAPS` eyebrows above headings.
  - No decorative `01 / 02 / 03` markers on unordered grids (use numbers only when order genuinely matters).
  - No `WORD — fragment` labels or middle-dot meta soup (`A · B · C`) in primary UI; separate items with spacing or distinct pills.
  - No `→` appended to button or link copy. Use lucide `ArrowUpRight` only on text navigation links and `ArrowRight` only on explicit forward-step onboarding CTAs.
- **No typographic tells:**
  - Never color, bold, or italicize a single word inside a headline.
  - Never put `font-bold` on `font-geist-serif` — Geist Serif ships in weight `400` only, so bolding triggers browser faux-bold.
  - Never use `italic` on buttons, tabs, or section subheadings.
  - Never use monospace for UI labels, badges, or marketing stats; use Geist Sans with `tabular-nums`.
- **No glass or shadow sprawl:** never put Liquid Glass on standard cards, settings groups, modals, or forms. Never use muddy grey `rgba(0,0,0,0.1)` drop shadows; all shadows are tinted with Ink (`rgba(23,32,51,...)`).
- **No blanket motion:** no fade-and-slide-up on every section, no hover-lift on every card, no decorative floating blobs.

---

## 2. Color

Cool, clear, and light-first. Ink-navy for structure, Sky Blue for brand energy and forward action, pure white for breathing room.

### Core palette

| Name | Hex | Role |
| --- | --- | --- |
| Ink | `#172033` (`#16152A` display) | Headlines, primary marketing buttons, primary body text |
| Slate | `#5B6478` (`#8892A4` muted) | Second clause of headlines, subtitles, secondary copy, icons |
| Paper | `#FFFFFF` | Page canvas, cards, sidebar, lifted fragments |
| Mist | `#F5F7FA` (`#FAFBFD` hover, `#EEF1F5` track) | Recessed bento tiles, secondary fills, progress tracks, hover surfaces |
| Sky | `#28A4FE` → `#1D92FB` | Brand mark backdrop, forward-action CTAs (`brand`), active nav icons, progress fills |
| Night | `#0B111D` (`#0E1524` tiles) | Dark focal surfaces: closing CTA card, live call phone screen, scenario showcase |

### Supporting & semantic colors

| Name | Value | Role |
| --- | --- | --- |
| Cobalt | `#0062CC` (and `#3479D7` progress) | Corrected phrase text, Pro badge text, high-contrast blue accents on light surfaces |
| Ice | `#EEF7FF` | Selected option/tab fills, inline correction callout fill, Pro badge background |
| Signal blue | `#007AFF` | Learner chat bubbles, focus rings, text links |
| Tutor bubble | `#E9E9EB` / `#F2F4F7` | Tutor chat bubbles on light surfaces (with Ink text) |
| Rule | `rgba(23,32,51,0.08)` | Panel borders, sidebar divider, table rules |
| Rule subtle | `rgba(23,32,51,0.06)` | Inner list dividers, subtle ring borders |
| Rule strong | `rgba(23,32,51,0.14)` | Input borders, outline buttons, hover borders |
| Mistake rose | `#F43F5E` (`#FFB4C0` on blue bubbles) | Wavy underline under a learner's mistake. Never a card fill or body text color |
| Verified emerald | `#22C55E` / `#16A34A` | Pronunciation score rings, "Sounds natural" check, saved words, live tutor dot |
| Attention amber | `#F59E0B` / `#FFB020` | Pronunciation words needing work, star ratings |

### Rules

- **Ink anchors marketing; Sky Blue drives action.** On the marketing hero and navbar, primary buttons are solid Ink (`bg-primary`). Sky Blue (`variant="brand"`) is reserved for high-intent momentum: starting a tutor call, advancing onboarding, upgrading to Pro, and the closing CTA.
- **Blue chat grammar:** Signal blue (`#007AFF`) means **you** (the learner's own spoken or typed bubble). Neutral light (`#E9E9EB` / `#F2F4F7`) means the **tutor**. Never flip this mapping.
- **Correction grammar:** Rose wavy underline marks the slip; an Ice callout (`bg-[#EEF7FF] border-[#28A4FE]/25`) with Cobalt (`#0062CC`, weight 600) shows the better phrasing. Errors in forms use `destructive`, never rose.
- **Night is rare:** use `#0B111D` / `#0E1524` sparingly (closing CTA, live voice-call screen, dark scenario bento) lit with a single restrained azure radial glow (`rgba(40,164,254,0.22–0.32)`). Never turn the whole marketing page dark.
- **Pure `#000` is for device bezels only.** All dark UI text and surfaces use Ink or Night.

### Skill-area icon tints (in-app only)

Each practice area keeps one soft pastel tint for its 36px (`size-9 rounded-[10px]`) icon chip on the dashboard and review queue. Never expand these into full card backgrounds.

| Area | Tint | Hex |
| --- | --- | --- |
| Conversation | Sky | `#C5E0FF` |
| Pronunciation | Peach | `#FFD0B5` |
| Vocabulary | Amber | `#FFE3A3` |
| Grammar | Violet | `#E3D4FF` |
| Review | Mint | `#C8F5C4` |

### CEFR badges

Use emerald for A1, teal for A2, blue for B1, indigo for B2, purple for C1 and rose for C2. The level styles in `components/ui/badge.tsx` use the active sidebar item's soft gradient, white top highlight and tinted shadow. Keep the label short (`B1`) and semibold. In Explore, a stronger ring marks the selected level and a separate outline shows keyboard focus.

---

## 3. Brand characters

The brand uses two distinct visual presences with non-overlapping jobs:

- **The Mascot (`LogoMark` & `Mascot`):** A glossy midnight-indigo figure (`#424262` → `#1E1C3A` → `#181633` → `#3479D7`) with luminous pearl eyes (`#FFFFFF` → `#C4D6F0`). Inside `LogoMark`, it sits in a Sky Blue (`#28A4FE` → `#1D92FB`) squircle and performs a quick double-blink on hover/focus. In onboarding (`WelcomeStep`), the full-body mascot breathes, tracks pointer gaze, and reacts to dialogue beats. Never flatten it into a solid silhouette or pair it with lime.
- **Tutors (`Emma`, `Jack`, `Priya`, `Leo`, `Maya`, `Marcus`, `Chloe`, `David`):** Warm 3D studio portraits available in five variants — neutral with pastel studio background (`/images/home/tutor-*.jpg`), neutral transparent cutout (`/images/home/tutor-*-transparent.png`), expressive pose with pastel background (`/images/home/tutor-*-pose.jpg`), expressive pose transparent cutout (`/images/home/tutor-*-pose-transparent.png`), and a light WebP of that cutout for groups (`/images/home/tutor-*-pose-small.webp`), always cropped with `object-cover object-[50%_18%]` or `object-top` so faces stay centered and unobstructed. Tutors carry the human presence in conversations, calls, and pronunciation coaching — replacing abstract illustrations or painted landscapes.

---

## 4. Typography

Two clearly distinct families:

- **Geist Serif** (`font-geist-serif`, self-hosted from `public/fonts/geist-serif`, weight **400 only**) — Editorial warmth for major headlines: marketing hero `h1`, marketing section `h2`s, onboarding question headings, and in-app page greetings (`Good morning, …`, profile name).
- **Geist Variable** (`font-sans`) — Functional clarity for everything else: bento card titles (`h3`), body paragraphs, UI controls, chat bubbles, navigation, and numbers (`tabular-nums`).
- **Noto Sans Arabic** (`font-arabic`) — Automatic fallback for Arabic RTL.

### Scale

| Role | Size / line-height | Family & weight | Tracking | Use |
| --- | --- | --- | --- | --- |
| `title-hero` | `40 → 68px` / `1.08–1.20` | Geist Serif 400 | `-0.055em` | The first title on every public page |
| `title-section` | `32 → 48px` / `1.08` | Geist Serif 400 | `-0.03em` | Marketing section `h2`, closing CTA |
| `title-page` | `32 → 36px` / `1.10` | Geist Serif 400 | `-0.03em` | Dashboard greeting, app page titles, onboarding question |
| `title-card` | `28 → 32px` / `1.08` | Geist Sans 600 | `-0.03em` | Bento tile `h3` |
| `title-block` | `20 → 24px` / `1.25` | Geist Sans 600 | `-0.015em` | Smaller titles inside a section: product rows, blog cards, forms |
| `title-panel` | `16px` / `1.3` | Geist Sans 600 | `-0.012em` | In-app panel headers, practice cards |
| `lead` | `16 → 18px` / `1.55` | Geist Sans 400 | `0` | Hero and section subtitles |
| `body` | `15 → 16px` / `1.6` | Geist Sans 400 | `0` | Paragraphs, quotes, explanations |
| `ui` | `14px` / `1.4` | Geist Sans 500 | `0` | Buttons, nav items, inputs, list rows |
| `caption` | `11 → 13px` / `1.35` | Geist Sans 400–500 | `0` | Dates, timestamps, phonetics, counts |

The six `title-*` roles are utility classes in `src/index.css`. One class sets the font, size, line height, and tracking. Add only color and width beside it:

```tsx
<h3 className="title-card max-w-[14ch] text-ink">{title}</h3>
```

- Don't write `font-geist-serif text-[clamp(…)]` on a heading. If a size is missing, change the scale here and in `index.css`.
- Don't turn these into `--text-*` theme tokens. `cn()` reads `text-section text-ink` as two colors and drops the first.
- Keep section titles clearly smaller than the hero. The step is what makes the hero lead.

### Section header

Build every section on a public page with `Section` and `SectionHeader` from `components/section.tsx`. The first title on a page is `SectionHeader as="h1"`, which switches to `title-hero`, with `pt-14 md:pt-20` above it. Every title below it is `title-section`. Only the home hero writes its own `h1`. `Section` sets the gap above (`mt-20 md:mt-32`). `SectionHeader` sets the title, the 18px slate subtitle, and the gap below.

| `align` | Use |
| --- | --- |
| `split` (default) | Title left, subtitle and link right |
| `center` | Social proof, pricing |
| `stacked` | Title above its copy, such as the FAQ column, product steps, and blog posts |

Use `eyebrow` for a short sentence-case line above the title, such as a step or a date.

### Headline & measure rules

- **Two-tone headlines:** When a section heading has two clauses, pass the second as `mutedTitle` to `SectionHeader`. It sets the first in Ink (`#172033`) and the second in Slate (`#5B6478`), same family, size, and weight (`font-normal` in Geist Serif). Split strictly at a sentence or clause boundary — never accent a single word.
- **Line lengths:** Display and section headings `18ch–20ch`, bento card titles `14ch–18ch`, subtitles `40ch–44ch`, body paragraphs max `68ch`. Use `text-balance` on headlines.
- **Numeric alignment:** Always add `tabular-nums` on timers, scores, streaks, prices, and lesson progress (`3/8`, `02:14`, `5 of 12`).

---

## 5. Layout & surfaces

### Open canvas, calm structure

- **Navbar:** `max-w-7xl mx-auto px-4`, sticky `bg-white/70 backdrop-blur-md`, 3-column desktop grid (`[1fr_auto_1fr]`) with Logo left, centered links, Sign in (ghost) + Sign up (primary Ink) right.
- **Marketing pages:** `max-w-6xl mx-auto px-4` on clean white paper. Sections breathe with `mt-20 md:mt-32` vertical rhythm and asymmetric `7fr / 5fr` section headers (`md:items-end`) — headline left, subtitle/action right. Center alignment is reserved for the Hero, Social Proof title, Pricing header, and Closing CTA.
- **In-app shell (`_dashboard`):**
  - Desktop (`lg+`): Fixed `w-60` sticky white sidebar (`border-r border-[rgba(23,32,51,0.08)]`) + centered `max-w-2xl mx-auto px-4` primary column for daily focus (dashboard, profile, settings). Use `max-w-5xl` only for dense libraries (vocabulary tables, course catalogs).
  - Mobile (`< lg`): Floating Liquid Glass pill tab bar pinned above the bottom safe area (`pb-[calc(5.5rem+env(safe-area-inset-bottom))]` on `<main>`).
- **Onboarding:** Focused single-column stage (`max-w-[440px]` welcome, `max-w-xl` steps, `max-w-3xl` tutor grid) with a single bottom primary CTA. The header holds a back arrow and one progress bar, nothing else. App language and sign out sit under the welcome CTA. Desktop paywall splits into two columns. Use the `short:` variant so a step still fits a small laptop window.

### Radius hierarchy

Radius encodes hierarchy — do not apply one radius everywhere.

| Radius | Class | Use |
| --- | --- | --- |
| `6px` | `rounded-md` | CEFR badges, plan pills, micro-tags |
| `10px` | `rounded-[10px]` | Standard buttons, inputs, 36px skill icon chips |
| `12px` | `rounded-xl` | Nav links, large buttons (`size="lg"`), inner callouts, list selections |
| `16px` | `rounded-2xl` | In-app panels, settings groups, option cards, floating hero fragments |
| `18px` + `6px` tail | `rounded-[18px] rounded-br-md` / `rounded-bl-md` | Chat bubbles (sharp corner toward the speaker) |
| `24–28px` | `rounded-3xl` / `rounded-[28px]` | Marketing bento tiles, pricing cards, dark closing CTA, onboarding bubble |
| `full` | `rounded-full` | Avatars, live badges, billing toggle, mobile tab bar, Liquid Glass call button |

### Three elevation & surface tiers

| Tier | Recipe | Use |
| --- | --- | --- |
| **1. Quiet panel** | White + `border border-[rgba(23,32,51,0.08)] shadow-[0_1px_2px_rgba(23,32,51,0.04)]`, or Mist `#F5F7FA` + `ring-1 ring-[rgba(23,32,51,0.06)]` | Default in-app cards, practice entries, review queue, settings groups, recessed bento tiles |
| **2. Lifted fragment** | `shadow-[0_0_0_1px_rgba(23,32,51,0.06),0_10px_10px_-5px_rgba(23,32,51,0.04),0_20px_25px_-5px_rgba(23,32,51,0.05),0_20px_32px_-12px_rgba(23,32,51,0.06)]` | Hero floating UI fragments, floating breakdown callouts over bento tiles, pricing cards |
| **3. Liquid Glass** | Translucent white-to-ice linear gradient, crisp white inner top specular highlight (`inset 0 1.5px 1px rgba(255,255,255,0.96)`), subtle sky caustic refraction, `backdrop-blur-2xl backdrop-saturate-180` | **Strictly 3 surfaces:** Dashboard `TutorPractice` card, Onboarding `WelcomeStep` speech bubble, Mobile floating `AppMobileNav` pill |

### Hardware framing

When showing mobile UI in marketing sections, render live React UI behind the transparent `/iphone-17-pro-silver.png` frame (screen inset `left/right: 5.2%`, `top/bottom: 2.4%`, `rounded-[15.7%/7.2%]`, shadow `0 24px 48px -12px rgba(23,32,51,0.22)`). Never use low-res static screenshots when a live miniature component can render crisply at any DPI.

---

## 6. Signature patterns

### Hero constellation

Centered Geist Serif display headline, concise subtitle, and primary + secondary button pair — orbited on desktop (`lg+`) by six real product moments rotated gently (`-2°` to `2°`):

1. **Café thread** — Jack's avatar, learner slip with wavy rose underline, typing dots resolving to an Ice-blue fix card.
2. **Saved word deck** — Fanned spaced-repetition cards cycling smoothly with phonetic transcription and review interval.
3. **Pronunciation score** — Listening waveform resolving into an emerald `92` ring + Priya's tip.
4. **Grammar fix** — Irregular verb correction (`goed` → `went`) with CEFR tag.
5. **Today's lesson** — 5-segment Sky Blue progress bar + streak counter.
6. **Live voice/video call** — Learner voice note + Emma's live portrait tile with ticking call timer and live audio bars.

Responsive adaptation: on `md` (tablet), split into 3-card top and bottom clusters; below `md` (mobile), collapse into a single edge-to-edge scrolling marquee strip below the CTAs.

### Asymmetric feature bento

A 12-column grid (`gap-4`) of `rounded-[28px]` tiles that deliberately contrast materials instead of repeating a card template:

- **Full-bleed photographic card (5 cols):** Dark scrim over real learner photography, white title top-left, live listening pill + glass caption + emerald "Sounds natural" badge anchored bottom-left.
- **Recessed Mist + Hardware card (7 cols):** `#F5F7FA` surface, left copy, right iPhone 17 Pro running "Read aloud" with word-level emerald/amber coloring, overlapped by a Lifted white pronunciation breakdown card.
- **Full-width white showcase (12 cols):** White with subtle bottom-right sky radial glow (`rgba(40,164,254,0.14)`), left title + bottom-aligned description & skill chips, right pair of live light/dark iPhones (Emma video chat + Priya voice call).

### The correction moment

The product's defining micro-interaction:

- Inside the learner's Signal Blue bubble: `underline decoration-[#FFB4C0] decoration-wavy underline-offset-[3px]` (or `decoration-[#F43F5E]` on white surfaces).
- In the fix callout (`rounded-xl border border-[#28A4FE]/25 bg-[#EEF7FF]`): the corrected phrase is `font-semibold text-[#0062CC]`; a single short line below in Slate explains why in plain English.

### Comparison + tangible friction

Never ship a bare feature-matrix checkmark table. Pair the table (with a subtle `bg-[#28A4FE]/[0.08]` wash on the English Now column) with a recessed Mist card showing **proportional monthly cost bars** and a **booked-solid tutor calendar** overlapped by a Lifted "Now — Ready when you are" card.

### Calm in-app dashboard

```
┌────────────┬────────────────────────────────────────┐
│ Sidebar    │  Tuesday, December 15                  │
│ w-60       │  Good morning, Name  (Geist Serif 400) │
│            │                                        │
│ [Logo]     │  ┌──────────────────────────────────┐  │
│            │  │ Liquid Glass Tutor Call Card     │  │
│ • Home     │  │ [Start call (Sky Blue pill)] (◯) │  │
│   Lessons  │  └──────────────────────────────────┘  │
│   Vocab    │                                        │
│   Profile  │  ┌────────┐  ┌────────┐  ┌──────────┐  │
│            │  │ [sky]  │  │ [vio]  │  │ [peach]  │  │
│ 🔥 12  5m  │  │ Chat   │  │Grammar │  │Pronunc.  │  │
│ [Upgrade]  │  └────────┘  └────────┘  └──────────┘  │
│ [Account]  │                                        │
│            │  ┌──────────────────────────────────┐  │
│            │  │ Review queue                     │  │
│            │  │ ──────────────────────────────── │  │
│            │  │ [amb] Words              [12]  › │  │
│            │  │ [vio] Mistakes            [4]  › │  │
│            │  │ [ava] Practice call            › │  │
│            │  └──────────────────────────────────┘  │
└────────────┴────────────────────────────────────────┘
```

### Onboarding

A whisper-faint monochrome SVG line backdrop (`5–7%` Ink opacity, radial edge mask) sits behind a centered Liquid Glass speech bubble with downward glass tail and the interactive full-body `Mascot`. Subsequent steps use clean Geist Serif titles (`StepHeading`) over white `rounded-2xl` cards (`OptionCard`) that shift to `bg-ice` with a 2px Sky ring when chosen.

Order: welcome, gender, age, native language, goal, **talk**, level, interests, time, **day**, focus, **growth**, tutor, plan, paywall. The list lives in `STEPS` (`onboarding-data.ts`).

- **Questions** ask only what changes the plan. One answer moves on by itself. Several answers wait for Continue.
- **Gender and age** (`PortraitStep`) are answered by picking a face. They are asked only here, and each has a way to pass, saved as nothing. The faces in `/images/onboarding` share the tutors' 3D style but never a tutor's exact look, so nobody meets "themselves" as a tutor later. The age faces follow the chosen gender and mix when it was passed.
- **Interstitials** (bold above) ask nothing. Each one pays off the answer before it: a first exchange in the learner's chosen setting, their minutes placed in a busy day, their hours after 12 weeks. Keep them to one visual and a line or two of copy. Never put two in a row, and only show numbers worked out from the learner's answers.
- **Plan** shows the real first unit from `journey.preview`. Every answer is a chip that opens its question and comes back.
- **Paywall** is built from the same `ProOffer` pieces as the upgrade dialog (`components/pricing/pro-offer.tsx`), with "Continue with Free" always visible.

### Pro celebration

What the learner sees coming back from Paddle (`components/dashboard/upgrade-success-overlay.tsx`). It opens straight into the celebration once Pro is on, with no confirming step and no mascot. It is the one place where confetti fills the screen.

- **The party:** the learner's own tutor springs up past the card's top edge, a friend follows on each side, and classic paper confetti falls across the whole page behind the window.
- **Late payment:** if Pro isn't on after 25 seconds, a toast says so. The window still opens when it is.

It stays open until the learner chooses. With reduced motion it goes straight to the finished scene.

---

## 7. Components

### Buttons (`components/ui/button.tsx`)

| Variant | Appearance | Use |
| --- | --- | --- |
| `default` | Solid Ink (`bg-primary text-primary-foreground`) | Primary marketing actions (Navbar Sign up, Hero Get started) |
| `brand` | Sky Blue gradient, Night label and subtle inner highlight | Start call, onboarding Continue, popular Pro CTA, closing CTA |
| `cobalt` | Solid Cobalt (`bg-cobalt text-white`, `#0056B3` hover) | In-app primary actions (Start cards, Send, Check, Continue, Save) |
| `outline` | White fill, `border-[rgba(23,32,51,0.14)]`, Ink text, Mist hover | Secondary actions ("Book a demo", non-popular pricing tiers) |
| `ghost` | Transparent, subtle neutral hover | Navbar "Sign in", secondary toolbar actions |
| `secondary` | Mist fill with Ink text | Supporting actions in a toolbar or panel |
| `link` | Cobalt text with underline on hover | Text navigation and inline actions |
| `destructive` | Red fill | Sign out, irreversible deletion |

Rules:

- **One primary CTA per viewport.** Hero uses `default` + `outline`; Closing CTA uses `brand` + translucent dark outline (`bg-white/[0.06] border-white/15`). Never place two filled primaries side by side.
- **Tactile press feedback** on high-touch app buttons: `active:scale-[0.97]` to `active:scale-[0.985]`.
- **Visible keyboard focus** on every interactive element: `focus-visible:ring-[3px] focus-visible:ring-[#28A4FE]/40` (or `#007AFF]/40`).

#### Reusing the button

Choose the variant for the action and the size for the surrounding layout. Use `sm` (32px) for compact toolbars, `default` (36px) for forms, `lg` (40px) for prominent actions and `xl` (48px) for touch-first steps. Text buttons can grow taller when translations wrap. The matching square sizes are `icon-sm`, `icon`, `icon-lg` and `icon-xl`. Give each icon-only control an accessible name.

```tsx
<Button type="submit" loading={isSaving}>{t("settings.common.save")}</Button>
<Button variant="brand" size="xl" className="w-full" onClick={onNext}>
	{t("actions.continue")}
	<ArrowRight className="rtl:rotate-180" />
</Button>
<Button variant="outline" asChild>
	<Link to="/login">{t("auth.signIn")}</Link>
</Button>
<Button variant="ghost" size="icon" aria-label={closeLabel} onClick={onClose}>
	<X />
</Button>
```

Native buttons default to `type="button"`. Set `type="submit"` explicitly for form submission. Use `asChild` with one link or Radix control to keep its semantics. Leave the label in place while `loading` is true so the spinner preserves the button's width and accessible name. Use `disabled` for unavailable actions.

### Navigation

- **App desktop sidebar (`components/app/sidebar.tsx`):** `w-60`, active item uses a spring-animated Ice pill (`layoutId="sidebar-nav-pill"`, `rgba(242,249,255,0.96)` with `1px rgba(40,164,254,0.16)` ring) and switches the icon from `outlined` Slate to `filled` Sky (`#1D92FB`). Bottom utility stack holds Streak + Daily Commitment Ring (`CommitmentRing`), sky-tinted Upgrade card (free users only), and Account Switcher popover.
- **App mobile bar:** Floating Liquid Glass pill (`rounded-full`) with sliding frosted lens (`LIQUID_GLASS_TAB_LENS`) behind the active tab.

### Grouped lists & settings

Use white `rounded-2xl` containers with `border-[rgba(23,32,51,0.08)]`, `shadow-[0_1px_2px_rgba(23,32,51,0.04)]`, and `divide-y divide-[rgba(23,32,51,0.06)]`. Rows have comfortable touch targets (`min-h-12`, hover `bg-[#F5F7FA]`) and subtle `ChevronRight` affordances (`rtl:rotate-180`).

---

## 8. Marketing home anatomy (`_public.index.tsx`)

```
Navbar (sticky translucent white, max-w-7xl)
├─ Hero ──────────── centered Geist Serif h1, subtitle, Ink + Outline CTAs
│                    orbited by 6 living product fragments (mobile: marquee)
├─ subtle divider ── border-t border-border/50
├─ Features ──────── 7/5 serif two-tone header + 12-col asymmetric bento
│                    (Photo 5 cols, Mist + iPhone 7 cols, White + Dual iPhones 12 cols)
├─ Social Proof ──── full-bleed dual-row testimonial marquee (pauses on hover)
├─ Compare ───────── 7/5 serif header + Mist cost/calendar card + highlighted table
├─ Pricing ───────── centered serif header, pill billing toggle, 3 lifted cards (Pro ringed Sky)
├─ FAQ ───────────── 1/4 serif intro + contact link, 3/4 clean ruled accordion
└─ Closing CTA ───── Night (#0B111D) rounded-3xl card, subtle dot grid & azure halo, Sky CTA
Footer (4-col link grid, mascot mark, language switcher)
```

---

## 9. Motion

- **Spend boldness on one orchestrated moment per view.** In the hero, floating fragments settle in with a tight stagger (`delay: 0.25 + index * 0.08`), then two one-shot product reveals play once (`CafeThread` typing → fix at `2.4s`; `PronunciationCard` listening → `92` ring at `2.8s`).
- **Living cues stay quiet:** live audio bars, ticking call timer, cycling saved-word deck, and hover-pausable testimonial marquees run gently without stealing focus from headlines.
- **Functional UI physics:**
  - Active nav pill spring: `type: "spring", stiffness: 480, damping: 36, mass: 0.85`.
  - Standard ease-out: `[0.2, 0.8, 0.2, 1]` (or `[0.22, 1, 0.36, 1]` for speech-bubble reveals).
  - Durations: `150ms` hover/press, `280–300ms` state swaps, `600–700ms` hero/chart entrances.
- **Reduced motion is non-negotiable:** always check `useReducedMotion()` / `motion-reduce:animate-none`. When reduced, disable marquees, breathing/drift loops, and breathing halos, and render revealed demo states immediately.

---

## 10. Writing & localization

- **Write from the learner's seat:** "Practice ordering coffee" or "Small talk at work," never "AI-powered scenario modules."
- **Plain, active CTAs:** "Start call", "Start speaking", "Get started", "Review 12 words". Keep the action verb identical from trigger to confirmation toast.
- **Errors don't apologize:** state what happened and what to do next ("That email is already registered. Sign in instead.").
- **Empty states invite action:** "No saved words yet. Tap any word during a conversation to review it here."
- **Sentence case everywhere** — headlines, buttons, nav links, tabs, and badges.
- **14 languages & RTL:** route every string through `@english.now/i18n`. Leave horizontal room for German/Ukrainian expansion and mirror directional arrows (`rtl:rotate-180`) and chat bubbles in Arabic.

---

## 11. Quality floor & dark mode

- **Responsive down to 360px.** Zero horizontal overflow; mobile drawers and floating nav respect `env(safe-area-inset-bottom)`.
- **Contrast:** Ink on Paper (`16:1`), Slate on Paper (`5.7:1`, AA body), Cobalt `#0062CC` on Ice `#EEF7FF` (passes AA). Never put Slate on Mist below `14px`, and never put white text on pale sky tints.
- **Accessibility:** mark decorative hero fragments, bento mocks, and SVG backdrops `aria-hidden="true"`. Provide `sr-only` labels on star ratings, icon-only controls, and progress bars. Keep visible keyboard focus rings on every interactive element.
- **Dark mode direction:** Paper → `#0B111D`, elevated surface → `#121A2B`, Ink → `#F1F5F9`, Slate → `#94A3B8`, rules → `rgba(255,255,255,0.08)`. Sky Blue (`#28A4FE` / `#1D92FB`) and Signal Blue (`#007AFF`) retain their roles unchanged.

---

## 12. Tokens (`src/index.css`) & legacy cleanup

### Target `@theme` tokens to consolidate in `apps/web/src/index.css`

Many components currently hardcode `#172033`, `#5B6478`, `#F5F7FA`, `#28A4FE`, `#1D92FB`, and `rgba(23,32,51,0.08)`. Consolidate them into semantic theme tokens as files are touched:

```css
@theme {
	--color-ink: #172033;
	--color-ink-display: #16152a;
	--color-slate-ink: #5b6478;
	--color-slate-muted: #8892a4;
	--color-mist: #f5f7fa;
	--color-mist-hover: #fafbfd;
	--color-track: #eef1f5;
	--color-night: #0b111d;

	--color-sky-top: #28a4fe;
	--color-sky-bottom: #1d92fb;
	--color-cobalt: #0062cc;
	--color-ice: #eef7ff;
	--color-signal: #007aff;

	--color-rule: rgb(23 32 51 / 0.08);
	--color-rule-subtle: rgb(23 32 51 / 0.06);
	--color-rule-strong: rgb(23 32 51 / 0.14);

	--tint-conversation: #c5e0ff;
	--tint-pronunciation: #ffd0b5;
	--tint-vocabulary: #ffe3a3;
	--tint-grammar: #e3d4ff;
	--tint-review: #c8f5c4;
}
```

### Legacy patterns still in the repo — do not copy into new code

When editing older screens, migrate away from these holdovers instead of repeating them:

| Legacy pattern | Found in | Replace with |
| --- | --- | --- |
| Lime brand accent (`#D8FF76`, `bg-now-gradient`, `variant="progress"`) | Old sidebar SVGs, some practice modals & badges | Sky Blue (`variant="brand"`, `#28A4FE` → `#1D92FB`) and Ice/Cobalt (`#EEF7FF` / `#0062CC`) |
| `font-lyon` + italic tabs/buttons | `vocabulary.tsx`, practice dialogs (`conversation.tsx`, `pronunciation.tsx`) | `font-geist-serif font-normal` for headings; upright `font-sans` for tabs and buttons |
| Hand-written title sizes (`font-geist-serif text-…`) | App pages, unused files in `components/home` | The `title-*` classes. Never add `font-bold` to Geist Serif: it has no bold, so the browser fakes one |
| `gradientblack` dark charcoal buttons | Practice dialogs, legacy forms | `default` (Ink) or `brand` (Sky Blue) |
| Uppercase tracked eyebrows (`COURSE`, `SCENARIOS`) | Optional card chrome in `home/features.tsx` | Sentence-case labels or omit the eyebrow |
| Old `components/sidebar.tsx` | Deprecated legacy sidebar | `components/app/sidebar.tsx` (`AppSidebar` + `AppMobileNav`) |
