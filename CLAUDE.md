# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A design project for Norka, modeled on the sibling project `gelly9/AFrameDesign` (2D SVG floor plan + interactive Three.js 3D model of the same space). Currently an empty Vite + React + react-three-fiber skeleton.

## Commands

```bash
npm run dev       # Vite dev server at http://localhost:5173
npm run build     # production build to dist/ (also the fastest syntax check)
npm run preview   # serve the production build locally
```

No test suite or linter. Verify changes with `npx vite build`.

## Conventions (carried over from AFrameDesign)

- Keep all geometry in one data module (meters) imported by both 2D and 3D views, so the views never drift apart.
- react-three-fiber/drei are pinned to the v8/v9 line for React 18 — do not bump to versions requiring React 19.

## Deployment

Pushing to `main` auto-deploys to GitHub Pages via `.github/workflows/deploy.yml`. Live at https://gelly9.github.io/Norka/. `vite.config.js` sets `base: '/Norka/'` — keep it in sync with the repo name.
