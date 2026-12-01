# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A design project for Norka, modeled on the sibling project `gelly9/AFrameDesign` (2D SVG floor plan + interactive Three.js 3D model of the same space). Two views of the same house, switchable via tabs: `src/FloorPlan.jsx` (2D SVG, dimensioned) and `src/House3D.jsx` (react-three-fiber, A-frame roof). Both read **only** from `src/houseData.js` (meters; plan origin = top-left interior corner, x right, y down). Shared wall rects live there (`INNER_WALL_RECTS`, `DOOR_LINTELS`) so the views cannot drift. In 3D, `worldX = planX - W/2`, `worldZ = planY - L/2`; there are no vertical long side walls — the 60° roof is the side wall; its inner face meets the finished floor at x = ±W/2 and runs down to the bottom of the 10 cm screed (`SCREED`). Walls are clipped to it with clipping planes. `#3d` in the URL opens the 3D tab, `#walk` starts the first-person walk-through (ported from AFrameDesign: W/S walk, A/D turn, pointer-lock look, touch buttons; collision = INNER_WALL_RECTS + head clearance under the roof).

Dimension labels shown in orange mark values that conflict with the sketch — keep them until the user confirms.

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
