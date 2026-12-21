// Single source of truth for Norka's house geometry. METERS.
// Plan coords: origin = top-left INTERIOR corner, x → right, y → down.
// Read from the hand sketch (2026-11-29). Uncertain readings are marked "?".

export const OUTER_WALL = 0.20   // "20 cm külső"
export const INNER_WALL = 0.20   // all inner walls 20 cm (user, 2026-11-29; sketch said 13)

// Interior clear dimensions
// W (interior width) is derived below from the re-measured top row: 322 + 132 + 71 + 15 + 235 = 775
export const HP_T = 0.30         // horizontal partition over the BATHROOM only: 30 cm (re-measured, 2026-11-30); elsewhere 20
export const HP_LIVING_T = 0.15  // room/living wall: 1098 − 311 − 772 = 15 cm (derived from measurements, 2026-11-30)
export const BATH_WALL = 0.15    // bathroom left/right/bottom walls 15 cm (re-measured, 2026-11-30)
export const L = 10.98           // 1098 inner length (re-measured, 2026-11-30); left lower = 772 (measured) → room/living wall 15

// Upper-left room
export const ROOM1_W = 3.22 + 1.32 + 0.71   // 525 = 322 + window 132 + 71 (re-measured, 2026-11-30)
export const ROOM1_D = 3.11      // 311 (re-measured, 2026-11-30)
export const CEILING_H = 2.50    // 250 from the screed top (re-measured, 2026-11-30)
export const DOOR_H = 2.10       // "210 ajtó↑" — confirmed

// Upper vertical partition (between room 1 and the right-hand strip)
export const VP_X = ROOM1_W                       // 5.25
export const CORRIDOR_W = 2.35                    // corridor width (re-measured, 2026-11-30)
// Upper partition thickness
export const VP_T = 0.15                          // room/corridor wall 15 cm (re-measured, 2026-11-30)
export const W = ROOM1_W + VP_T + CORRIDOR_W     // 775
export const VP_DOOR_W = 0.91                     // room door 91 (user, 2026-11-29)
export const VP_STUB = 0.16                       // 16 cm wall between the door and the horizontal partition (re-measured, 2026-11-30)
// Horizontal partition under room 1
export const HP_Y = ROOM1_D                       // 3.10 → 3.23
export const VP_WALL_TOP = HP_Y - VP_STUB - VP_DOOR_W   // 311 − 16 − 91 = 204 solid from the top wall (re-measured)

// Room window: 322 from the left, 132 wide, 71 to the partition (re-measured, 2026-11-30)
export const TOP_WINDOW = { x1: 3.22, w: 1.32 }
// Corridor-end window on the 235 wall: 20 cm above the floor, 16 cm below the ceiling (user, 2026-11-30).
// Was 55 | window 53 | 127; moved 10 cm away from the roof slope (user, 2026-12-17) so its top corner on the
// slope side stays clear of the roof's inner face (roof there 237 > window top 234): 45 | 53 | 137. x1 is plan x.
export const CORRIDOR_WINDOW = { x1: ROOM1_W + VP_T + 0.45, w: 0.53, sill: 0.20, top: CEILING_H - 0.16 }

// Small enclosed room below the partition (bathroom?)
export const BOX = {
  xOuterLeft: 3.53,              // 353 from the left wall to the bathroom OUTER face (user, 2026-11-29)
  innerW: 1.63,                  // 163
  innerD: 2.59,                  // 259 inside (user, 2026-11-29); sketch outer 277 → would mean an 18 cm bottom wall (?)
}
export const BOX_X1 = BOX.xOuterLeft + BATH_WALL           // inner left face (3.68)
export const BOX_X2 = BOX_X1 + BOX.innerW                  // inner right face (5.31) — outer 5.46 sticks 5 cm past the upper partition (5.41) (?)
export const BOX_Y1 = HP_Y + HP_T                          // inner top face
export const BOX_Y2 = BOX_Y1 + BOX.innerD                  // inner bottom face

// Bathroom door on the box RIGHT wall: 8 cm below the inner top corner, 92 wide,
// 159 to the inner bottom corner (8 + 92 + 159 = 259, re-measured 2026-11-30). Swings into the bathroom.
export const BOX_DOOR = { fromTop: 0.08, w: 0.92 }
export const BOX_DOOR_Y1 = BOX_Y1 + BOX_DOOR.fromTop
export const BOX_DOOR_Y2 = BOX_DOOR_Y1 + BOX_DOOR.w

// Free-standing wall in the living area, 198 long (sketch looked like 138), 20 cm thick (user, 2026-11-29).
// Its RIGHT end is 98 cm left of the bathroom's outer right face, and its
// top face is 98 cm below the bathroom's outer bottom face.
export const LIVING_WALL = { len: 1.98, gapX: 0.98, gapY: 0.98 }
export const LW_X2 = BOX_X2 + BATH_WALL - LIVING_WALL.gapX
export const LW_X1 = LW_X2 - LIVING_WALL.len
export const LW_Y1 = BOX_Y2 + BATH_WALL + LIVING_WALL.gapY
export const LW_Y2 = LW_Y1 + INNER_WALL

// ── Shared wall geometry (used by BOTH the 2D plan and the 3D model) ──
// Plan rects { x1, x2, y1, y2 } in plan coords; full ceiling height in 3D.
export const INNER_WALL_RECTS = [
  { id: 'vpTop',   x1: VP_X, x2: VP_X + VP_T, y1: 0, y2: VP_WALL_TOP },                 // room/corridor wall above the door
  { id: 'vpStub',  x1: VP_X, x2: VP_X + VP_T, y1: VP_WALL_TOP + VP_DOOR_W, y2: HP_Y + HP_T }, // 12 cm stub below the door
  { id: 'hpLiving', x1: 0, x2: BOX.xOuterLeft, y1: HP_Y, y2: HP_Y + HP_LIVING_T },      // room/living wall (15)
  { id: 'hpBath',  x1: BOX.xOuterLeft, x2: BOX_X2 + BATH_WALL, y1: HP_Y, y2: HP_Y + HP_T }, // over the bathroom (30)
  { id: 'bathL',   x1: BOX.xOuterLeft, x2: BOX_X1, y1: HP_Y, y2: BOX_Y2 + BATH_WALL },
  { id: 'bathR1',  x1: BOX_X2, x2: BOX_X2 + BATH_WALL, y1: HP_Y, y2: BOX_DOOR_Y1 },
  { id: 'bathR2',  x1: BOX_X2, x2: BOX_X2 + BATH_WALL, y1: BOX_DOOR_Y2, y2: BOX_Y2 + BATH_WALL },
  { id: 'bathB',   x1: BOX.xOuterLeft, x2: BOX_X2 + BATH_WALL, y1: BOX_Y2, y2: BOX_Y2 + BATH_WALL },
  { id: 'living',  x1: LW_X1, x2: LW_X2, y1: LW_Y1, y2: LW_Y2 },
]

// Above-door wall pieces (DOOR_H → CEILING_H)
// ── Furniture ──
// Bedroom: low oak platform bed, 200 × 200, on the sloped (roof) side opposite the
// 311 wall, centered on the room's 311 depth, a floating nightstand each side (user, 2026-12-01).
// The headboard (90 high) stands where the roof's inner face is ~95 cm high.
export const BED_HEAD_H = 0.90
export const BED_X1 = Math.ceil(((BED_HEAD_H + 0.05) / Math.tan(Math.PI / 3)) * 100) / 100   // 0.55
export const BED = { x1: BED_X1, x2: BED_X1 + 2.0, y1: ROOM1_D / 2 - 1.0, y2: ROOM1_D / 2 + 1.0 }
const NS_W = 0.48, NS_D = 0.40
export const NIGHTSTANDS = [
  { x1: BED_X1, x2: BED_X1 + NS_D, y1: BED.y1 / 2 - NS_W / 2, y2: BED.y1 / 2 + NS_W / 2 },
  { x1: BED_X1, x2: BED_X1 + NS_D, y1: (BED.y2 + ROOM1_D) / 2 - NS_W / 2, y2: (BED.y2 + ROOM1_D) / 2 + NS_W / 2 },
]

// Bedroom, along the solid 204 part of the bedroom/corridor wall (user, 2026-12-01):
// one built-in "mudroom" unit like the reference photo — olive green, lower cubbies with
// baskets, walnut bench, 3 open bays with hooks, shaker cabinets on top. 195 wide, 45 deep
// (clears the window, which ends 71 cm from the wall, and the 91 cm door swing), 200 high.
export const MUDROOM = { x1: VP_X - 0.45, x2: VP_X, y1: 0, y2: 1.95, h: 2.00, bays: 3 }

// Staircase (user, 2026-12-03, sketch): wooden, 16 steps, 90 wide, in the 98 gap between the
// bathroom's bottom wall and the free-standing wall. Starts on the corridor side, climbs west along
// the bathroom wall, turns 90° on 3 winders around the bathroom's outer bottom-left corner, and
// finishes with 3 steps north over the end of the (shortened) kitchen leg A. Top step at 272 (user).
export const STAIR = { n: 16, top: 2.72, w: 0.90, going: 0.25, nLow: 10, nWind: 3,
  px: BOX.xOuterLeft, py: BOX_Y2 + BATH_WALL }           // pivot = bathroom outer bottom-left corner
STAIR.rise = STAIR.top / STAIR.n                         // 17 cm
STAIR.nUp = STAIR.n - STAIR.nLow - STAIR.nWind
STAIR.startX = STAIR.px + STAIR.nLow * STAIR.going      // first step (corridor side)
STAIR.endY = STAIR.py - STAIR.nUp * STAIR.going         // top edge of the last step
// Treads in climbing order: { pts: plan polygon, top: height of the tread's top }
export const STAIR_TREADS = (() => {
  const { w, going: g, nLow, nWind, nUp, px: X, py: Y, rise } = STAIR
  const polys = []
  for (let i = 0; i < nLow; i++) {
    const x2 = X + (nLow - i) * g
    polys.push([[x2 - g, Y], [x2, Y], [x2, Y + w], [x2 - g, Y + w]])
  }
  const ray = a => { const s = Math.sin(a), c = Math.cos(a), t = w / Math.max(s, c); return [X - s * t, Y + c * t] }
  for (let k = 0; k < nWind; k++) {
    const a0 = (k / nWind) * Math.PI / 2, a1 = ((k + 1) / nWind) * Math.PI / 2
    const pts = [[X, Y], ray(a0)]
    if (a0 < Math.PI / 4 && a1 > Math.PI / 4) pts.push([X - w, Y + w])
    pts.push(ray(a1))
    polys.push(pts)
  }
  for (let j = 0; j < nUp; j++) {
    const y2 = Y - j * g
    polys.push([[X - w, y2 - g], [X, y2 - g], [X, y2], [X - w, y2]])
  }
  return polys.map((pts, i) => ({ pts, top: (i + 1) * rise }))
})()
export const STAIR_RECTS = [
  { x1: STAIR.px, x2: STAIR.startX, y1: STAIR.py, y2: STAIR.py + STAIR.w },
  { x1: STAIR.px - STAIR.w, x2: STAIR.px, y1: STAIR.endY, y2: STAIR.py + STAIR.w },
]
const inPoly = (x, y, pts) => {
  let c = false
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j]
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c
  }
  return c
}
export const stairTopAt = (x, y) => STAIR_TREADS.reduce((h, t) => (inPoly(x, y, t.pts) ? Math.max(h, t.top) : h), 0)
// Stair rail + bar screen REMOVED (user, 2026-12-17): STAIR_RAIL / STAIR_SCREEN_RECT are no longer drawn.
// Handrail on the open side (4 cm in from the edge): plan points in climbing order; ends at the corner newel
const SE = 0.04
// No rail on the steps in line with the corridor (past the bathroom's outer right face); from there on
// the open side is a screen of oak bars from the floor to the ceiling (250), handrail on them (user, 2026-12-03).
export const STAIR_RAIL = [
  [BOX_X2 + BATH_WALL, STAIR.py + STAIR.w - SE],
  [STAIR.px, STAIR.py + STAIR.w - SE],
  [STAIR.px - STAIR.w + SE, STAIR.py + STAIR.w - SE],
  // west side (winders + top flight): the loft's gallery rail guards it, so no stair rail there (user, 2026-12-03)
]
// The bar screen as an obstacle for the walk-through (ground level)
export const STAIR_SCREEN_RECT = { x1: STAIR.px - STAIR.w, x2: BOX_X2 + BATH_WALL, y1: STAIR.py + STAIR.w - SE - 0.02, y2: STAIR.py + STAIR.w - SE + 0.02 }
// Slat screen (user, 2026-12-17, reference photo): vertical oak slats 4 × 6 cm on a 10 cm pitch, floor to the
// ceiling, just outside the open edge along the lower flight (from the corridor line, as before) to the corner.
// Not on the kitchen (west) side (removed, user 2026-12-17). All stop at 250 (running them up to the
// roof over the open stairwell was tried and reverted, user 2026-12-17).
// They start at the bottom edge of the open-side stringer / level board: nothing below the stair (user, 2026-12-17).
export const SLAT = { w: 0.04, d: 0.06, pitch: 0.10 }
const SLAT_Y = STAIR.py + STAIR.w + SLAT.d / 2, SLAT_X = STAIR.px - STAIR.w - SLAT.d / 2
export const STAIR_SLATS = (() => {
  const out = [], xA = BOX_X2 + BATH_WALL, nA = Math.round((xA - SLAT_X) / SLAT.pitch)
  for (let i = 0; i < nA; i++) out.push({ x: xA - (xA - SLAT_X) * i / nA, y: SLAT_Y, along: 'x' })   // last (corner) one dropped (user, 2026-12-17)
  // kitchen (west) side of the winders + upper flight, back again (user, 2026-12-17): from the corner (its own
  // slat stays dropped) to the top step, above the open stringer up to 250 (roof run reverted)
  const nB = Math.round((SLAT_Y - STAIR.endY) / SLAT.pitch)
  for (let i = 1; i <= nB; i++) out.push({ x: SLAT_X, y: SLAT_Y - (SLAT_Y - STAIR.endY) * i / nB, along: 'y' })
  return out
})()
export const STAIR_SLAT_RECTS = [
  { x1: LW_X2, x2: BOX_X2 + BATH_WALL, y1: SLAT_Y - SLAT.d / 2, y2: SLAT_Y + SLAT.d / 2 },   // the floor-length part
]
// (Wall handrail REMOVED, user 2026-12-17: no longer drawn.) Wall handrail: Ø4 black, 6 cm off the bathroom walls, 90 above the treads; [x, y, h] plan points
const HR = 0.06
export const STAIR_HANDRAIL = [
  [STAIR.startX - 0.05, STAIR.py + HR, STAIR.rise + 0.9],
  [STAIR.px - HR, STAIR.py + HR, (STAIR.nLow + 1.5) * STAIR.rise + 0.9],
  [STAIR.px - HR, STAIR.endY + 0.05, STAIR.n * STAIR.rise + 0.9],
]

// Support post under the stair (user, 2026-12-17): 12×12 oak, on the open (kitchen-side) edge, at the
// corner where the upper flight starts (y = STAIR.py), flush with the edge; floor to the tread above it.
const POST_S = 0.12
export const STAIR_POST = { x: STAIR.px - STAIR.w + POST_S / 2, y: STAIR.py + POST_S / 2, s: POST_S }
export const STAIR_POST_RECT = { x1: STAIR_POST.x - STAIR_POST.s / 2, x2: STAIR_POST.x + STAIR_POST.s / 2,
  y1: STAIR_POST.y - STAIR_POST.s / 2, y2: STAIR_POST.y + STAIR_POST.s / 2 }

// Loft floor (user, 2026-12-03): boarded from the staircase back to the back wall (y 0), over the
// bedroom, corridor, bathroom and kitchen. Top = the stair's top step (272); it rests on the 250 walls.
// Stairwell left open over the stair's last 3 steps. Edge in line with the corridor end (bathroom's
// bottom face); on the kitchen side, behind the stair, it comes out flush with the 198 wall's living-room
// face (user, 2026-12-03), which carries that edge.
export const LOFT = { y1: 0, y2: STAIR.py, westY2: LW_Y2, top: STAIR.top, bottom: CEILING_H,
  hole: { x1: STAIR.px - STAIR.w, x2: STAIR.px, y1: STAIR.endY, y2: STAIR.py } }
// Beam along the top of the 198 wall (user, 2026-12-03), carrying the loft edge behind the stair:
// wall-wide, loft-slab deep, roof slope to roof slope: past the wall's end it spans on, free, beside
// the stair to the living-room (sofa) side (user, 2026-12-03).
export const LOFT_BEAM = { x1: 0, x2: W, y1: LW_Y1, y2: LW_Y2, h0: CEILING_H, h1: STAIR.top }
// Two more identical beams between it and the glass entrance gable (y = L), equal clear gaps (user, 2026-12-03)
const BEAM_GAP = (L - LW_Y2 - 2 * INNER_WALL) / 3
export const LOFT_BEAMS = [0, 1, 2].map(i => {
  const y1 = LW_Y1 + i * (INNER_WALL + BEAM_GAP)
  return { ...LOFT_BEAM, y1, y2: y1 + INNER_WALL }
})
// Over the stair's lower flight the floor reaches back over the first 5 steps (user, 2026-12-03:
// 3, then 2 more). Headroom above step 5 (85) is only 250 − 85 = 165.
LOFT.overSteps = 5
LOFT.seX = STAIR.startX - LOFT.overSteps * STAIR.going
export const LOFT_RECTS = [
  { id: 'loftMain', x1: 0, x2: W, y1: LOFT.y1, y2: LOFT.hole.y1 },
  { id: 'loftW', x1: 0, x2: LOFT.hole.x1, y1: LOFT.hole.y1, y2: LOFT.westY2 },   // behind the stair, to the 198 wall
  { id: 'loftE', x1: LOFT.hole.x2, x2: W, y1: LOFT.hole.y1, y2: LOFT.y2 },
  // corridor side: out to the beam as well, over the first 5 steps (user, 2026-12-03); the rest of the
  // lower flight stays open for headroom
  { id: 'loftSE', x1: LOFT.seX, x2: W, y1: LOFT.y2, y2: LOFT.westY2 },
]

// Kitchen (user, 2026-12-01, reference photo): L-shape in the living area. Leg A along the
// bathroom's left outer wall (the 259 side), leg B along the 353 wall (room/living wall)
// toward the sloped roof, ending where the roof is still above the 90 cm worktop.
// Leg A shortened to end at the staircase's top steps; tall unit dropped (2026-12-03).
export const KITCHEN = {
  cornerX: BOX.xOuterLeft,                 // back of leg A (bathroom outer left face)
  cornerY: HP_Y + HP_LIVING_T,             // back of leg B (room/living wall, living side)
  endY: STAIR.endY,                        // leg A runs to the staircase's top step
  endX: 0.55,                              // leg B stops at the slope (roof ≥ 95 cm here)
  depth: 0.60, upperD: 0.35, top: 0.90, upper0: 1.45, upper1: 2.20, tallW: 0, tallH: 2.20,
}

const K = KITCHEN
export const KITCHEN_RECTS = [
  { id: 'legA', x1: K.cornerX - K.depth, x2: K.cornerX, y1: K.cornerY, y2: K.endY },
  { id: 'legB', x1: K.endX, x2: K.cornerX - K.depth, y1: K.cornerY, y2: K.cornerY + K.depth },
]

// Corridor: floating L-shaped corner shelves (reference photo) in the corner of the 204 wall
// (corridor side) and the corridor-end wall. The arm along the end wall stays clear of the
// corridor window: since the window moved (45 from the corner) the arm is shortened to end 5 cm
// before it (user, 2026-12-17) → 40.
export const CORNER_SHELF = {
  x0: VP_X + VP_T, y0: 0, armX: CORRIDOR_WINDOW.x1 - (VP_X + VP_T) - 0.05, armY: 0.60, depth: 0.25, t: 0.05,
  levels: [0.35, 0.72, 1.09, 1.46, 1.83, 2.2],
}
export const CORNER_SHELF_RECT = {
  x1: CORNER_SHELF.x0, x2: CORNER_SHELF.x0 + CORNER_SHELF.armX,
  y1: CORNER_SHELF.y0, y2: CORNER_SHELF.y0 + CORNER_SHELF.armY,
}

// Living room (reference photo, user 2026-12-02): cognac leather sofa with its back to the
// slope on the 1098 side, as close as it goes: its 80 cm back top touches the roof (47 cm from the foot), grey rug,
// round wooden coffee table, two armchairs facing the sofa, side table + lamp, floor lamp.
// Whole set moved 60 cm toward the glass gable (user, 2026-12-03) so the stair foot (corridor side,
// y 6.15–7.05) has a clear ~1 m landing in front of it instead of the side table and sofa end.
const LIV_DY = 0.60
export const LIVING = {
  sofa:   { x1: W - 1.39, x2: W - 0.47, y1: 7.80 + LIV_DY, y2: 9.90 + LIV_DY },
  rug:    { x1: W - 3.85, x2: W - 1.20, y1: 7.40 + LIV_DY, y2: 10.30 + LIV_DY },
  table:  { x: W - 2.35, y: 8.85 + LIV_DY, r: 0.30 },
  chairs: [{ x: W - 3.30, y: 8.05 + LIV_DY, rot: 0.35 }, { x: W - 3.30, y: 9.65 + LIV_DY, rot: -0.35 }],
  side:   { x: W - 0.92, y: 7.52 + LIV_DY, r: 0.22 },
  lamp:   { x: W - 0.97, y: 10.72 },                          // between the sofa end and the glass
}
// Pellet stove (user, 2026-12-17): BlauTech MS-SP-8, 8 kW hot air, olive green ("verde oliv"),
// black top cover. 515 W × 524 D × 1065 H, Ø80 flue at the back (height not published: assumed 30);
// it turns down into the concrete base and is led out under the floor (user, 2026-12-17).
// In front of the 198 wall on the living-room side, centered, 25 cm off the wall (maker's rear clearance).
export const STOVE = { w: 0.515, d: 0.524, h: 1.065, gap: 0.25, flueH: 0.30, flueD: 0.08 }
STOVE.x1 = (LW_X1 + LW_X2) / 2 - STOVE.w / 2
STOVE.x2 = STOVE.x1 + STOVE.w
STOVE.y1 = LW_Y2 + STOVE.gap
STOVE.y2 = STOVE.y1 + STOVE.d
export const STOVE_RECT = { x1: STOVE.x1, x2: STOVE.x2, y1: LW_Y2, y2: STOVE.y2 }   // incl. the flue behind it

export const LIVING_RECTS = [
  LIVING.sofa,
  ...LIVING.chairs.map(c => ({ x1: c.x - 0.38, x2: c.x + 0.38, y1: c.y - 0.38, y2: c.y + 0.38 })),
  { x1: LIVING.table.x - 0.3, x2: LIVING.table.x + 0.3, y1: LIVING.table.y - 0.3, y2: LIVING.table.y + 0.3 },
]

// Bathroom fit-out (reference photo, user 2026-12-02): walk-in shower on the bottom wall,
// wall-hung WC on the left wall opposite the door, vanity + vessel basin + oval mirror beside it.
const DOOR_MID = (BOX_DOOR_Y1 + BOX_DOOR_Y2) / 2
export const BATH = {
  wc:     { x1: BOX_X1, x2: BOX_X1 + 0.54, y1: DOOR_MID - 0.18, y2: DOOR_MID + 0.18 },
  vanity: { x1: BOX_X1, x2: BOX_X1 + 0.46, y1: DOOR_MID + 0.38, y2: DOOR_MID + 0.98 },
  showerY: BOX_Y2 - 1.00,            // shower zone: showerY .. BOX_Y2, full width
  glassX2: BOX_X1 + 0.95,            // fixed glass panel from the left wall, open entry on the right
}
export const BATH_RECTS = [
  BATH.wc, BATH.vanity,
  { x1: BOX_X1, x2: BATH.glassX2, y1: BATH.showerY - 0.02, y2: BATH.showerY + 0.02 },
]

// Corridor coat rack like the reference photo (user, 2026-12-03): oak slats on a black panel with a
// black strip beside them, oak shelf with a black hanging rail, black hooks. On the bathroom's right
// wall (corridor face), centered between the bathroom door and the stair (the wall's bottom end).
export const COAT_RACK = {
  x0: BOX_X2 + BATH_WALL, yc: (BOX_DOOR_Y2 + BOX_Y2 + BATH_WALL) / 2,
  w: 0.80, strip: 0.22, h0: 0.10, h1: 2.00, shelfH: 1.72, shelfD: 0.25,
}
export const COAT_RACK_RECT = { x1: COAT_RACK.x0, x2: COAT_RACK.x0 + 0.15, y1: COAT_RACK.yc - COAT_RACK.w / 2, y2: COAT_RACK.yc + COAT_RACK.w / 2 }

export const DOOR_LINTELS = [
  { id: 'roomDoor', x1: VP_X, x2: VP_X + VP_T, y1: VP_WALL_TOP, y2: VP_WALL_TOP + VP_DOOR_W },
  { id: 'bathDoor', x1: BOX_X2, x2: BOX_X2 + BATH_WALL, y1: BOX_DOOR_Y1, y2: BOX_DOOR_Y2 },
]

// Interior doors (user, 2026-12-17): BestImp G01 style (MDF, 5 narrow horizontal frosted-glass strips,
// lever handle + key, 3 hinges), dark brown, sized to the existing openings (the catalogue leaf is
// 68 × 203 for a 70 × 205 hole). Frame lining 3 cm inside the opening, 6 cm casings on both faces.
// Shown open 90° into the room, as on the plan: hinge side `hinge` ('y1' | 'y2'), swing toward −x.
export const DOOR_FRAME = 0.03, DOOR_CASING = 0.06, DOOR_LEAF_T = 0.04
export const INTERIOR_DOORS = [
  { id: 'roomDoor', x1: VP_X, x2: VP_X + VP_T, y1: VP_WALL_TOP, y2: VP_WALL_TOP + VP_DOOR_W, hinge: 'y2' },
  { id: 'bathDoor', x1: BOX_X2, x2: BOX_X2 + BATH_WALL, y1: BOX_DOOR_Y1, y2: BOX_DOOR_Y2, hinge: 'y1' },
].map(d => {
  const leafW = d.y2 - d.y1 - 2 * DOOR_FRAME
  const hy = d.hinge === 'y1' ? d.y1 + DOOR_FRAME + DOOR_LEAF_T / 2 : d.y2 - DOOR_FRAME - DOOR_LEAF_T / 2
  return { ...d, leafW, leafH: DOOR_H - DOOR_FRAME, hy,
    leafRect: { x1: d.x1 - leafW, x2: d.x1, y1: hy - DOOR_LEAF_T / 2, y2: hy + DOOR_LEAF_T / 2 } }
})

// ── Far gable (the 775 wall at the bottom of the plan): windows between 12 cm beams ──
// 131.5 | beam 12 | 141 | beam 12 | 182 | beam 12 | 141 | beam 12 | 131.5  = 775 (user, 2026-11-30)
// The last wall piece is derived so the row always closes on W.
export const GABLE_BEAM = 0.12
export const GABLE_WIN_H = 2.50   // windows 250 high incl. frame, from the screed top (user, 2026-11-30)
const gableSpec = [
  ['window', 1.315], ['beam', GABLE_BEAM], ['window', 1.41], ['beam', GABLE_BEAM], ['window', 1.82],
  ['beam', GABLE_BEAM], ['window', 1.41], ['beam', GABLE_BEAM],
]
export const GABLE_SEGMENTS = (() => {
  let x = 0
  const out = gableSpec.map(([type, w]) => { const seg = { type, x1: x, x2: x + w }; x += w; return seg })
  out.push({ type: 'window', x1: x, x2: W })   // end pieces glazed too, cut by the roof slope (user, 2026-11-30)
  return out
})()

// Bedroom window: same height as the corridor window — 20 above the floor, 16 below the ceiling (user, 2026-11-30)
export const WINDOW_SILL = CORRIDOR_WINDOW.sill
export const WINDOW_TOP = CORRIDOR_WINDOW.top

// ── Roof: A-frame, 60° pitch ──────────────────────────────────────
// The roof IS the long side wall (no vertical side walls). Its inner face meets
// the finished floor at the plan's interior width W, and runs on down to the
// bottom of the 10 cm screed (user, 2026-11-30). CEILING_H is measured from the
// top of the screed (finished floor = y 0).
export const SCREED = 0.10
export const ROOF_PITCH_DEG = 60
export const ROOF_THICK = OUTER_WALL                 // slab thickness (assumed = wall 20 cm)
const TAN = Math.tan((ROOF_PITCH_DEG * Math.PI) / 180)
// Inner face: height above floor at plan x
export const roofHeightAt = x => (W / 2 - Math.abs(x - W / 2)) * TAN
export const ROOF_RIDGE_H = (W / 2) * TAN            // inner ridge above the floor
// Outer foot-to-foot width at the screed bottom
export const ROOF_BASE = W + 2 * (SCREED / TAN + ROOF_THICK / Math.sin((ROOF_PITCH_DEG * Math.PI) / 180))
// Eaves: the roof runs on 75 cm past both gables (front and back), closed at the very end by a
// rafter (8 cm thick) on each slope (user, 2026-12-21): 25 cm asked; drawn flush with the roof's 20 cm
// section so its inner corners don't show below the soffit (d kept for reference).
// Foundation height above the ground at the house's corners (user, 2026-12-21). Back = the corridor-window
// wall (plan y 0), front = the glass gable (y L); room side = plan x 0, corridor side = x W.
// (Front seen from outside: left = room side 100, right = corridor side 60.)
export const FOUNDATION_H = { backRoom: 0.60, backCorr: 0.40, frontRoom: 1.00, frontCorr: 0.60 }
export const ROOF_OVERHANG = 0.75
export const END_RAFTER = { d: 0.25, t: 0.08 }
export const ROOF_LEN = L + 2 * OUTER_WALL + 2 * ROOF_OVERHANG

// Side purlins (user, 2026-12-21): two 20 × 25 cm beams running the whole roof length (eaves included), one
// each side, in line with the loft (bottom 250, top 275). Set into the roof: the beam's inner top corner sits on
// the roof's inner face, so only a wedge of its inner (lower) corner shows in the rooms and under the eaves.
export const PURLIN = { w: 0.20, h: 0.25, h0: CEILING_H }
PURLIN.h1 = PURLIN.h0 + PURLIN.h
PURLIN.xIn = PURLIN.h1 / TAN                       // plan x of its inner face (room side x 0; mirrored at W − xIn)

// ── Glass gable, upper part (user, 2026-12-09; offer "319 Andras", windows 9–12) ──
// On top of the lower window row: a beam like the living-room ones (LOFT_BEAM profile, 250 → 272),
// roof slope to roof slope. The 12 cm vertical beams run on up to the roof (only the inner two reach
// above the transom). Outer bays: triangles 9 (124 × 222.5, left) and 10 (122 × 222.5, right).
// Apex: 12 cm ridge post with triangles 11 + 12 (73 × 128) either side, standing on a 12 cm transom;
// with that post the offer's 738.7 bottom width falls out exactly. Middle bay below it: glazed (no size yet).
export const GABLE_TRANSOM = { h0: GABLE_WIN_H, h1: GABLE_WIN_H + (LOFT_BEAM.h1 - LOFT_BEAM.h0) }
export const GABLE_APEX_WIN_H = 1.28
const APEX_POST_HALF = GABLE_BEAM / 2
export const GABLE_APEX = {
  postX1: W / 2 - APEX_POST_HALF, postX2: W / 2 + APEX_POST_HALF,
  transomH1: ROOF_RIDGE_H - APEX_POST_HALF * TAN - GABLE_APEX_WIN_H,   // ≈ 533: bottom of windows 11/12
}
GABLE_APEX.transomH0 = GABLE_APEX.transomH1 - GABLE_BEAM
GABLE_APEX.winW = (ROOF_RIDGE_H - GABLE_APEX.transomH1) / TAN - APEX_POST_HALF   // ≈ 0.739 (offer: 738.7)
// Upper windows from the offer (frame sizes, m), drawn as the bays they fill
export const GABLE_UPPER_WINDOWS = [
  { id: 9, w: 1.24, h: 2.225 }, { id: 10, w: 1.22, h: 2.225 },
  { id: 11, w: 0.73, h: 1.28 }, { id: 12, w: 0.73, h: 1.28 },
]

// Entrance door = the middle bay of the lower row (offer window 4: 1800 × 2570, anthracite).
// A proper double entrance door (user, 2026-12-21): two glazed leaves meeting in the middle, no fixed
// mullion, swinging in. Active leaf = the LEFT one seen from outside (room side, plan x < mid): lever
// handle + cylinder lock on it; the right leaf is the passive one (bolted, no handle outside).
const ENTRY_BAY = GABLE_SEGMENTS[4]
export const ENTRANCE_DOOR = { x1: ENTRY_BAY.x1, x2: ENTRY_BAY.x2, mid: (ENTRY_BAY.x1 + ENTRY_BAY.x2) / 2, h: GABLE_WIN_H,
  stile: 0.12, topRail: 0.12, bottomRail: 0.20, leafD: 0.07 }

// ── Electrics (user, 2026-12-21: "fit it all out as you see fit, we'll adjust") ──
// Plan coords (m). Heights from the finished floor. Walls: `face` is the side the plate faces
// ('+x' | '-x' | '+y' | '-y'), x/y = the wall surface it sits on. Switches 105, sockets 30
// (kitchen / bathroom 110), bedside switches 75.
const SG = GABLE_SEGMENTS
const beamMid = i => (SG[i].x1 + SG[i].x2) / 2
const stepX = i => STAIR.startX - (i + 0.5) * STAIR.going             // lower-flight tread centre
export const LIGHTS = [
  // living room: cluster of three opal globes on long cords from the roof, over the coffee table
  { id: 'livCluster', type: 'cluster', x: LIVING.table.x, y: LIVING.table.y, room: 'nappali' },
  // indirect warm LED on top of both side purlins, washing the white roof (living-room length)
  { id: 'purlinLedW', type: 'purlinLed', side: -1, y1: LW_Y2, y2: L, room: 'nappali' },
  { id: 'purlinLedE', type: 'purlinLed', side: 1, y1: LW_Y2, y2: L, room: 'nappali' },
  // kitchen: recessed spots over both worktop legs
  ...[3.85, 4.85].map((y, i) => ({ id: `kA${i}`, type: 'down', x: KITCHEN.cornerX - KITCHEN.depth / 2, y, room: 'konyha' })),
  ...[1.55, 2.45].map((x, i) => ({ id: `kB${i}`, type: 'down', x, y: KITCHEN.cornerY + KITCHEN.depth / 2, room: 'konyha' })),
  // corridor: three spots down the middle
  ...[1.2, 2.9, 4.6].map((y, i) => ({ id: `co${i}`, type: 'down', x: VP_X + VP_T + CORRIDOR_W / 2, y, room: 'folyosó' })),
  // bathroom: two IP44 spots (the oval mirror is already backlit)
  ...[BOX_Y1 + 0.75, BOX_Y2 - 0.55].map((y, i) => ({ id: `ba${i}`, type: 'down', x: (BOX_X1 + BOX_X2) / 2, y, room: 'fürdő' })),
  // bedroom: linen drum flush to the ceiling, over the room's flat part
  { id: 'bedDrum', type: 'drum', x: 3.2, y: ROOM1_D / 2, room: 'hálószoba' },
  // stair: low step lights in the bathroom walls beside the treads
  ...[3, 6, 9].map(i => ({ id: `st${i}`, type: 'step', x: stepX(i), y: STAIR.py, face: '+y', h: (i + 1) * STAIR.rise + 0.25, room: 'lépcső' })),
  { id: 'st14', type: 'step', x: STAIR.px, y: STAIR.py - 1.5 * STAIR.going, face: '-x', h: 15 * STAIR.rise + 0.25, room: 'lépcső' },
  // loft: two bare-bulb pendants from the ridge
  ...[1.6, 3.9].map((y, i) => ({ id: `lo${i}`, type: 'bulb', x: W / 2, y, h: STAIR.top + 2.1, room: 'galéria' })),
  // outside: up/down wall lights either side of the entrance, two spots in the front eave
  ...[3, 5].map(i => ({ id: `ex${i}`, type: 'sconce', x: beamMid(i), y: L + OUTER_WALL + 0.02, h: 2.05, room: 'kint' })),
  ...[1.3, W - 1.3].map((x, i) => ({ id: `ef${i}`, type: 'soffit', x, y: L + OUTER_WALL + ROOF_OVERHANG / 2, room: 'kint' })),
]
const NSx = BED_X1 + 0.55
export const SWITCHES = [
  { id: 'entry', x: beamMid(5), y: L, face: '-y', h: 1.05, gangs: 3, label: 'nappali függeszték · szelemen LED · kültéri' },
  { id: 'corrA', x: VP_X + VP_T, y: VP_WALL_TOP - 0.2, face: '+x', h: 1.05, gangs: 2, label: 'folyosó · galéria' },
  { id: 'corrB', x: BOX_X2 + BATH_WALL, y: BOX_Y2 + BATH_WALL - 0.25, face: '+x', h: 1.05, gangs: 2, label: 'folyosó (váltó) · lépcső' },
  { id: 'bath', x: BOX_X2 + BATH_WALL, y: BOX_DOOR_Y2 + 0.17, face: '+x', h: 1.05, gangs: 2, label: 'fürdő spot · szellőző' },
  { id: 'bed', x: VP_X, y: VP_WALL_TOP + VP_DOOR_W + VP_STUB / 2, face: '-x', h: 1.05, gangs: 1, label: 'hálószoba' },
  { id: 'bedL', x: NSx, y: 0, face: '+y', h: 0.75, gangs: 1, label: 'hálószoba (váltó)' },
  { id: 'bedR', x: NSx, y: HP_Y, face: '-y', h: 0.75, gangs: 1, label: 'hálószoba (váltó)' },
  { id: 'kit', x: KITCHEN.cornerX, y: KITCHEN.endY - 0.25, face: '-x', h: 1.15, gangs: 2, label: 'konyha spot · pult LED' },
]
export const SOCKETS = [
  // bedroom: both bedsides, desk corner by the window
  { x: NSx + 0.12, y: 0, face: '+y', h: 0.30, n: 2 }, { x: NSx + 0.12, y: HP_Y, face: '-y', h: 0.30, n: 2 },
  { x: 2.6, y: 0, face: '+y', h: 0.30, n: 2 },
  // corridor: by the corner shelves, under the coat rack
  { x: VP_X + VP_T, y: 1.2, face: '+x', h: 0.30, n: 1 },
  { x: BOX_X2 + BATH_WALL, y: BOX_Y2 + BATH_WALL - 0.25, face: '+x', h: 0.30, n: 1 },
  // bathroom: IP44 beside the vanity
  { x: BOX_X1, y: DOOR_MID + 1.08, face: '+x', h: 1.10, n: 1, ip: true },
  // kitchen: over the worktops
  { x: KITCHEN.cornerX, y: 3.75, face: '-x', h: 1.10, n: 2 }, { x: KITCHEN.cornerX, y: 4.65, face: '-x', h: 1.10, n: 2 },
  { x: 2.2, y: KITCHEN.cornerY, face: '+y', h: 1.10, n: 2 },
  // living: 198 wall (stove + media), entrance beam inside
  { x: LW_X1 + 0.35, y: LW_Y2, face: '+y', h: 0.30, n: 2 }, { x: LW_X2 - 0.35, y: LW_Y2, face: '+y', h: 0.30, n: 2 },
  { x: beamMid(3), y: L, face: '-y', h: 0.30, n: 1 },
  // living: floor boxes (no walls on the slope side): by the side table, by the floor lamp, between the armchairs
  { x: LIVING.side.x - 0.35, y: LIVING.side.y, floor: true, n: 2 },
  { x: LIVING.lamp.x - 0.35, y: LIVING.lamp.y - 0.1, floor: true, n: 2 },
  { x: LIVING.chairs[0].x - 0.5, y: LIVING.table.y, floor: true, n: 2 },
  // loft: back wall
  { x: 2.6, y: 0, face: '+y', h: STAIR.top + 0.30, n: 2 }, { x: W - 2.6, y: 0, face: '+y', h: STAIR.top + 0.30, n: 2 },
  // outside: weatherproof by the entrance
  { x: beamMid(3), y: L + OUTER_WALL + 0.02, face: '+y', h: 0.45, n: 1, ip: true },
]
