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
// Corridor-end window on the 235 wall: 55 | window 53 | 127; 20 cm above the floor,
// 16 cm below the ceiling (user, 2026-11-30). x1 is plan x.
export const CORRIDOR_WINDOW = { x1: ROOM1_W + VP_T + 0.55, w: 0.53, sill: 0.20, top: CEILING_H - 0.16 }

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

// Kitchen (user, 2026-12-01, reference photo): L-shape in the living area. Leg A along the
// bathroom's left outer wall (the 259 side), leg B along the 353 wall (room/living wall)
// toward the sloped roof, ending where the roof is still above the 90 cm worktop.
export const KITCHEN = {
  cornerX: BOX.xOuterLeft,                 // back of leg A (bathroom outer left face)
  cornerY: HP_Y + HP_LIVING_T,             // back of leg B (room/living wall, living side)
  endY: BOX_Y2 + BATH_WALL,                // leg A runs to the bathroom's outer bottom face
  endX: 0.55,                              // leg B stops at the slope (roof ≥ 95 cm here)
  depth: 0.60, upperD: 0.35, top: 0.90, upper0: 1.45, upper1: 2.20, tallW: 0.60, tallH: 2.20,
}

const K = KITCHEN
export const KITCHEN_RECTS = [
  { id: 'legA', x1: K.cornerX - K.depth, x2: K.cornerX, y1: K.cornerY, y2: K.endY },
  { id: 'legB', x1: K.endX, x2: K.cornerX - K.depth, y1: K.cornerY, y2: K.cornerY + K.depth },
]

// Corridor: floating L-shaped corner shelves (reference photo) in the corner of the 204 wall
// (corridor side) and the corridor-end wall. The arm along the end wall stays clear of the
// corridor window, which starts 55 cm from the corner (user, 2026-12-01).
export const CORNER_SHELF = {
  x0: VP_X + VP_T, y0: 0, armX: 0.50, armY: 0.60, depth: 0.25, t: 0.05,
  levels: [0.35, 0.72, 1.09, 1.46, 1.83, 2.2],
}
export const CORNER_SHELF_RECT = {
  x1: CORNER_SHELF.x0, x2: CORNER_SHELF.x0 + CORNER_SHELF.armX,
  y1: CORNER_SHELF.y0, y2: CORNER_SHELF.y0 + CORNER_SHELF.armY,
}

// Living room (reference photo, user 2026-12-02): cognac leather sofa with its back to the
// slope on the 1098 side, as close as it goes: its 80 cm back top touches the roof (47 cm from the foot), grey rug,
// round wooden coffee table, two armchairs facing the sofa, side table + lamp, floor lamp.
export const LIVING = {
  sofa:   { x1: W - 1.39, x2: W - 0.47, y1: 7.80, y2: 9.90 },
  rug:    { x1: W - 3.85, x2: W - 1.20, y1: 7.40, y2: 10.30 },
  table:  { x: W - 2.35, y: 8.85, r: 0.30 },
  chairs: [{ x: W - 3.30, y: 8.05, rot: 0.35 }, { x: W - 3.30, y: 9.65, rot: -0.35 }],
  side:   { x: W - 0.92, y: 7.52, r: 0.22 },
  lamp:   { x: W - 0.97, y: 10.2 },
}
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

export const DOOR_LINTELS = [
  { id: 'roomDoor', x1: VP_X, x2: VP_X + VP_T, y1: VP_WALL_TOP, y2: VP_WALL_TOP + VP_DOOR_W },
  { id: 'bathDoor', x1: BOX_X2, x2: BOX_X2 + BATH_WALL, y1: BOX_DOOR_Y1, y2: BOX_DOOR_Y2 },
]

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
export const ROOF_LEN = L + 2 * OUTER_WALL           // follows the house (gable to gable)
