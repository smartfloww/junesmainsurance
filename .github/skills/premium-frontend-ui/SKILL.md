---
name: premium-frontend-ui
description: Design and build high-craft, non-generic, responsive websites and web interfaces with intentional typography, color systems, layout rhythm, and smooth micro-interactions. Use when creating, redesigning, or polishing landing pages, web apps, and UI components.
---

# Premium Frontend UI Engineering

## Core Design Principles
- **Avoid Generic Templates:** Never output default boilerplate layouts, generic placeholder gradients, or repetitive 3-column icon cards unless structurally justified.
- **Typography & Hierarchy:** Pair expressive display headings with readable body fonts. Use fluid type scales (`clamp()`), tight heading tracking, and clear visual contrast between primary, secondary, and muted text.
- **Intentional Color System:** Define semantic CSS variables or Tailwind tokens (`--bg-primary`, `--surface`, `--text-primary`, `--accent`, `--border`). Limit bright accent colors to primary calls-to-action and key highlights.
- **Layout & Spacing Rhythm:** Use generous whitespace, consistent vertical section padding, asymmetric or editorial grids where appropriate, and clean container max-widths.

## Motion & Performance
- **Hardware-Accelerated Motion:** Animate only `transform` and `opacity` for smooth 60fps transitions. Avoid animating `width`, `height`, `top`, or `left`.
- **Accessibility:** Respect `prefers-reduced-motion`, maintain WCAG AA color contrast, ensure visible `:focus-visible` states, and use semantic HTML (`<header>`, `<main>`, `<section>`, `<nav>`, `<footer>`).
- **Responsive Mobile-First:** Design cleanly from `360px` mobile viewports up to `1440px+` desktop screens with zero horizontal overflow.

## Execution Workflow
1. Inspect existing project files and framework setup before writing code.
2. Establish design tokens (colors, typography, spacing) first.
3. Build modular, clean, production-ready components with realistic, domain-appropriate copy (no "Lorem ipsum").
