---
name: "itoya — Fairytale Crochet & Gift Boutique"
description: "A whimsical, cottagecore-inspired editorial ecommerce design system blending soft pastel botanicals with subtle Bangladeshi cultural craft motifs."
---

## Overview

**itoya** (*"A little magic, made by hand"*) is a Bangladeshi handmade crochet and gift boutique. The interface evokes entering a tiny, sun-dappled fairytale garden filled with handmade treasures—warm, nostalgic, delicate, and culturally rooted without ever feeling childish.

The visual direction pairs **Modern Editorial Minimalism** (generous breathing room, large lifestyle photography, refined serif headlines) with **Tactile Cottagecore Craft** (soft pastel surfaces, organic rounded corners, and delicate hand-drawn botanical and Bangladeshi folk-art accents such as subtle alpana florals, nakshi kantha stitching lines, and Jamdani geometric borders).

- **Theme Polarity:** Light mode only, grounded in warm Vanilla Cream (`#FFF9F0`).
- **Audience:** Thoughtful gift-givers, craft lovers, and boutique shoppers across Bangladesh seeking meaningful, made-to-order handmade keepsakes.

## Colors

The palette balances soft, low-saturation pastels with warm, earthy Deep Cocoa typography so the page feels gentle and storybook-like while maintaining crisp editorial legibility.

- **Vanilla Cream (`#FFF9F0`):** Primary page background across all views.
- **Baby Soft Pink (`#F6DFE8`) & Blush Pink (`#F2CEDB`):** Hero sections, editorial callouts, and highlighted gift moments.
- **Leafy Mint Green (`#C6E2CE`):** Primary CTA buttons, active states, and selected backgrounds, paired with deep forest-pine text (`#1D3528`) for accessible contrast.
- **Soft Sage Green (`#A3B99C`) & Muted Forest Green (`#70886F`):** Secondary accents, botanical badges, and availability indicators.
- **Deep Cocoa (`#604C45`):** Primary ink for headings and body copy—softer and warmer than pure black.
- **Dusty Rose (`#D6A1B1`) & Warm Beige (`#EDE3D5`):** Secondary storytelling surfaces, dividers, and subtle borders.

```yaml
colors:
  baby-soft-pink: "#F6DFE8"
  blush-pink: "#F2CEDB"
  leafy-mint: "#C6E2CE"
  soft-sage: "#A3B99C"
  vanilla-cream: "#FFF9F0"
  dusty-rose: "#D6A1B1"
  warm-beige: "#EDE3D5"
  deep-cocoa: "#604C45"
  muted-forest: "#70886F"
  light:
    surface: "#FFF9F0"
    on-surface: "#604C45"
    on-surface-variant: "#6F5A52"
    surface-container-low: "#F6DFE8"
    surface-container: "#EDE3D5"
    surface-container-high: "#F2CEDB"
    primary: "#C6E2CE"
    on-primary: "#1D3528"
    secondary: "#A3B99C"
    on-secondary: "#0E200C"
    tertiary: "#D6A1B1"
    on-tertiary: "#24181E"
    outline: "#727973"
    outline-variant: "#DCC1B8"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
```

## Typography

Typography pairs the literary grace of **Cormorant Garamond** for editorial headlines with the clean, approachable warmth of **Lato** for body copy, product metadata, and navigation. **Caveat** is reserved sparingly for handwritten maker notes, collection whispers, and scrapbook-style annotations.

- Use `tabular-nums` on all prices in BDT (`৳`), quantities, and order totals.
- Keep line length between 45 and 75 characters for storytelling paragraphs.

```yaml
typography:
  display-lg:
    fontFamily: "Cormorant Garamond"
    fontSize: 56px
    fontWeight: 600
    lineHeight: 64px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Cormorant Garamond"
    fontSize: 32px
    fontWeight: 600
    lineHeight: 38px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Cormorant Garamond"
    fontSize: 40px
    fontWeight: 600
    lineHeight: 48px
    letterSpacing: -0.25px
  headline-lg-mobile:
    fontFamily: "Cormorant Garamond"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: 0px
  headline-md:
    fontFamily: "Cormorant Garamond"
    fontSize: 30px
    fontWeight: 600
    lineHeight: 36px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Cormorant Garamond"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  title-md:
    fontFamily: "Lato"
    fontSize: 16px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: 0.1px
  body-lg:
    fontFamily: "Lato"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0px
  body-md:
    fontFamily: "Lato"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Lato"
    fontSize: 14px
    fontWeight: 700
    lineHeight: 20px
    letterSpacing: 0.3px
  label-sm:
    fontFamily: "Lato"
    fontSize: 12px
    fontWeight: 700
    lineHeight: 16px
    letterSpacing: 0.4px
  handwritten-md:
    fontFamily: "Caveat"
    fontSize: 22px
    fontWeight: 500
    lineHeight: 28px
    letterSpacing: 0.2px
```

## Layout & Spacing

The storefront uses a **Fixed-Max-Width Editorial Grid** (`max-w-7xl` / `1280px` centered container) on desktop with generous side margins and a **Fluid 2-Column / 1-Column Grid** on mobile. An 8px base rhythm (`4px` half-step) governs all component padding and section spacing.

- **Desktop:** 12-column grid for editorial splits, 4-column grids for collection and featured product cards, and spacious vertical section rhythm (`64px`–`80px` between major sections).
- **Mobile:** Compact single-row header with drawer trigger, 2-column product grids, and full-width stacked editorial blocks.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 64px
  page-margin: 24px
```

## Elevation & Depth

Depth is communicated through **Tonal Layering** and **Delicate Low-Contrast Outlines** rather than heavy drop shadows. Cards rest on Vanilla Cream or Warm Beige with subtle `1px` borders in `outline-variant` (`#DCC1B8`) or soft dashed stitch-like accents evoking nakshi kantha embroidery. Hover states gently lift cards with a whisper-soft tinted shadow (`rgba(96, 76, 69, 0.08)`).

## Shapes

Soft, organic corner radii reinforce the handmade, approachable boutique feel.

- **Buttons & Pills:** Fully rounded (`full`) for primary CTAs, category chips, and status badges.
- **Product & Collection Cards:** Generous `lg` (`16px`) or `xl` (`24px`) corners for soft, storybook framing.
- **Inputs & Form Fields:** Medium `md` (`12px`) corners.

```yaml
rounded:
  sm: 6px
  DEFAULT: 12px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is gentle, unhurried, and organic—like turning the page of a keepsake scrapbook. Interactive hover transitions land smoothly within `200ms`, while image zoom and card lifts use soft deceleration curves. Nothing loops aggressively or distracts from the handmade photography.

```yaml
motion:
  state-change:
    duration: 180ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 300ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  image-hover:
    duration: 450ms
    delay: 0ms
    timingFunction: cubic-bezier(0.22, 1, 0.36, 1)
```

## Voice & Content Strategy

- **Tone of Voice:** Warm, poetic, sincere, and unhurried—like a handwritten note tucked inside a ribbon-tied parcel. Avoid corporate ecommerce jargon ("Maximize", "Seamless", "Best-in-class").
- **Capitalisation:** Sentence case for headings, buttons, and labels (e.g., *"Explore the collection"*, *"Say hello to lovely."*), preserving proper nouns (*The Bloom Garden*, *Nakshi Kantha*, *Jamdani*, *Dhaka*).
- **Terminology:** Use *"handmade treasures"*, *"made to order"*, *"customisation"*, and *"shopping bag"* (instead of "cart" in customer-facing labels where appropriate).
- **Currency & Localisation:** All prices are displayed in Bangladeshi Taka (`৳`, e.g., `৳ 1,250`) with `tabular-nums`. Mention Dhaka / outside-Dhaka delivery and local payment methods (bKash, Nagad, cards, Cash on Delivery) clearly and transparently.
- **Authentic Reviews Policy:** Never fabricate customer reviews or ratings; when displaying a review section without real customer data, present an authentic, inviting space for customer notes or clearly marked studio prompts.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
