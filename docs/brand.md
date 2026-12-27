---
title: Brand assets
description: Haq's logo, colours, type, shapes and motion, and how the logo may be used.
order: 10
---

# Haq brand assets

The look of Haq in one place: the logo, colours, type, shapes and motion. The full documentation is at [abhisek-goswami.com/haq](https://abhisek-goswami.com/haq/). Use this page when you write about Haq, make a post about it, or build something that sits next to it.

© 2026 Abhisek Goswami. The Haq name, logo, icons, illustrations and app design are protected by copyright, all rights reserved. You may show the logo unchanged to link to or talk about Haq. Please don't change it, use it for another product, or suggest that Haq endorses you. For anything else, ask first through [abhisek-goswami.com/#contact](https://abhisek-goswami.com/#contact). See the [imprint](https://abhisek-goswami.com/legal/).

## Logo

A white shield on a pink rounded square. Inside the shield, an **H** whose crossbar turns into a tick: Haq stands for your rights, and checks them.

- File: `app/logo.svg` (also used as the app icon, `app/icon.svg`).
- PNG copies for phones and app stores, drawn from the same file: `app/icons/`. `haq-maskable-512.png` and `haq-apple-180.png` have square corners, because the phone cuts the shape itself.
- It is drawn with shapes only, so it looks the same on every phone and needs no font.
- Keep clear space around it of at least a quarter of its width.
- Smallest size: 24 px on screen.
- Don't stretch, recolour, rotate, add effects or put it on a busy photo.

The name is written **Haq** (capital H). In Hindi: हक़. In Bengali: হক.

Tagline: **Your data, your rights.**

## Colours

| Role | Light | Dark |
|---|---|---|
| Page background | `#f5f5f7` | `#1c1c1e` |
| Cards | `#ffffff` | `#2c2c2e` |
| Text | `#1d1d1f` | `#f2f2f7` |
| Soft text | `#6e6e73` | `#aeaeb2` |
| Lines | `#d2d2d7` | `#3a3a3c` |
| Haq pink (accent, buttons and badges behind white text) | `#e3165b` | `#e3165b` for fills, `#ff6b9c` for text |
| Pink for text and links | `#c7144e` | `#ff6b9c` |
| Logo gradient | `#ff4d8d` to `#d4114f` | same |
| SOS red (only for emergencies): buttons and anything behind white text | `#d70015` | `#d70015` |
| SOS red for text on dark, borders and glows | `#ff3b30` | `#ff453a` (text `#ff6961`) |

Light mode is the default. Dark mode is a soft charcoal, never pure black.

Red is kept for SOS and danger, so people learn that red means "act now". Pink is Haq's own colour. White text always sits on the deeper SOS red `#d70015`, so the emergency buttons stay easy to read (more than 5:1). White text on Haq pink `#e3165b` is 4.6:1, so pink buttons pass too.

The phone's status bar and the installed app's colour (`theme-color` in every page and `theme_color` in the app manifest) use Haq pink `#e3165b`; the splash screen behind the icon uses the light background `#f5f5f7`.

Icon tiles use gentle tints: blue `#e8f0fe` / `#0a66d8`, amber `#fff4d6` / `#b26b00`, green `#e3f6ea` / `#1a8a44`, pink `#fde7ef` / `#e3165b`.

## Type

The phone's own system font: `-apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", "Segoe UI", Roboto, "Noto Sans", "Noto Sans Devanagari", "Noto Sans Bengali", system-ui, sans-serif`. No web fonts are downloaded, which keeps Haq fast and private.

- Big titles: bold, slightly tight letter spacing (−0.02em).
- Body: 16–17 px, line height about 1.5.
- Every language uses the same sizes.

## Shapes and depth

- Corners: cards 18–22 px, buttons fully round, icon tiles 10–16 px.
- Shadows are soft and low, like light from above. A selected or pressed item gets a little more shadow and dims slightly.
- The bottom tab bar is a floating glass pill on phones.

## Motion

- Short and calm: 150–400 ms, easing out.
- The opener plays once per visit, for up to 8 seconds: the logo glows, then the tagline with "Keep your data" glowing, then each feature with the places it covers. A tap or any key opens Home at once, and the SOS, Cyber fraud and Data breach buttons at the top work from the first moment.
- The Home picture loops through four ideas: your data stays on your phone, report, did you know, schemes.
- Everything moving is switched off when the phone asks for reduced motion.

## Voice

Plain, warm and neutral. Short sentences a layman understands. Haq gives legal information, not advice, and never sends anything for you.
