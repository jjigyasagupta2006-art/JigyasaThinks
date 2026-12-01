# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- **Dev server**: `npm run dev` (Vite with HMR)
- **Build**: `npm run build` (runs `tsc -b && vite build`, output in `dist/`)
- **Lint**: `npm run lint` (ESLint with TypeScript + React hooks rules)
- **Preview production build**: `npm run preview`

No test framework is configured.

## Architecture

Single-page portfolio site built with **React 19 + TypeScript + Vite + Tailwind CSS 4**.

### Page structure

`App.tsx` orchestrates all sections in vertical scroll order: SplashScreen → HeroSection → ProjectsHeading → ProjectsShowcase → ProjectCarousel → AboutSection → ContactSection. A `ContactPopup` modal overlays on demand. Fixed corner elements (social links, resume button, availability badge) persist across scroll. A `FadeInSection` wrapper triggers IntersectionObserver-based reveal animations.

### Responsive scaling

The app uses CSS `zoom` property with a 1405px reference width (calculated in `App.tsx`) instead of traditional breakpoints. Fixed-position elements (corners, marquee) are unaffected by zoom.

### Key patterns

- **Matter.js physics**: `ContactSection` creates a 2D physics world where DOM elements fall with gravity; mouse constraint allows interactive pushing. Physics triggers only when section enters viewport via IntersectionObserver.
- **Framer Motion** (`motion` package): Used for scroll-triggered animations and element reveals.
- **CurvedLoop marquee**: SVG textPath on a Bezier curve with pointer-drag momentum for the top scrolling bar.
- **Wobble cards**: Mouse-tracking parallax hover effect on project cards in `ProjectsShowcase`.
- **EncryptedText**: Character-by-character scramble reveal animation (splash screen).

### Path alias

`@` maps to `./src` (configured in both `vite.config.ts` and `tsconfig.app.json`).

### Styling

- Tailwind CSS 4 via `@tailwindcss/vite` plugin (zero-config)
- Component variants via `class-variance-authority` + `tailwind-merge` (utility in `src/lib/utils.ts`)
- shadcn components in `src/components/ui/`
- Color palette: cream background (#F4E4E2), dark text (#171717), maroon accent (#901C39)
- Custom theme colors use OKLCH color space in `index.css`

### External integrations

- **Formspree** (`@formspree/react`): Contact form submission in `ContactPopup`
- Social links: Behance, LinkedIn, Instagram
