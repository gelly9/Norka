// Single source of truth for Norka's house geometry. METERS.
// Plan coords: origin = top-left INTERIOR corner, x → right, y → down.
// Read from the hand sketch (2026-11-29). Uncertain readings are marked "?".

export const OUTER_WALL = 0.20   // "20 cm külső"
export const INNER_WALL = 0.20   // all inner walls 20 cm (user, 2026-11-29; sketch said 13)

// Interior clear dimensions
export const W = 7.79            // bottom: 779 (user, 2026-11-29)
export const HP_T = 0.32         // horizontal partition over the BATHROOM only: 32 cm (user, 2026-11-29); elsewhere 20
export const L = 3.10 + INNER_WALL + 7.72  // 11.02 — left side 310 + 20 + 772. Sketch right side says 1045 (?)

// Upper-left room
export const ROOM1_W = 5.25      // 525 inner (user, 2026-11-29)
export const ROOM1_D = 3.10      // 310
export const CEILING_H = 2.37    // "237↑" — confirmed
export const DOOR_H = 2.10       // "210 ajtó↑" — confirmed

// Upper vertical partition (between room 1 and the right-hand strip)
export const VP_X = ROOM1_W                       // 5.25
export const CORRIDOR_W = 2.32                    // corridor width (confirmed)
// Upper partition thickness
export const VP_T = INNER_WALL   // 522 + 20 + 232 = 774 ≈ 775
export const VP_DOOR_W = 0.91                     // room door 91 (user, 2026-11-29)
export const VP_STUB = 0.12                       // 12 cm wall between the door and the horizontal partition
// Horizontal partition under room 1
export const HP_Y = ROOM1_D                       // 3.10 → 3.23
export const VP_WALL_TOP = HP_Y - VP_STUB - VP_DOOR_W   // 2.07 solid from the top wall (sketch: 201)

// Room window in the top wall (confirmed): 325 from the left, 132 wide (then 63 to the partition)
// Anchored from the RIGHT: 69 cm from the partition (user, 2026-11-29), 132 wide.
// 325 + 132 + 69 = 526 ≠ 522, so the left gap comes out at 321 (?)
export const TOP_WINDOW = { x1: ROOM1_W - 0.69 - 1.32, w: 1.32 }

// Small enclosed room below the partition (bathroom?)
export const BOX = {
  xOuterLeft: 3.53,              // 353 from the left wall to the bathroom OUTER face (user, 2026-11-29)
  innerW: 1.63,                  // 163
  innerD: 2.59,                  // 259 inside (user, 2026-11-29); sketch outer 277 → would mean an 18 cm bottom wall (?)
}
export const BOX_X1 = BOX.xOuterLeft + INNER_WALL          // inner left face (3.73)
export const BOX_X2 = BOX_X1 + BOX.innerW                  // inner right face (5.36) — outer 5.56 sticks 14 cm past the upper partition (5.42) (?)
export const BOX_Y1 = HP_Y + HP_T                          // inner top face
export const BOX_Y2 = BOX_Y1 + BOX.innerD                  // inner bottom face

// Bathroom door on the box RIGHT wall: starts 8 cm below the inner top
// corner (below the 20 cm partition), 92 cm wide (user, 2026-11-29). Swings into the bathroom.
export const BOX_DOOR = { fromTop: 0.08, w: 0.92 }
export const BOX_DOOR_Y1 = BOX_Y1 + BOX_DOOR.fromTop
export const BOX_DOOR_Y2 = BOX_DOOR_Y1 + BOX_DOOR.w

// Free-standing element in the living area (counter/island?), 138 long
// Free-standing wall in the living area, 198 long (sketch looked like 138), 13 cm thick (user, 2026-11-29).
// Its RIGHT end is 98 cm left of the bathroom's outer right face, and its
// top face is 98 cm below the bathroom's outer bottom face.
export const LIVING_WALL = { len: 1.98, gapX: 0.98, gapY: 0.98 }
export const LW_X2 = BOX_X2 + INNER_WALL - LIVING_WALL.gapX
export const LW_X1 = LW_X2 - LIVING_WALL.len
export const LW_Y1 = BOX_Y2 + INNER_WALL + LIVING_WALL.gapY
export const LW_Y2 = LW_Y1 + INNER_WALL

// Roof (for the later 3D view): A-frame, 60° pitch, ~10×10 footprint
export const ROOF_PITCH_DEG = 60
export const ROOF_FOOTPRINT = { w: 10, l: 10 }
