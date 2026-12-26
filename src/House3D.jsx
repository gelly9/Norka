import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, PointerLockControls, Html } from '@react-three/drei'
import * as THREE from 'three'
import {
  OUTER_WALL as TO, W, L, CEILING_H, DOOR_H,
  ROOM1_W, ROOM1_D, VP_X, VP_T, VP_WALL_TOP, VP_DOOR_W, BOX_X1, BOX_X2, BOX_Y1, BOX_Y2,
  TOP_WINDOW, CORRIDOR_WINDOW, WINDOW_SILL, WINDOW_TOP,
  INNER_WALL_RECTS, DOOR_LINTELS, INTERIOR_DOORS, DOOR_FRAME, DOOR_CASING, DOOR_LEAF_T, BED, BED_HEAD_H, NIGHTSTANDS, MUDROOM, KITCHEN, KITCHEN_RECTS, CORNER_SHELF, CORNER_SHELF_RECT, LIVING, LIVING_RECTS, BATH, BATH_RECTS, BOX_DOOR_Y2, STAIR, STAIR_TREADS, STAIR_RECTS, STAIR_POST, STAIR_POST_RECT, SLAT, STAIR_SLATS, STAIR_SLAT_RECTS, STOVE, STOVE_RECT, stairTopAt, LOFT, LOFT_RECTS, LOFT_BEAMS, COAT_RACK, COAT_RACK_RECT, roofHeightAt, GABLE_SEGMENTS, GABLE_WIN_H, GABLE_TRANSOM, GABLE_APEX, ENTRANCE_DOOR,
  LW_X2, ROOF_BASE, ROOF_RIDGE_H, ROOF_LEN, END_RAFTER, FOUNDATION_H, ROOF_OVERHANG, PURLIN, ROOF_PITCH_DEG, ROOF_THICK, SCREED,
  CHANDELIER, LIVING_LIGHT_SWITCHES, EAVE_SPOTS, EAVE_SWITCH,
} from './houseData.js'

// Plan (x right, y down, origin = top-left interior corner) → world (x, z), y up.
// Identity on z keeps the model the same way round as the 2D plan.
const wx = x => x - W / 2
const wz = y => y - L / 2

const PITCH = (ROOF_PITCH_DEG * Math.PI) / 180

// Clip everything (walls, screed) to the inside face of the A-frame roof,
// which meets the finished floor (y 0) at x = ±W/2.
const TAN = Math.tan(PITCH)
const CLIP = [
  new THREE.Plane(new THREE.Vector3(TAN, -1, 0).normalize(), (TAN * W) / 2 / Math.hypot(TAN, 1)),
  new THREE.Plane(new THREE.Vector3(-TAN, -1, 0).normalize(), (TAN * W) / 2 / Math.hypot(TAN, 1)),
]
// Roof cross-section points (world x, y)
const IN_FOOT = W / 2 + SCREED / TAN                         // inner face at the screed bottom
const OUT_FOOT = ROOF_BASE / 2                               // outer face at the screed bottom
const OUT_RIDGE = ROOF_RIDGE_H + ROOF_THICK / Math.cos(PITCH)

// ── SPC floor, walnut brown (user, 2026-12-17): 180 × 1220 mm planks, staggered, running along the house.
// One procedural texture; UVs are world plan coords so it runs on seamlessly across every floor patch. ──
const PLANK_W = 0.18, PLANK_L = 1.22, TEX_COLS = 8, TEX_ROWS = 2
let spcTex = null
function spcTexture() {
  if (spcTex) return spcTex
  const cw = 1024, ch = 1024 * (TEX_ROWS * PLANK_L) / (TEX_COLS * PLANK_W) | 0
  const c = document.createElement('canvas'); c.width = cw; c.height = ch
  const g = c.getContext('2d'); let seed = 7
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const pw = cw / TEX_COLS, pl = ch / TEX_ROWS
  for (let i = 0; i < TEX_COLS; i++) {
    const off = ((i * 0.37) % 1) * pl                    // stagger the end joints per row
    for (let k = -1; k < TEX_ROWS; k++) {
      const y0 = off + k * pl, tone = 0.85 + rnd() * 0.3
      g.fillStyle = `rgb(${(92 * tone) | 0},${(62 * tone) | 0},${(42 * tone) | 0})`
      g.fillRect(i * pw, y0, pw, pl)
      for (let j = 0; j < 14; j++) {                     // grain
        g.strokeStyle = `rgba(${rnd() < 0.5 ? '40,24,14' : '130,92,62'},${0.15 + rnd() * 0.2})`
        g.lineWidth = 1 + rnd() * 2; g.beginPath()
        const x = i * pw + rnd() * pw; g.moveTo(x, y0)
        g.bezierCurveTo(x + (rnd() - 0.5) * 12, y0 + pl / 3, x + (rnd() - 0.5) * 12, y0 + 2 * pl / 3, x + (rnd() - 0.5) * 6, y0 + pl)
        g.stroke()
      }
      g.fillStyle = 'rgba(25,15,8,0.7)'; g.fillRect(i * pw, y0, pw, 2)   // end joint
    }
    g.fillStyle = 'rgba(25,15,8,0.7)'; g.fillRect(i * pw, 0, 2, ch)       // long joint
  }
  spcTex = new THREE.CanvasTexture(c)
  spcTex.wrapS = spcTex.wrapT = THREE.RepeatWrapping
  spcTex.colorSpace = THREE.SRGBColorSpace
  spcTex.anisotropy = 8
  return spcTex
}
function SpcFloor({ x1, x2, y1, y2, h = 0.002 }) {
  const geo = useMemo(() => {
    const gm = new THREE.PlaneGeometry(x2 - x1, y2 - y1)
    const pos = gm.attributes.position, uv = gm.attributes.uv
    for (let i = 0; i < pos.count; i++) {
      const px = (x1 + x2) / 2 + pos.getX(i), py = (y1 + y2) / 2 - pos.getY(i)
      uv.setXY(i, px / (TEX_COLS * PLANK_W), py / (TEX_ROWS * PLANK_L))
    }
    return gm
  }, [x1, x2, y1, y2])
  return (
    <mesh geometry={geo} rotation={[-Math.PI / 2, 0, 0]} position={[wx((x1 + x2) / 2), h, wz((y1 + y2) / 2)]} receiveShadow>
      <meshStandardMaterial map={spcTexture()} roughness={0.6} clippingPlanes={CLIP} />
    </mesh>
  )
}

function Block({ x1, x2, y1, y2, h0 = 0, h1 = CEILING_H, color = '#e9e4da', opacity = 1 }) {
  const w = x2 - x1, d = y2 - y1, h = h1 - h0
  if (w <= 0 || d <= 0 || h <= 0) return null
  return (
    <mesh position={[wx((x1 + x2) / 2), h0 + h / 2, wz((y1 + y2) / 2)]} castShadow receiveShadow>
      <boxGeometry args={[w, h, d]} />
      <meshStandardMaterial color={color} clippingPlanes={CLIP} clipShadows
        transparent={opacity < 1} opacity={opacity} side={THREE.DoubleSide} />
    </mesh>
  )
}

// ── Window frames (user, 2026-12-21): VEKA-type PVC profiles everywhere, RAL 7024 anthracite like the roof.
// 10 cm face, 8 cm deep, centred on the glass; `split` adds a centre mullion (two-part windows). Bars running past the roof are clipped by it; where the roof
// cuts a window, a bar along the roof's inner face closes the frame. ──
const FRAME_C = '#474a51', FR = 0.10, FD = 0.08           // face 10 cm (thickened, user 2026-12-21; door stiles 12)
function FrameBar({ x1, x2, yc, h0, h1 }) {
  return <Block x1={x1} x2={x2} y1={yc - FD / 2} y2={yc + FD / 2} h0={h0} h1={h1} color={FRAME_C} />
}
function SlopeBar({ x1, x2, yc }) {             // along the roof's inner face over plan x1..x2 (split at the ridge)
  const parts = []
  const seg = (a, b, k) => {
    if (b - a < 0.01) return
    const xm = (a + b) / 2, h = roofHeightAt(xm), left = xm < W / 2, len = (b - a) / Math.cos(PITCH)
    parts.push(<mesh key={k} position={[wx(xm), h, wz(yc)]} rotation={[0, 0, left ? PITCH : -PITCH]}>
      <boxGeometry args={[len, 2 * FR, FD]} /><meshStandardMaterial color={FRAME_C} clippingPlanes={CLIP} side={THREE.DoubleSide} />
    </mesh>)
  }
  seg(x1, Math.min(x2, W / 2), 'l'); seg(Math.max(x1, W / 2), x2, 'r')
  return <>{parts}</>
}
// full frame round an opening x1..x2 × h0..h1 in the wall plane yc; the top follows the roof where it is lower
function WindowFrame({ x1, x2, h0, h1, yc, bottom = true, split = false }) {
  const cut = Math.min(roofHeightAt(Math.max(0, x1)), roofHeightAt(Math.min(W, x2))) < h1 + 0.01
  return (
    <group>
      <FrameBar x1={x1} x2={x1 + FR} yc={yc} h0={h0} h1={h1} />
      <FrameBar x1={x2 - FR} x2={x2} yc={yc} h0={h0} h1={h1} />
      {bottom && <FrameBar x1={x1} x2={x2} yc={yc} h0={h0} h1={h0 + FR} />}
      <FrameBar x1={x1} x2={x2} yc={yc} h0={h1 - FR} h1={h1} />
      {cut && <SlopeBar x1={x1} x2={x2} yc={yc} />}
      {split && <FrameBar x1={(x1 + x2) / 2 - FR / 2} x2={(x1 + x2) / 2 + FR / 2} yc={yc} h0={h0} h1={h1} />}
    </group>
  )
}

// ── Exterior wood cladding (user, 2026-12-21): horizontal boards, two coats of walnut-brown lasur.
// One procedural texture; UVs are metres (1 m × 1.4 m per tile, 10 boards of 14 cm). ──
const LASUR = '#a77a4c', BOARD_H = 0.14, SID_U = 1.0, SID_V = 1.4
let sidTex = null
function sidingTexture() {
  if (sidTex) return sidTex
  const cw = 512, ch = Math.round(512 * SID_V / SID_U), c = document.createElement('canvas'); c.width = cw; c.height = ch
  const g = c.getContext('2d'); let seed = 11
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const bh = ch * BOARD_H / SID_V
  for (let k = 0; k * bh < ch; k++) {
    const y0 = k * bh, t = 0.85 + rnd() * 0.25
    g.fillStyle = `rgb(${(188 * t) | 0},${(138 * t) | 0},${(90 * t) | 0})`; g.fillRect(0, y0, cw, bh)
    for (let j = 0; j < 10; j++) {
      g.strokeStyle = `rgba(${rnd() < 0.5 ? '120,82,48' : '220,175,125'},${0.12 + rnd() * 0.18})`; g.lineWidth = 1 + rnd() * 1.5
      const yy = y0 + 4 + rnd() * (bh - 8); g.beginPath(); g.moveTo(0, yy)
      g.bezierCurveTo(cw / 3, yy + (rnd() - 0.5) * 6, 2 * cw / 3, yy + (rnd() - 0.5) * 6, cw, yy); g.stroke()
    }
    g.fillStyle = 'rgba(70,45,24,0.75)'; g.fillRect(0, y0 + bh - 3, cw, 3)         // shadow groove
    g.fillStyle = 'rgba(240,205,160,0.35)'; g.fillRect(0, y0, cw, 1.5)            // top edge catch-light
  }
  sidTex = new THREE.CanvasTexture(c)
  sidTex.wrapS = sidTex.wrapT = THREE.RepeatWrapping
  sidTex.repeat.set(1 / SID_U, 1 / SID_V)
  sidTex.colorSpace = THREE.SRGBColorSpace
  sidTex.anisotropy = 8
  return sidTex
}
const sidingMat = () => <meshStandardMaterial map={sidingTexture()} roughness={0.7} clippingPlanes={CLIP} side={THREE.DoubleSide} />
// flat cladding on a gable face (world z), plan x1..x2 × h0..h1, with rectangular holes {x1,x2,h0,h1}
function SidingFace({ x1, x2, h0, h1, z, holes = [] }) {
  const geo = useMemo(() => {
    const sh = new THREE.Shape()
    sh.moveTo(wx(x1), h0); sh.lineTo(wx(x2), h0); sh.lineTo(wx(x2), h1); sh.lineTo(wx(x1), h1); sh.closePath()
    holes.forEach(o => { const p = new THREE.Path(); p.moveTo(wx(o.x1), o.h0); p.lineTo(wx(o.x1), o.h1); p.lineTo(wx(o.x2), o.h1); p.lineTo(wx(o.x2), o.h0); p.closePath(); sh.holes.push(p) })
    return new THREE.ShapeGeometry(sh)
  }, [x1, x2, h0, h1, JSON.stringify(holes)])
  return <mesh geometry={geo} position={[0, 0, z]} receiveShadow>{sidingMat()}</mesh>
}
const Trim = ({ x1, x2, y1, y2, h0, h1 }) => <Block x1={x1} x2={x2} y1={y1} y2={y2} h0={h0} h1={h1} color={LASUR} />

function GableWalls() {
  // Only the two short ends have walls; the long sides are the roof itself.
  // Drawn wide and clipped to the roof's inner face; they stand on the screed bottom.
  const c = '#d8d2c6', X0 = -1, X1 = W + 1, h0 = -SCREED
  const wx1 = TOP_WINDOW.x1, wx2 = TOP_WINDOW.x1 + TOP_WINDOW.w
  return (
    <group>
      {/* top wall: room window + corridor window */}
      {(() => {
        const ops = [
          { x1: wx1, x2: wx2, sill: WINDOW_SILL, top: WINDOW_TOP },
          { x1: CORRIDOR_WINDOW.x1, x2: CORRIDOR_WINDOW.x1 + CORRIDOR_WINDOW.w, sill: CORRIDOR_WINDOW.sill, top: CORRIDOR_WINDOW.top },
        ]
        const parts = []
        let x = X0
        ops.forEach((o, i) => {
          parts.push(<Block key={`w${i}`} x1={x} x2={o.x1} y1={-TO} y2={0} h0={h0} h1={ROOF_RIDGE_H} color={c} />)
          parts.push(<Block key={`s${i}`} x1={o.x1} x2={o.x2} y1={-TO} y2={0} h0={h0} h1={o.sill} color={c} />)
          parts.push(<Block key={`h${i}`} x1={o.x1} x2={o.x2} y1={-TO} y2={0} h0={o.top} h1={ROOF_RIDGE_H} color={c} />)
          // 7 cm lasured casing round the window on the cladding
          const K = 0.07, y1 = -TO - 0.022, y2 = -TO - 0.002
          parts.push(<Trim key={`kl${i}`} x1={o.x1 - K} x2={o.x1} y1={y1} y2={y2} h0={o.sill - K} h1={o.top + K} />,
                     <Trim key={`kr${i}`} x1={o.x2} x2={o.x2 + K} y1={y1} y2={y2} h0={o.sill - K} h1={o.top + K} />,
                     <Trim key={`kb${i}`} x1={o.x1} x2={o.x2} y1={y1} y2={y2} h0={o.sill - K} h1={o.sill} />,
                     <Trim key={`kt${i}`} x1={o.x1} x2={o.x2} y1={y1} y2={y2} h0={o.top} h1={o.top + K} />)
          // window flush with the cladding (user, 2026-12-21): frame's outer face in the cladding plane
          const wy = -TO + FD / 2 - 0.002
          parts.push(<Block key={`g${i}`} x1={o.x1} x2={o.x2} y1={wy - 0.01} y2={wy + 0.01} h0={o.sill} h1={o.top}
                            color="#9cc7e0" opacity={0.35} />)
          parts.push(<WindowFrame key={`f${i}`} x1={o.x1} x2={o.x2} h0={o.sill} h1={o.top} yc={wy} split={i === 0} />)   // bedroom window: two parts
          x = o.x2
        })
        parts.push(<Block key="end" x1={x} x2={X1} y1={-TO} y2={0} h0={h0} h1={ROOF_RIDGE_H} color={c} />)
        // Z-shaped drip flashing in the RAL 7024 sheet between the cladding and the plinth (user, 2026-12-21):
        // upper leg up behind the boards, ledge out past the plinth face (2 cm proud of the wall), drip leg down
        {
          const F = '#474a51', yb = -TO - 0.002, out = -TO - 0.045, hb = -SCREED
          parts.push(<Block key="zU" x1={X0} x2={X1} y1={yb + 0.0005} y2={-TO} h0={hb} h1={hb + 0.06} color={F} />,
                     <Block key="zH" x1={X0} x2={X1} y1={out} y2={yb} h0={hb} h1={hb + 0.004} color={F} />,
                     <Block key="zD" x1={X0} x2={X1} y1={out} y2={out + 0.004} h0={hb - 0.035} h1={hb + 0.004} color={F} />)
        }
        // the whole back clad in horizontal boards, round the window openings
        parts.push(<SidingFace key="sid" x1={X0} x2={X1} h0={h0} h1={ROOF_RIDGE_H + 0.5} z={wz(-TO) - 0.002}
                               holes={ops.map(o => ({ x1: o.x1, x2: o.x2, h0: o.sill, h1: o.top }))} />)
        return parts
      })()}
      {/* far gable: wall | beam | window | beam | window | beam | window | beam | wall */}
      {GABLE_SEGMENTS.map((g, i) => {
        const x1 = i === 0 ? X0 : g.x1, x2 = i === GABLE_SEGMENTS.length - 1 ? X1 : g.x2
        if (g.type === 'wall') return <Block key={i} x1={x1} x2={x2} y1={L} y2={L + TO} h0={h0} color={c} />
        if (g.type === 'beam') return <Block key={i} x1={x1} x2={x2} y1={L} y2={L + TO} h0={h0} h1={ROOF_RIDGE_H} color="#8b6b4a" />
        return (
          <group key={i}>
            <Block x1={x1} x2={x2} y1={L} y2={L + TO} h0={h0} h1={0} color={c} />
            <Block x1={x1} x2={x2} y1={L} y2={L + TO} h0={GABLE_WIN_H} color={c} />
            <Block x1={x1} x2={x2} y1={L + TO / 2 - 0.01} y2={L + TO / 2 + 0.01} h0={0} h1={GABLE_WIN_H}
                   color="#9cc7e0" opacity={0.35} />
            <WindowFrame x1={g.x1} x2={g.x2} h0={0} h1={GABLE_WIN_H} yc={L + TO / 2} />
          </group>
        )
      })}
      {/* entrance: double door in the middle bay, two glazed anthracite leaves meeting in the middle;
          active leaf on the left seen from outside (plan x < mid) with lever + cylinder lock both sides */}
      {(() => {
        const D = ENTRANCE_DOOR, yc = L + TO / 2, d = D.leafD, gap = 0.004, top = D.h - FR
        const leaves = [[D.x1 + FR, D.mid - gap], [D.mid + gap, D.x2 - FR]]
        const bar = (k, x1, x2, h0, h1) => <Block key={k} x1={x1} x2={x2} y1={yc - d / 2} y2={yc + d / 2} h0={h0} h1={h1} color={FRAME_C} />
        const out = []
        leaves.forEach(([a, b], i) => {
          out.push(bar(`ls${i}a`, a, a + D.stile, 0, top), bar(`ls${i}b`, b - D.stile, b, 0, top),
                   bar(`lt${i}`, a, b, top - D.topRail, top), bar(`lb${i}`, a, b, 0, D.bottomRail))
          // glazing bead line round the glass, slightly proud on both faces
          for (const f of [-1, 1]) out.push(
            <Block key={`gb${i}${f}`} x1={a + D.stile} x2={b - D.stile} y1={yc + f * d / 2} y2={yc + f * (d / 2 + 0.006)}
                   h0={D.bottomRail} h1={D.bottomRail + 0.02} color="#2f3136" />)
        })
        // active leaf (left from outside): lever handle + escutcheon with cylinder, outside (y > yc) and inside
        const hx = D.mid - gap - D.stile / 2
        for (const f of [-1, 1]) {
          const y0 = yc + f * d / 2
          out.push(<Block key={`es${f}`} x1={hx - 0.022} x2={hx + 0.022} y1={Math.min(y0, y0 + f * 0.012)} y2={Math.max(y0, y0 + f * 0.012)}
                          h0={0.93} h1={1.20} color="#b9bcc0" />)
          out.push(<Block key={`lv${f}`} x1={hx - 0.14} x2={hx + 0.01} y1={Math.min(y0 + f * 0.05, y0 + f * 0.07)} y2={Math.max(y0 + f * 0.05, y0 + f * 0.07)}
                          h0={1.08} h1={1.10} color="#b9bcc0" />)
          out.push(<Block key={`ln${f}`} x1={hx - 0.008} x2={hx + 0.008} y1={Math.min(y0, y0 + f * 0.06)} y2={Math.max(y0, y0 + f * 0.06)}
                          h0={1.08} h1={1.10} color="#b9bcc0" />)
          out.push(<Block key={`cy${f}`} x1={hx - 0.008} x2={hx + 0.008} y1={Math.min(y0 + f * 0.012, y0 + f * 0.016)} y2={Math.max(y0 + f * 0.012, y0 + f * 0.016)}
                          h0={0.96} h1={0.99} color="#222" />)
        }
        return out
      })()}
      {/* upper glass gable: beam like the living-room ones on the lower row, roof to roof; above it
          the outer bays (windows 9, 10) and the middle bay, up to the apex transom + ridge post (11, 12) */}
      <Block x1={X0} x2={X1} y1={L} y2={L + TO} h0={GABLE_TRANSOM.h0} h1={GABLE_TRANSOM.h1 - 0.021} color="#9c6b3c" />
      <Block x1={X0} x2={X1} y1={L + TO / 2 - 0.01} y2={L + TO / 2 + 0.01} h0={GABLE_TRANSOM.h1 - 0.021} h1={ROOF_RIDGE_H}
             color="#9cc7e0" opacity={0.35} />
      <Block x1={GABLE_SEGMENTS[3].x2} x2={GABLE_SEGMENTS[5].x1} y1={L} y2={L + TO}
             h0={GABLE_APEX.transomH0} h1={GABLE_APEX.transomH1} color="#8b6b4a" />
      <Block x1={GABLE_APEX.postX1} x2={GABLE_APEX.postX2} y1={L} y2={L + TO}
             h0={GABLE_APEX.transomH1} h1={ROOF_RIDGE_H} color="#8b6b4a" />
      {/* inside: the glass gable's beams, transoms and ridge post cased in white plasterboard (12.5 mm) on the
          room face and the reveals, back to the window frames (user, 2026-12-21) */}
      {(() => {
        const P = 0.0125, y1 = L - P, y2 = L + TO / 2 - FD / 2, T = GABLE_TRANSOM, A = GABLE_APEX, S = GABLE_SEGMENTS, GK = '#f4f2ee'
        const out = S.filter(g => g.type === 'beam').map((g, i) =>
          <Block key={`gk${i}`} x1={g.x1 - P} x2={g.x2 + P} y1={y1} y2={y2} h0={0} h1={ROOF_RIDGE_H} color={GK} />)
        out.push(<Block key="gkt" x1={X0} x2={X1} y1={y1} y2={y2} h0={T.h0 - P} h1={T.h1 - 0.021 + P} color={GK} />,
                 <Block key="gka" x1={S[3].x2} x2={S[5].x1} y1={y1} y2={y2} h0={A.transomH0 - P} h1={A.transomH1 + P} color={GK} />,
                 <Block key="gkp" x1={A.postX1 - P} x2={A.postX2 + P} y1={y1} y2={y2} h0={A.transomH1} h1={ROOF_RIDGE_H} color={GK} />)
        return out
      })()}
      {/* glass gable: beams, transoms, ridge post and the band under the windows clad in the same boards;
          3 × 3 cm lasured battens round each window frame only */}
      {(() => {
        const z = wz(L + TO) + 0.02, T = GABLE_TRANSOM, A = GABLE_APEX, S = GABLE_SEGMENTS, out = []
        const b0 = L + TO + 0.02, b1 = L + TO + 0.05, B = 0.03         // battens fixed over the boards
        S.forEach((g, i) => {
          if (g.type === 'beam') {
            out.push(<SidingFace key={`cb${i}a`} x1={g.x1} x2={g.x2} h0={-SCREED} h1={T.h0} z={z} />,
                     <SidingFace key={`cb${i}b`} x1={g.x1} x2={g.x2} h0={T.h1} h1={ROOF_RIDGE_H} z={z} />)
          } else {
            out.push(<SidingFace key={`cw${i}`} x1={i === 0 ? -1 : g.x1} x2={i === S.length - 1 ? W + 1 : g.x2} h0={-SCREED} h1={0} z={z} />)
          }
        })
        // horizontal beams: the transom over the lower row and the apex transom, plus the ridge post
        out.push(<SidingFace key="ct" x1={-1} x2={W + 1} h0={T.h0} h1={T.h1} z={z} />,
                 <SidingFace key="ca" x1={S[3].x2} x2={S[5].x1} h0={A.transomH0} h1={A.transomH1} z={z} />,
                 <SidingFace key="cp" x1={A.postX1} x2={A.postX2} h0={A.transomH1} h1={ROOF_RIDGE_H} z={z} />)
        // 3 × 3 battens only round the window frames (user, 2026-12-21), not running on along the beams
        const wins = [
          ...S.filter(g => g.type === 'window').map(g => [g.x1, g.x2, 0, GABLE_WIN_H]),
          ...[[0, S[1].x1], [S[1].x2, S[3].x1], [S[5].x2, S[7].x1], [S[7].x2, W]].map(([a, b]) => [a, b, T.h1, ROOF_RIDGE_H]),
          [S[3].x2, S[5].x1, T.h1, A.transomH0],
          [S[3].x2, A.postX1, A.transomH1, ROOF_RIDGE_H], [A.postX2, S[5].x1, A.transomH1, ROOF_RIDGE_H],
        ]
        wins.forEach(([x1, x2, h0, h1], k) => out.push(
          <Trim key={`wl${k}`} x1={x1} x2={x1 + B} y1={b0} y2={b1} h0={h0} h1={h1} />,
          <Trim key={`wr${k}`} x1={x2 - B} x2={x2} y1={b0} y2={b1} h0={h0} h1={h1} />,
          <Trim key={`wb${k}`} x1={x1} x2={x2} y1={b0} y2={b1} h0={h0} h1={h0 + B} />,
          <Trim key={`wt${k}`} x1={x1} x2={x2} y1={b0} y2={b1} h0={h1 - B} h1={h1} />))
        return out
      })()}
      {/* frames of the upper bays (windows 9, 10, the middle bay, 11, 12) */}
      {(() => {
        const S = GABLE_SEGMENTS, yc = L + TO / 2, t = GABLE_TRANSOM.h1
        const bays = [[0, S[1].x1], [S[1].x2, S[3].x1], [S[5].x2, S[7].x1], [S[7].x2, W]]
        return <>
          {bays.map(([a, b], i) => <WindowFrame key={`ub${i}`} x1={a} x2={b} h0={t} h1={ROOF_RIDGE_H} yc={yc} />)}
          <WindowFrame x1={S[3].x2} x2={S[5].x1} h0={t} h1={GABLE_APEX.transomH0} yc={yc} split />   {/* over the entrance: two parts */}
          <WindowFrame x1={S[3].x2} x2={GABLE_APEX.postX1} h0={GABLE_APEX.transomH1} h1={ROOF_RIDGE_H} yc={yc} />
          <WindowFrame x1={GABLE_APEX.postX2} x2={S[5].x1} h0={GABLE_APEX.transomH1} h1={ROOF_RIDGE_H} yc={yc} />
        </>
      })()}
    </group>
  )
}

// Roof = the sloped side walls (user, 2026-12-21): painted white inside; outside clad in RAL 7024
// (graphite / anthracite grey; was 7012) standing-seam metal sheet: seams every 50 cm eave to ridge, ridge cap on top.
// 75 cm eaves at both gables, closed by 25 cm end rafters. Solid; the "Tető" button hides it to look inside from the orbit view.
const RAL7024 = '#474a51'
function Roof() {
  const { slab, rafter, flash, soffit, gable, Ls } = useMemo(() => {
    const side = s => {
      const sh = new THREE.Shape()
      sh.moveTo(s * IN_FOOT, -SCREED); sh.lineTo(0, ROOF_RIDGE_H)
      sh.lineTo(0, OUT_RIDGE); sh.lineTo(s * OUT_FOOT, -SCREED); sh.closePath()
      return sh
    }
    const slab = new THREE.ExtrudeGeometry([side(-1), side(1)], { depth: ROOF_LEN, bevelEnabled: false })
    slab.translate(0, 0, -ROOF_LEN / 2)
    const g = new THREE.Shape()
    g.moveTo(-IN_FOOT, -SCREED); g.lineTo(IN_FOOT, -SCREED); g.lineTo(0, ROOF_RIDGE_H); g.closePath()
    // end rafter (left slope, world x/y): fills the roof section exactly, outer face to inner face, so its
    // inner corners meet at the inner apex and nothing pokes below the soffit (user, 2026-12-21: they showed at
    // the eaves and, through the glass gable, from the living room); plumb-cut at the ridge, level-cut at the foot
    const r = new THREE.Shape()
    r.moveTo(-OUT_FOOT, -SCREED); r.lineTo(0, OUT_RIDGE); r.lineTo(0, ROOF_RIDGE_H); r.lineTo(-IN_FOOT, -SCREED); r.closePath()
    const rafter = new THREE.ExtrudeGeometry(r, { depth: END_RAFTER.t, bevelEnabled: false })
    const flash = new THREE.ExtrudeGeometry(r, { depth: 0.003, bevelEnabled: false })   // sheet on the rafter's outer face
    // soffit boards: plane in the roof's inner face over the overhang; UVs in metres, u along the eaves (z)
    const LsIn = Math.hypot(IN_FOOT, ROOF_RIDGE_H + SCREED)
    const soffit = [-1, 1].map(e => {
      const pg = new THREE.PlaneGeometry(LsIn, ROOF_OVERHANG); pg.rotateX(-Math.PI / 2); pg.translate(LsIn / 2, 0, 0)
      const pos = pg.attributes.position, uv = pg.attributes.uv, zc = e * (L / 2 + TO + ROOF_OVERHANG / 2)
      for (let i = 0; i < pos.count; i++) uv.setXY(i, zc + pos.getZ(i), pos.getX(i))
      return pg
    })
    return { slab, rafter, flash, soffit, gable: new THREE.ShapeGeometry(g), Ls: Math.hypot(OUT_FOOT, OUT_RIDGE + SCREED) }
  }, [])
  const seams = []
  for (let z = -ROOF_LEN / 2 + 0.25; z < ROOF_LEN / 2; z += 0.5) seams.push(z)
  const sheet = <meshStandardMaterial color={RAL7024} roughness={0.45} metalness={0.35} />
  // one side built in a frame at its outer foot: local x up the slope, local y = outward normal; mirrored for the other
  const cladding = (
    <group position={[-OUT_FOOT, -SCREED, 0]} rotation={[0, 0, PITCH]}>
      <mesh position={[Ls / 2, 0.004, 0]} castShadow receiveShadow><boxGeometry args={[Ls, 0.008, ROOF_LEN]} />{sheet}</mesh>
      {seams.map(z => <mesh key={z} position={[Ls / 2, 0.02, z]} castShadow><boxGeometry args={[Ls, 0.03, 0.012]} />{sheet}</mesh>)}
    </group>
  )
  return (
    <group>
      <mesh geometry={slab} castShadow receiveShadow>
        <meshStandardMaterial color="#f2f0ec" side={THREE.DoubleSide} />
      </mesh>
      <group>{cladding}</group>
      <group scale={[-1, 1, 1]}>{cladding}</group>
      {/* eaves soffits clad in the horizontal boards (running along the eaves), both ends, both slopes */}
      {[-1, 1].flatMap(e => [1, -1].map(m => (
        <group key={`so${e}${m}`} scale={[m, 1, 1]}>
          <group position={[-IN_FOOT, -SCREED, e * (L / 2 + TO + ROOF_OVERHANG / 2)]} rotation={[0, 0, PITCH]}>
            <mesh geometry={soffit[e > 0 ? 1 : 0]} position={[0, -0.006, 0]} receiveShadow>{sidingMat()}</mesh>
          </group>
        </group>)))}
      {/* end rafters closing the 75 cm eaves at both ends, both slopes */}
      {[-1, 1].flatMap(e => [1, -1].map(m => (
        <mesh key={`er${e}${m}`} geometry={rafter} scale={[m, 1, 1]}
              position={[0, 0, e > 0 ? ROOF_LEN / 2 - END_RAFTER.t : -ROOF_LEN / 2]} castShadow receiveShadow>
          <meshStandardMaterial color={LASUR} roughness={0.7} side={THREE.DoubleSide} />
        </mesh>)))}
      {/* the end rafters' outer faces covered in the RAL 7024 sheet (user, 2026-12-21) */}
      {[-1, 1].flatMap(e => [1, -1].map(m => (
        <mesh key={`ef${e}${m}`} geometry={flash} scale={[m, 1, 1]}
              position={[0, 0, e > 0 ? ROOF_LEN / 2 : -ROOF_LEN / 2 - 0.003]} castShadow>
          <meshStandardMaterial color={RAL7024} roughness={0.45} metalness={0.35} side={THREE.DoubleSide} />
        </mesh>)))}
      {/* side purlins 20 × 25, full roof length, set into the roof: only their inner corner shows */}
      {[-1, 1].map(m => {
        const xc = m < 0 ? wx(PURLIN.xIn - PURLIN.w / 2) : wx(W - PURLIN.xIn + PURLIN.w / 2)
        return <mesh key={`pu${m}`} position={[xc, (PURLIN.h0 + PURLIN.h1) / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[PURLIN.w, PURLIN.h, ROOF_LEN]} /><meshStandardMaterial color="#9c6b3c" roughness={0.6} />
        </mesh>
      })}
      {/* ridge cap */}
      {[-1, 1].map(s => (
        <mesh key={`rc${s}`} position={[s * 0.07 * Math.cos(PITCH), OUT_RIDGE + 0.03 - 0.07 * Math.sin(PITCH), 0]}
              rotation={[0, 0, -s * PITCH]} castShadow>
          <boxGeometry args={[0.16, 0.012, ROOF_LEN + 0.04]} />{sheet}
        </mesh>))}
      {[1].map(s => (   /* glass gable only: the back is a clad wall now */
        <mesh key={s} geometry={gable} position={[0, 0, s * (L / 2 + TO + 0.01)]}>
          <meshStandardMaterial color="#9cc7e0" transparent opacity={0.18} depthWrite={false}
                                side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  )
}


// ── Living-room chandelier + its two-way switches (user, 2026-12-26) ──
const IRON = '#1e1e1e'
// thin rod between two world points
function ChainRod({ a, b, r = 0.006, color = IRON }) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A)
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())
  return (
    <mesh position={A.clone().add(B).multiplyScalar(0.5)} quaternion={q}>
      <cylinderGeometry args={[r, r, d.length(), 6]} /><meshStandardMaterial color={color} metalness={0.5} roughness={0.5} />
    </mesh>
  )
}
function Chandelier({ on }) {
  const { x, y, h, r, n, color } = CHANDELIER
  const cx = wx(x), cz = wz(y), top = ROOF_RIDGE_H, apex = h + 0.55
  // on: deep warm yellow, not tone-mapped (else ACES washes the glow out to white), plus a soft halo
  const bulb = on ? { color: '#ffc64a', emissive: '#ffa820', emissiveIntensity: 1.4, toneMapped: false } : { color: '#f3efe6', emissive: '#000', emissiveIntensity: 0 }
  const arms = Array.from({ length: n }, (_, i) => (i / n) * Math.PI * 2)
  return (
    <group>
      <ChainRod a={[cx, top, cz]} b={[cx, apex, cz]} r={0.008} />
      <mesh position={[cx, top - 0.02, cz]}><cylinderGeometry args={[0.06, 0.06, 0.04, 20]} /><meshStandardMaterial color={IRON} /></mesh>
      {[0, 1, 2, 3].map(i => { const a = i * Math.PI / 2 + Math.PI / 4
        return <ChainRod key={`c${i}`} a={[cx, apex, cz]} b={[cx + Math.cos(a) * r, h, cz + Math.sin(a) * r]} r={0.004} /> })}
      <mesh position={[cx, h, cz]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[r, 0.012, 8, 48]} /><meshStandardMaterial color={IRON} metalness={0.5} roughness={0.5} /></mesh>
      {arms.map((a, i) => { const bx = cx + Math.cos(a) * r, bz = cz + Math.sin(a) * r
        return <group key={i}>
          <mesh position={[bx, h + 0.015, bz]}><cylinderGeometry args={[0.035, 0.025, 0.03, 16]} /><meshStandardMaterial color={IRON} /></mesh>
          <mesh position={[bx, h + 0.08, bz]}><cylinderGeometry args={[0.013, 0.013, 0.1, 12]} /><meshStandardMaterial color="#efe9dc" /></mesh>
          <mesh position={[bx, h + 0.155, bz]} scale={[1, 1.6, 1]}><sphereGeometry args={[0.02, 12, 10]} /><meshStandardMaterial {...bulb} /></mesh>
          {on && <mesh position={[bx, h + 0.155, bz]}><sphereGeometry args={[0.07, 16, 12]} />
            <meshBasicMaterial color="#ffb52e" transparent opacity={0.28} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></mesh>}
        </group> })}
      {on && <>
        <pointLight position={[cx, h + 0.1, cz]} color="#ffad42" intensity={12} distance={12} decay={1.3} />
        <pointLight position={[cx, h + 0.6, cz]} color="#ffb85a" intensity={4} distance={6} decay={1.5} />{/* lights the roof above */}
      </>}
    </group>
  )
}
// Eave spots: Ø9 white bezel set in the soffit (roof's inner face), lens glows warm when on
function EaveSpots({ on }) {
  const lens = on ? { color: '#ffc64a', emissive: '#ffa820', emissiveIntensity: 1.4, toneMapped: false } : { color: '#e8e6e0', emissive: '#000', emissiveIntensity: 0 }
  return (
    <group>
      {EAVE_SPOTS.map(sp => {
        const rz = sp.side < 0 ? -2 * Math.PI / 3 : 2 * Math.PI / 3          // cylinder axis → the soffit's downward normal
        const nx = -sp.side * Math.sin(Math.PI / 3), ny = -Math.cos(Math.PI / 3)
        const p = k => [wx(sp.x) + nx * k, sp.h + ny * k, wz(sp.y)]
        return <group key={sp.id}>
          <mesh position={p(0.006)} rotation={[0, 0, rz]}><cylinderGeometry args={[0.045, 0.045, 0.008, 20]} /><meshStandardMaterial color="#f4f2ee" /></mesh>
          <mesh position={p(0.011)} rotation={[0, 0, rz]}><cylinderGeometry args={[0.028, 0.028, 0.003, 20]} /><meshStandardMaterial {...lens} /></mesh>
          {on && <pointLight position={p(0.25)} color="#ffad42" intensity={3} distance={6} decay={1.4} />}
        </group>
      })}
    </group>
  )
}
// Switch plate on a wall: rocker shows its state (warm dot when on); clickable in the orbit view
function LightSwitch({ sw, on, onToggle }) {
  const ax = sw.face[1] === 'x', sg = sw.face[0] === '+' ? 1 : -1
  const at = (o, d) => ax ? [wx(sw.x + sg * d), sw.h, wz(sw.y + o)] : [wx(sw.x + o), sw.h, wz(sw.y + sg * d)]
  const rotY = ax ? Math.PI / 2 : 0, pd = sw.d || 0.01
  const [hover, setHover] = useState(false)
  const click = e => { e.stopPropagation(); onToggle() }
  return (
    <group onClick={click} onPointerOver={e => { e.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer' }}
           onPointerOut={() => { setHover(false); document.body.style.cursor = '' }}>
      <mesh position={at(0, pd / 2)} rotation={[0, rotY, 0]}><boxGeometry args={[0.086, 0.086, pd]} /><meshStandardMaterial color={hover ? '#fff7e3' : (sw.color || '#f6f5f2')} /></mesh>
      <mesh position={at(0, pd + 0.002)} rotation={[on ? -0.12 : 0.12, rotY, 0]}><boxGeometry args={[0.05, 0.055, 0.008]} /><meshStandardMaterial color="#ecebe6" /></mesh>
      <mesh position={[...at(0, pd + 0.007)].map((v, i) => i === 1 ? v - 0.018 : v)} rotation={[0, rotY, 0]}>
        <boxGeometry args={[0.008, 0.004, 0.002]} /><meshStandardMaterial color={on ? '#fff0c8' : '#9a9890'} emissive={on ? '#ffb66e' : '#000'} emissiveIntensity={on ? 1.5 : 0} />
      </mesh>
    </group>
  )
}

// ── Bedroom bed: low oak platform (like the reference photo), 200 × 200 ──
// Head at BED.x1 (sloped roof side), width along plan y; floating nightstands each side.
function Bed() {
  const { x1, x2, y1, y2 } = BED
  const oak = '#c9a074', oakDark = '#a57d52', linen = '#4b5160', sheet = '#d9d6cf'
  const B = (a, b, c, d, h0, h1, color, k) => (
    <mesh key={k} position={[wx((a + b) / 2), (h0 + h1) / 2, wz((c + d) / 2)]} castShadow receiveShadow>
      <boxGeometry args={[b - a, h1 - h0, d - c]} />
      <meshStandardMaterial color={color} roughness={0.8} />
    </mesh>
  )
  return (
    <group>
      {B(x1 + 0.12, x2 - 0.12, y1 + 0.12, y2 - 0.12, 0, 0.12, oakDark)}            {/* recessed plinth */}
      {B(x1, x2, y1, y2, 0.12, 0.2, oak)}                                            {/* platform */}
      {B(x1, x1 + 0.07, y1 + 0.05, y2 - 0.05, 0.2, BED_HEAD_H, oak)}                 {/* headboard */}
      {B(x1 + 0.09, x2 - 0.12, y1 + 0.1, y2 - 0.1, 0.2, 0.42, sheet)}               {/* mattress */}
      {B(x1 + 0.75, x2 - 0.08, y1 + 0.06, y2 - 0.06, 0.24, 0.45, linen)}            {/* duvet */}
      {[0.2, 1.05].map(o => (
        <mesh key={o} position={[wx(x1 + 0.38), 0.5, wz(y1 + o + 0.375)]} rotation={[0, 0, -0.25]} castShadow>
          <boxGeometry args={[0.16, 0.14, 0.72]} />
          <meshStandardMaterial color={linen} roughness={0.9} />
        </mesh>
      ))}
      {/* nightstands like the photo: chunky oak box on a recessed dark plinth, drawer reveal in front */}
      {NIGHTSTANDS.map((n, i) => (
        <group key={`ns${i}`}>
          {B(n.x1 + 0.04, n.x2 - 0.06, n.y1 + 0.06, n.y2 - 0.06, 0, 0.1, oakDark)}
          {B(n.x1, n.x2, n.y1, n.y2, 0.1, 0.46, oak)}
          {B(n.x2, n.x2 + 0.004, n.y1 + 0.03, n.y2 - 0.03, 0.335, 0.341, '#6b5238')}
        </group>
      ))}
      {/* lamp on one, plant on the other (as in the photo) */}
      {(() => { const n = NIGHTSTANDS[0], cy = (n.y1 + n.y2) / 2, cx = (n.x1 + n.x2) / 2; return (
        <group position={[wx(cx), 0.46, wz(cy)]}>
          <mesh position={[0, 0.01, 0]}><cylinderGeometry args={[0.06, 0.06, 0.02, 20]} /><meshStandardMaterial color="#eee" /></mesh>
          <mesh position={[0, 0.17, 0]}><cylinderGeometry args={[0.008, 0.008, 0.32, 8]} /><meshStandardMaterial color="#eee" /></mesh>
          <mesh position={[0.05, 0.33, 0]} rotation={[0, 0, Math.PI / 2.5]}><cylinderGeometry args={[0.035, 0.045, 0.11, 16]} /><meshStandardMaterial color="#f4f4f4" emissive="#ffd9a0" emissiveIntensity={0.25} /></mesh>
        </group>) })()}
      {(() => { const n = NIGHTSTANDS[1], cy = (n.y1 + n.y2) / 2, cx = (n.x1 + n.x2) / 2; return (
        <group position={[wx(cx), 0.46, wz(cy)]}>
          <mesh position={[0, 0.07, 0]}><cylinderGeometry args={[0.06, 0.055, 0.14, 20]} /><meshStandardMaterial color="#1f1f1f" /></mesh>
          <mesh position={[0, 0.22, 0]}><sphereGeometry args={[0.1, 14, 10]} /><meshStandardMaterial color="#3f6b35" roughness={0.9} /></mesh>
        </group>) })()}
    </group>
  )
}

// ── Built-in mudroom unit along the 204 wall (like the reference photo) ──
// Front faces −x (into the bedroom); bays run along plan y.
function Mudroom() {
  const { x1, x2, y1, y2, h, bays } = MUDROOM
  const green = '#5f6a4e', greenDark = '#525c43', walnut = '#7a5a3f', wicker = '#a7844f', brass = '#b8913f'
  const B = (a, b, c, d, h0, h1, color, k, rough = 0.7) => (
    <mesh key={k} position={[wx((a + b) / 2), (h0 + h1) / 2, wz((c + d) / 2)]} castShadow receiveShadow>
      <boxGeometry args={[b - a, h1 - h0, d - c]} />
      <meshStandardMaterial color={color} roughness={rough} />
    </mesh>
  )
  const T = 0.03, BENCH = 0.45, TOP0 = 1.55
  const bayW = (y2 - y1 - 2 * T - (bays - 1) * T) / bays
  const bay = i => { const a = y1 + T + i * (bayW + T); return [a, a + bayW] }
  const parts = []
  // carcass: sides, back, kick, crown
  parts.push(B(x1, x2, y1, y1 + T, 0, h, green, 'sL'), B(x1, x2, y2 - T, y2, 0, h, green, 'sR'))
  parts.push(B(x2 - 0.02, x2, y1, y2, 0, h, greenDark, 'back'))
  parts.push(B(x1 + 0.03, x2, y1, y2, 0, 0.06, greenDark, 'kick'))
  parts.push(B(x1 - 0.015, x2, y1 - 0.01, y2 + 0.01, h - 0.03, h, green, 'crown'))
  for (let i = 0; i < bays; i++) {
    const [a, b] = bay(i)
    // lower cubby: basket
    parts.push(B(x1 + 0.05, x1 + 0.37, a + 0.04, b - 0.04, 0.07, 0.38, wicker, `bk${i}`, 1))
    parts.push(B(x1 + 0.049, x1 + 0.051, (a + b) / 2 - 0.05, (a + b) / 2 + 0.05, 0.31, 0.34, '#5a4528', `bh${i}`))
    // hooks on the back of each open bay
    ;[0.3, 0.7].forEach((f, k) => parts.push(B(x2 - 0.09, x2 - 0.02, a + bayW * f - 0.01, a + bayW * f + 0.01, 1.36, 1.38, '#2b2b2b', `hk${i}${k}`)))
    // upper shaker door: slab + raised frame + brass knob
    parts.push(B(x1, x1 + 0.02, a + 0.003, b - 0.003, TOP0 + 0.03, h - 0.035, greenDark, `dr${i}`))
    ;[[a + 0.003, a + 0.06], [b - 0.06, b - 0.003]].forEach(([c, d], k) => parts.push(B(x1 - 0.006, x1, c, d, TOP0 + 0.03, h - 0.035, green, `fv${i}${k}`)))
    ;[[TOP0 + 0.03, TOP0 + 0.09], [h - 0.095, h - 0.035]].forEach(([p, q], k) => parts.push(B(x1 - 0.006, x1, a + 0.003, b - 0.003, p, q, green, `fh${i}${k}`)))
    parts.push(
      <mesh key={`kn${i}`} position={[wx(x1 - 0.02), TOP0 + 0.13, wz(i % 2 ? a + 0.09 : b - 0.09)]}>
        <sphereGeometry args={[0.014, 12, 10]} /><meshStandardMaterial color={brass} metalness={0.7} roughness={0.35} />
      </mesh>)
  }
  // dividers between bays (cubbies + open lockers)
  for (let i = 1; i < bays; i++) {
    const a = bay(i)[0] - T
    parts.push(B(x1, x2, a, a + T, 0.06, BENCH, green, `dl${i}`))
    parts.push(B(x1 + 0.05, x2, a, a + T, BENCH + 0.04, TOP0, green, `du${i}`))
  }
  // walnut bench top, shelf under the upper cabinets, upper cabinet body
  parts.push(B(x1 - 0.02, x2, y1 + T, y2 - T, BENCH, BENCH + 0.04, walnut, 'bench', 0.6))
  parts.push(B(x1, x2, y1, y2, TOP0, TOP0 + 0.03, green, 'shelf'))
  parts.push(B(x1 + 0.02, x2, y1 + T, y2 - T, TOP0 + 0.03, h - 0.03, greenDark, 'upper'))
  // decor: vase with greenery (first bay), leather backpack on a hook (last bay)
  const [a0, b0] = bay(0), [aN, bN] = bay(bays - 1)
  parts.push(
    <group key="vase" position={[wx(x1 + 0.2), BENCH + 0.04, wz((a0 + b0) / 2 - 0.08)]}>
      <mesh position={[0, 0.12, 0]}><cylinderGeometry args={[0.07, 0.08, 0.24, 18]} /><meshStandardMaterial color="#b9b3a6" roughness={1} /></mesh>
      <mesh position={[0, 0.38, 0]}><sphereGeometry args={[0.15, 12, 10]} /><meshStandardMaterial color="#6f7f55" roughness={1} /></mesh>
    </group>,
    B(x2 - 0.2, x2 - 0.04, aN + bayW * 0.7 - 0.15, aN + bayW * 0.7 + 0.15, 0.95, 1.38, '#7b4f2c', 'pack', 0.9),
  )
  return <group>{parts}</group>
}

// ── Kitchen: L-shape like the reference photo (sage raised-panel fronts, oak top,
// white subway backsplash, brass handles, glass-front uppers, under-cabinet light) ──
const SAGE = '#9aa97f', SAGE_D = '#8c9b72', OAK_TOP = '#c8975e', BRASS = '#a9813f'
function KBox({ x1, x2, y1, y2, h0, h1, color, emissive, opacity = 1, rough = 0.7 }) {
  return (
    <mesh position={[wx((x1 + x2) / 2), (h0 + h1) / 2, wz((y1 + y2) / 2)]} castShadow={opacity === 1} receiveShadow>
      <boxGeometry args={[Math.abs(x2 - x1), h1 - h0, Math.abs(y2 - y1)]} />
      <meshStandardMaterial color={color} roughness={rough} clippingPlanes={CLIP} clipShadows
        transparent={opacity < 1} opacity={opacity} emissive={emissive || '#000'} emissiveIntensity={emissive ? 0.8 : 0} />
    </mesh>
  )
}
// A box on a front plane: axis 'x' → plane is x = p, run along y; dir = side it faces (±1).
const onPlane = (axis, p, dir, n0, n1, a, b, h0, h1, props) => {
  const q0 = p + dir * n0, q1 = p + dir * n1
  const [m0, m1] = [Math.min(q0, q1), Math.max(q0, q1)]
  return axis === 'x'
    ? <KBox x1={m0} x2={m1} y1={a} y2={b} h0={h0} h1={h1} {...props} />
    : <KBox x1={a} x2={b} y1={m0} y2={m1} h0={h0} h1={h1} {...props} />
}
// One front: 'door' | 'drawers' | 'glass' | 'oven'; handleTop = handle near the top edge.
function Front({ axis, p, dir, a, b, h0, h1, kind = 'door', handleTop = true }) {
  const g = 0.003, F = 0.055, parts = []
  const panel = (c, d, e, f, key, handle) => {
    parts.push(<group key={key}>
      {onPlane(axis, p, dir, 0, 0.02, c + g, d - g, e + g, f - g, { color: SAGE_D })}
      {onPlane(axis, p, dir, 0.02, 0.027, c + g, c + g + F, e + g, f - g, { color: SAGE })}
      {onPlane(axis, p, dir, 0.02, 0.027, d - g - F, d - g, e + g, f - g, { color: SAGE })}
      {onPlane(axis, p, dir, 0.02, 0.027, c + g, d - g, e + g, e + g + F, { color: SAGE })}
      {onPlane(axis, p, dir, 0.02, 0.027, c + g, d - g, f - g - F, f - g, { color: SAGE })}
      {handle && onPlane(axis, p, dir, 0.027, 0.045, (c + d) / 2 - 0.05, (c + d) / 2 + 0.05, handle - 0.012, handle + 0.012, { color: BRASS, rough: 0.35 })}
    </group>)
  }
  if (kind === 'door') panel(a, b, h0, h1, 'd', handleTop ? h1 - 0.09 : h0 + 0.09)
  if (kind === 'drawers') {
    const hs = [h0, h0 + (h1 - h0) * 0.42, h0 + (h1 - h0) * 0.74, h1]
    for (let i = 0; i < 3; i++) panel(a, b, hs[i], hs[i + 1], `dr${i}`, (hs[i] + hs[i + 1]) / 2 + 0.03)
  }
  if (kind === 'glass') {
    parts.push(<group key="gl">
      {onPlane(axis, p, dir, 0.005, 0.01, a + g, b - g, h0 + g, h1 - g, { color: '#e8c48f', emissive: '#a0703a', opacity: 0.55 })}
      {onPlane(axis, p, dir, 0, 0.022, a + g, a + g + F, h0 + g, h1 - g, { color: SAGE })}
      {onPlane(axis, p, dir, 0, 0.022, b - g - F, b - g, h0 + g, h1 - g, { color: SAGE })}
      {onPlane(axis, p, dir, 0, 0.022, a + g, b - g, h0 + g, h0 + g + F, { color: SAGE })}
      {onPlane(axis, p, dir, 0, 0.022, a + g, b - g, h1 - g - F, h1 - g, { color: SAGE })}
      {onPlane(axis, p, dir, 0, 0.02, (a + b) / 2 - 0.012, (a + b) / 2 + 0.012, h0, h1, { color: SAGE })}
      {[1, 2].map(k => onPlane(axis, p, dir, 0, 0.02, a, b, h0 + (h1 - h0) * k / 3 - 0.012, h0 + (h1 - h0) * k / 3 + 0.012, { color: SAGE }))}
      {onPlane(axis, p, dir, 0.022, 0.04, (a + b) / 2 + 0.03, (a + b) / 2 + 0.05, h0 + 0.06, h0 + 0.09, { color: BRASS, rough: 0.35 })}
    </group>)
  }
  if (kind === 'oven') {
    parts.push(<group key="ov">
      {onPlane(axis, p, dir, 0, 0.02, a + g, b - g, h0 + g, h1 - g, { color: '#1e1f22', rough: 0.3 })}
      {onPlane(axis, p, dir, 0.02, 0.023, a + 0.05, b - 0.05, h0 + 0.06, h1 - 0.14, { color: '#2d3036', rough: 0.15 })}
      {onPlane(axis, p, dir, 0, 0.022, a + g, b - g, h1 - 0.1, h1 - g, { color: '#b9bcc0', rough: 0.3 })}
      {onPlane(axis, p, dir, 0.03, 0.045, a + 0.06, b - 0.06, h1 - 0.135, h1 - 0.115, { color: '#c9ccd0', rough: 0.3 })}
    </group>)
  }
  return <group>{parts}</group>
}

function Kitchen() {
  const { cornerX: cx, cornerY: cy, endY, endX, depth: D, upperD: UD, top: TOP, upper0: U0, upper1: U1, tallW, tallH } = KITCHEN
  const fxA = cx - D + 0.02, fyB = cy + D - 0.02            // front planes (behind the 2 cm fronts)
  const baseEndA = endY - tallW                              // leg A base run ends at the tall unit
  const uxA = cx - UD, uyB = cy + UD                         // upper front planes
  const SH_H = 1.55, SH0 = 0.95                               // leg B open shelf: height, start (roof ≥ 1.65 there)
  return (
    <group>
      {/* carcasses + recessed plinths */}
      <KBox x1={fxA} x2={cx} y1={cy} y2={baseEndA} h0={0.1} h1={TOP - 0.04} color={SAGE} />
      <KBox x1={fxA + 0.06} x2={cx} y1={cy} y2={baseEndA} h0={0} h1={0.1} color="#6f7a5a" />
      <KBox x1={endX} x2={fxA} y1={cy} y2={fyB} h0={0.1} h1={TOP - 0.04} color={SAGE} />
      <KBox x1={endX} x2={fxA} y1={cy} y2={fyB - 0.06} h0={0} h1={0.1} color="#6f7a5a" />
      {/* oak worktops (2 cm overhang) */}
      <KBox x1={fxA - 0.04} x2={cx} y1={cy} y2={baseEndA} h0={TOP - 0.04} h1={TOP} color={OAK_TOP} rough={0.55} />
      <KBox x1={endX} x2={fxA - 0.04} y1={cy} y2={fyB + 0.04} h0={TOP - 0.04} h1={TOP} color={OAK_TOP} rough={0.55} />
      {/* base fronts — leg A (faces −x), leg B (faces +y) */}
      <Front axis="x" p={fxA} dir={-1} a={cy + D} b={cy + D + 0.5} h0={0.1} h1={TOP - 0.04} />
      <Front axis="x" p={fxA} dir={-1} a={cy + D + 0.5} b={cy + D + 1.1} h0={0.1} h1={TOP - 0.04} kind="oven" />
      <Front axis="x" p={fxA} dir={-1} a={cy + D + 1.1} b={baseEndA} h0={0.1} h1={TOP - 0.04} kind="drawers" />
      {[[endX, endX + 0.6], [endX + 0.6, endX + 1.2], [endX + 1.2, endX + 1.8]].map(([a, b]) =>
        <Front key={a} axis="y" p={fyB} dir={1} a={a} b={b} h0={0.1} h1={TOP - 0.04} />)}
      <Front axis="y" p={fyB} dir={1} a={endX + 1.8} b={fxA} h0={0.1} h1={TOP - 0.04} kind="drawers" />
      {/* hob over the oven, sink + tap on leg B */}
      <KBox x1={fxA + 0.03} x2={cx - 0.05} y1={cy + D + 0.52} y2={cy + D + 1.08} h0={TOP} h1={TOP + 0.006} color="#111" rough={0.15} />
      <KBox x1={endX + 1.25} x2={endX + 1.75} y1={cy + 0.1} y2={fyB - 0.04} h0={TOP} h1={TOP + 0.004} color="#2a2b2e" rough={0.4} />
      <KBox x1={endX + 1.48} x2={endX + 1.52} y1={cy + 0.05} y2={cy + 0.09} h0={TOP} h1={TOP + 0.32} color="#1d1d1d" rough={0.3} />
      <KBox x1={endX + 1.48} x2={endX + 1.52} y1={cy + 0.05} y2={cy + 0.25} h0={TOP + 0.3} h1={TOP + 0.33} color="#1d1d1d" rough={0.3} />
      {/* white subway-tile backsplash (tile courses as fine grooves) */}
      <KBox x1={cx - 0.006} x2={cx} y1={cy} y2={baseEndA} h0={TOP} h1={U0} color="#f4f2ee" rough={0.35} />
      <KBox x1={endX} x2={cx} y1={cy} y2={cy + 0.006} h0={TOP} h1={SH_H} color="#f4f2ee" rough={0.35} />
      {[1, 2, 3, 4, 5, 6, 7].map(k => {
        const h = TOP + (U0 - TOP) * k / 8
        return <group key={k}>
          <KBox x1={cx - 0.008} x2={cx - 0.006} y1={cy} y2={baseEndA} h0={h - 0.002} h1={h + 0.002} color="#d9d6cf" />
          <KBox x1={endX} x2={cx} y1={cy + 0.006} y2={cy + 0.008} h0={h - 0.002} h1={h + 0.002} color="#d9d6cf" />
        </group>
      })}
      {/* uppers + crown + under-cabinet light */}
      <KBox x1={uxA + 0.02} x2={cx} y1={cy} y2={baseEndA} h0={U0} h1={U1} color={SAGE} />
      <KBox x1={uxA - 0.03} x2={cx} y1={cy} y2={baseEndA} h0={U1 - 0.04} h1={U1} color={SAGE} />
      <KBox x1={uxA + 0.03} x2={uxA + 0.06} y1={cy + 0.4} y2={baseEndA - 0.05} h0={U0 - 0.01} h1={U0} color="#fff3d6" emissive="#ffd9a0" />
      <Front axis="x" p={uxA + 0.02} dir={-1} a={cy + UD} b={cy + UD + 0.5} h0={U0} h1={U1 - 0.04} kind="glass" />
      <Front axis="x" p={uxA + 0.02} dir={-1} a={cy + UD + 0.5} b={cy + UD + 1.05} h0={U0} h1={U1 - 0.04} handleTop={false} />
      <Front axis="x" p={uxA + 0.02} dir={-1} a={cy + UD + 1.05} b={baseEndA} h0={U0} h1={U1 - 0.04} handleTop={false} />
      {/* leg B (525 wall): open oak shelf on black brackets instead of upper cabinets (photo 2) */}
      <KBox x1={SH0} x2={uxA} y1={cy + 0.006} y2={cy + 0.26} h0={SH_H} h1={SH_H + 0.035} color="#c9a074" rough={0.6} />
      {[SH0 + 0.25, (SH0 + uxA) / 2, uxA - 0.25].map(x => <group key={x}>
        <KBox x1={x - 0.015} x2={x + 0.015} y1={cy + 0.006} y2={cy + 0.03} h0={SH_H - 0.2} h1={SH_H} color="#1d1d1d" />
        <KBox x1={x - 0.015} x2={x + 0.015} y1={cy + 0.006} y2={cy + 0.2} h0={SH_H - 0.03} h1={SH_H} color="#1d1d1d" />
      </group>)}
      {/* shelf props: jars, a woven plate */}
      {[0.35, 0.47, 0.56].map((o, i) => (
        <mesh key={o} position={[wx(SH0 + o), SH_H + 0.035 + 0.06 + i * 0.01, wz(cy + 0.12)]}>
          <cylinderGeometry args={[0.035, 0.035, 0.12 + i * 0.02, 14]} /><meshStandardMaterial color={['#b58a5a', '#d8cfc0', '#8c6a46'][i]} />
        </mesh>
      ))}
      <mesh position={[wx(SH0 + 0.15), SH_H + 0.035 + 0.13, wz(cy + 0.04)]} rotation={[Math.PI / 2 - 0.15, 0, 0]}>
        <cylinderGeometry args={[0.13, 0.13, 0.015, 24]} /><meshStandardMaterial color="#9b7b55" roughness={1} />
      </mesh>
      {/* stepped open shelves under the slope at the end of leg B (cut by the roof) */}
      <KBox x1={endX - 0.02} x2={endX} y1={cy} y2={fyB} h0={0} h1={TOP - 0.04} color={SAGE} />
      {[0.02, 0.32, 0.6].map(h => (
        <KBox key={h} x1={0} x2={endX - 0.02} y1={cy} y2={fyB} h0={h} h1={h + 0.025} color="#c9a074" rough={0.6} />
      ))}
      {[0.08, 0.16].map(o => (
        <mesh key={o} position={[wx(endX - 0.12), 0.345 + 0.05, wz(cy + 0.2 + o * 2)]}>
          <cylinderGeometry args={[0.04, 0.035, 0.1, 14]} /><meshStandardMaterial color="#f2efe8" />
        </mesh>
      ))}
      <mesh position={[wx(endX - 0.2), 0.62 + 0.03, wz(cy + 0.32)]}>
        <cylinderGeometry args={[0.12, 0.12, 0.06, 24]} /><meshStandardMaterial color="#e9e4da" />
      </mesh>
      {/* tall unit at the end of leg A, with a built-in oven (dropped for the staircase: tallW 0) */}
      {tallW > 0 && <>
        <KBox x1={fxA} x2={cx} y1={baseEndA} y2={endY} h0={0} h1={tallH} color={SAGE} />
        <Front axis="x" p={fxA} dir={-1} a={baseEndA} b={endY} h0={0.1} h1={0.88} />
        <Front axis="x" p={fxA} dir={-1} a={baseEndA} b={endY} h0={0.9} h1={1.5} kind="oven" />
        <Front axis="x" p={fxA} dir={-1} a={baseEndA} b={endY} h0={1.52} h1={tallH - 0.02} handleTop={false} />
      </>}
      {/* a few props: herbs on the worktop */}
      {[0, 0.13, 0.26].map(o => <group key={o}>
        <KBox x1={cx - 0.3} x2={cx - 0.2} y1={cy + D + 1.12 + o} y2={cy + D + 1.22 + o} h0={TOP} h1={TOP + 0.1} color="#222" />
        <mesh position={[wx(cx - 0.25), TOP + 0.17, wz(cy + D + 1.17 + o)]}><sphereGeometry args={[0.07, 10, 8]} /><meshStandardMaterial color="#4f8a3a" roughness={1} /></mesh>
      </group>)}
    </group>
  )
}

// ── Corridor corner: floating walnut L-shelves with LED glow, slat panel, decor ──
function CornerShelf() {
  const { x0, y0, armX, armY, depth: d, t, levels } = CORNER_SHELF
  const wood = '#8a5a32', slat = '#9a6a3e'
  const box = (x1, x2, y1, y2, h0, h1, mat, k) => (
    <mesh key={k} position={[wx((x1 + x2) / 2), (h0 + h1) / 2, wz((y1 + y2) / 2)]} castShadow receiveShadow>
      <boxGeometry args={[x2 - x1, h1 - h0, y2 - y1]} />{mat}
    </mesh>
  )
  const woodM = <meshStandardMaterial color={wood} roughness={0.55} />
  const glow = <meshStandardMaterial color="#ffe2b0" emissive="#ffb35c" emissiveIntensity={1.6} />
  const white = <meshStandardMaterial color="#f1ede6" roughness={0.6} />
  const green = <meshStandardMaterial color="#3f6e35" roughness={0.9} />
  const parts = []
  // vertical slat panel on the 204 wall (corridor face), lit gaps
  parts.push(box(x0, x0 + 0.006, y0, y0 + armY + 0.1, 0, 2.45, <meshStandardMaterial color="#5a3a20" />, 'slback'))
  for (let y = y0 + 0.01; y < y0 + armY + 0.08; y += 0.05)
    parts.push(box(x0 + 0.006, x0 + 0.026, y, y + 0.03, 0, 2.45, <meshStandardMaterial color={slat} roughness={0.6} />, `sl${y.toFixed(2)}`))
  levels.forEach((h, i) => {
    const long = i % 2 === 0           // alternate which arm is longer, like the photo
    const ax = long ? armX : armX - 0.08, ay = long ? armY - 0.1 : armY
    parts.push(box(x0 + 0.026, x0 + 0.026 + d, y0, y0 + ay, h - t, h, woodM, `a${i}`))   // arm along the 204 wall
    parts.push(box(x0 + 0.026, x0 + ax, y0, y0 + d, h - t, h, woodM, `b${i}`))           // arm along the end wall
    parts.push(box(x0 + 0.05, x0 + 0.03 + d, y0 + 0.02, y0 + ay - 0.02, h - t - 0.006, h - t, glow, `la${i}`))
    parts.push(box(x0 + 0.05, x0 + ax - 0.02, y0 + 0.02, y0 + d - 0.02, h - t - 0.006, h - t, glow, `lb${i}`))
  })
  // decor (per shelf): plant, donut vase, lantern, books, vase, flowers
  const at = (i, dx, dy) => [wx(x0 + 0.026 + dx), levels[i], wz(y0 + dy)]
  parts.push(<group key="p0" position={at(5, 0.13, 0.15)}>
    <mesh position={[0, 0.07, 0]}><cylinderGeometry args={[0.06, 0.05, 0.14, 16]} />{white}</mesh>
    <mesh position={[0, 0.2, 0]}><sphereGeometry args={[0.12, 12, 10]} />{green}</mesh>
    {[0, 1, 2, 3, 4, 5, 6].map(k => <mesh key={k} position={[0.1 + (k % 2) * 0.02, 0.1 - k * 0.09, 0.08]}><sphereGeometry args={[0.04 - k * 0.003, 8, 6]} />{green}</mesh>)}
  </group>)
  parts.push(<group key="l0" position={at(5, 0.12, 0.42)}>
    <mesh position={[0, 0.1, 0]}><boxGeometry args={[0.1, 0.2, 0.1]} /><meshStandardMaterial color="#d9a45c" emissive="#ffb35c" emissiveIntensity={1.2} /></mesh>
  </group>)
  parts.push(<group key="v1" position={at(4, 0.12, 0.3)}>
    <mesh position={[0, 0.1, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.065, 0.035, 12, 24]} />{white}</mesh>
  </group>)
  parts.push(<group key="p1" position={at(4, 0.12, 0.08)}>
    <mesh position={[0, 0.05, 0]}><cylinderGeometry args={[0.05, 0.045, 0.1, 14]} />{white}</mesh>
    <mesh position={[0, 0.15, 0]}><sphereGeometry args={[0.08, 10, 8]} />{green}</mesh>
  </group>)
  parts.push(<group key="bk" position={at(3, 0.12, 0.42)}>
    {[0, 1, 2, 3, 4].map(k => <mesh key={k} position={[0, 0.02 + k * 0.035, 0]}><boxGeometry args={[0.17, 0.03, 0.24]} />
      <meshStandardMaterial color={k % 2 ? '#3b2a1e' : '#5a4030'} /></mesh>)}
  </group>)
  parts.push(<group key="l1" position={at(3, 0.12, 0.12)}>
    <mesh position={[0, 0.09, 0]}><boxGeometry args={[0.09, 0.18, 0.09]} /><meshStandardMaterial color="#d9a45c" emissive="#ffb35c" emissiveIntensity={1.2} /></mesh>
  </group>)
  parts.push(<group key="v2" position={at(2, 0.12, 0.25)}>
    <mesh position={[0, 0.09, 0]}><sphereGeometry args={[0.07, 14, 12]} />{white}</mesh>
  </group>)
  parts.push(<group key="hp" position={at(2, 0.18, 0.5)}>
    <mesh position={[0, 0.05, 0]}><cylinderGeometry args={[0.06, 0.05, 0.1, 14]} /><meshStandardMaterial color="#6b6b6b" /></mesh>
    {[0, 1, 2, 3, 4, 5, 6, 7].map(k => <mesh key={k} position={[(k % 2 ? 0.03 : -0.03), 0.08 - k * 0.08, (k % 3) * 0.02]}><sphereGeometry args={[0.045 - k * 0.003, 8, 6]} />{green}</mesh>)}
  </group>)
  parts.push(<group key="p2" position={at(1, 0.12, 0.15)}>
    <mesh position={[0, 0.06, 0]}><cylinderGeometry args={[0.055, 0.05, 0.12, 14]} />{white}</mesh>
    <mesh position={[0, 0.18, 0]}><sphereGeometry args={[0.09, 10, 8]} />{green}</mesh>
  </group>)
  parts.push(<group key="v3" position={at(0, 0.12, 0.25)}>
    <mesh position={[0, 0.09, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.07, 0.04, 12, 24]} />{white}</mesh>
    <mesh position={[0, 0.22, 0]}><sphereGeometry args={[0.07, 10, 8]} /><meshStandardMaterial color="#f5efe2" roughness={1} /></mesh>
  </group>)
  return (
    <group>
      {parts}
      <pointLight position={[wx(x0 + 0.25), 1.3, wz(y0 + 0.3)]} color="#ffb35c" intensity={1.5} distance={2.5} decay={1.5} />
    </group>
  )
}

// ── Living room: leather sofa set like the reference photo ──
function LivingRoom() {
  const { sofa, rug, table, chairs, side, lamp } = LIVING
  const leather = '#a5612f', leatherD = '#8a4f25', wood = '#c08a55', cream = '#ece6da'
  const M = (c, r = 0.7, extra = {}) => <meshStandardMaterial color={c} roughness={r} {...extra} />
  const box = (x1, x2, y1, y2, h0, h1, c, k, r) => (
    <mesh key={k} position={[wx((x1 + x2) / 2), (h0 + h1) / 2, wz((y1 + y2) / 2)]} castShadow receiveShadow>
      <boxGeometry args={[x2 - x1, h1 - h0, y2 - y1]} />{M(c, r)}
    </mesh>
  )
  const { x1, x2, y1, y2 } = sofa          // seat faces −x (into the room), back at x2
  const seatN = 3, sw = (y2 - y1 - 0.24) / seatN
  return (
    <group>
      {/* rug */}
      {box(rug.x1, rug.x2, rug.y1, rug.y2, 0, 0.012, '#c9ccc8', 'rug', 1)}
      {box(rug.x1 + 0.12, rug.x2 - 0.12, rug.y1 + 0.12, rug.y2 - 0.12, 0.012, 0.014, '#b9bdb9', 'rug2', 1)}
      {/* sofa: legs, base, back, arms, tufted seat cushions, two green pillows + throw */}
      {[[x1 + 0.08, y1 + 0.08], [x1 + 0.08, y2 - 0.08], [x2 - 0.08, y1 + 0.08], [x2 - 0.08, y2 - 0.08]].map(([x, y], i) =>
        box(x - 0.02, x + 0.02, y - 0.02, y + 0.02, 0, 0.15, '#2a2018', `sl${i}`))}
      {box(x1, x2, y1, y2, 0.15, 0.32, leatherD, 'sbase', 0.5)}
      {box(x2 - 0.2, x2, y1, y2, 0.32, 0.8, leather, 'sback', 0.45)}
      {box(x1, x2, y1, y1 + 0.12, 0.32, 0.6, leather, 'sarmL', 0.45)}
      {box(x1, x2, y2 - 0.12, y2, 0.32, 0.6, leather, 'sarmR', 0.45)}
      {Array.from({ length: seatN }, (_, i) => box(x1 + 0.02, x2 - 0.2, y1 + 0.12 + i * sw + 0.005, y1 + 0.12 + (i + 1) * sw - 0.005, 0.32, 0.45, leather, `sc${i}`, 0.45))}
      {[[y1 + 0.35, '#3e5a45', 0.3], [y2 - 0.4, '#3e5a45', -0.3], [y2 - 0.75, '#5d7a62', -0.2]].map(([y, c, r], i) => (
        <mesh key={`pl${i}`} position={[wx(x2 - 0.28), 0.6, wz(y)]} rotation={[r, 0, -0.25]} castShadow>
          <boxGeometry args={[0.13, 0.4, 0.4]} />{M(c, 0.95)}
        </mesh>))}
      {box(x2 - 0.24, x2 - 0.02, y1 + 0.55, y1 + 1.0, 0.8, 0.83, '#f3f0ea', 'throw', 1)}
      {/* coffee table: round slatted drum + plant */}
      <mesh position={[wx(table.x), 0.21, wz(table.y)]} castShadow receiveShadow>
        <cylinderGeometry args={[table.r, table.r, 0.42, 28]} />{M(wood, 0.6)}
      </mesh>
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2
        return <mesh key={`ts${i}`} position={[wx(table.x) + Math.cos(a) * (table.r + 0.004), 0.21, wz(table.y) + Math.sin(a) * (table.r + 0.004)]}>
          <boxGeometry args={[0.01, 0.4, 0.01]} />{M('#9a6b3e')}
        </mesh>
      })}
      <mesh position={[wx(table.x), 0.47, wz(table.y)]}><cylinderGeometry args={[0.07, 0.06, 0.1, 14]} />{M('#efe9df')}</mesh>
      {[[0, 0], [0.09, 0.05], [-0.08, 0.07], [0.04, -0.09], [0.14, -0.04]].map(([dx, dz], i) => (
        <mesh key={`tp${i}`} position={[wx(table.x) + dx, 0.58 - Math.abs(dx) * 0.6, wz(table.y) + dz]}><sphereGeometry args={[0.07, 8, 6]} />{M('#3f6e35', 0.9)}</mesh>))}
      {/* armchairs: wood frame, cream cushions, facing the sofa (+x) */}
      {chairs.map((c, i) => (
        <group key={`ch${i}`} position={[wx(c.x), 0, wz(c.y)]} rotation={[0, -c.rot, 0]}>
          {[[-0.3, -0.3], [-0.3, 0.3], [0.3, -0.3], [0.3, 0.3]].map(([dx, dz], k) => (
            <mesh key={k} position={[dx, 0.2, dz]} castShadow><boxGeometry args={[0.04, 0.4, 0.04]} />{M(wood, 0.6)}</mesh>))}
          {[-0.33, 0.33].map(dz => <mesh key={dz} position={[0, 0.55, dz]} castShadow><boxGeometry args={[0.66, 0.04, 0.05]} />{M(wood, 0.6)}</mesh>)}
          <mesh position={[0.02, 0.33, 0]} castShadow><boxGeometry args={[0.62, 0.12, 0.6]} />{M(cream, 0.95)}</mesh>
          <mesh position={[-0.3, 0.62, 0]} rotation={[0, 0, -0.25]} castShadow><boxGeometry args={[0.1, 0.55, 0.6]} />{M(cream, 0.95)}</mesh>
          <mesh position={[-0.2, 0.52, 0]} rotation={[0, 0, -0.25]}><boxGeometry args={[0.1, 0.25, 0.32]} />{M('#c79f6b', 0.95)}</mesh>
        </group>
      ))}
      {/* side table + table lamp, basket */}
      <mesh position={[wx(side.x), 0.28, wz(side.y)]} castShadow><cylinderGeometry args={[side.r, side.r, 0.03, 24]} />{M(wood, 0.6)}</mesh>
      <mesh position={[wx(side.x), 0.14, wz(side.y)]}><cylinderGeometry args={[0.025, 0.025, 0.28, 10]} />{M('#2a2018')}</mesh>
      <mesh position={[wx(side.x), 0.38, wz(side.y)]}><sphereGeometry args={[0.09, 16, 12]} />{M('#1e1e1e', 0.4)}</mesh>
      <mesh position={[wx(side.x), 0.53, wz(side.y)]}><cylinderGeometry args={[0.1, 0.16, 0.16, 20, 1, true]} />{M('#fbf3e4', 0.9, { emissive: '#ffcf8a', emissiveIntensity: 0.6, side: THREE.DoubleSide })}</mesh>
      <mesh position={[wx(side.x - 0.45), 0.13, wz(side.y - 0.05)]} castShadow><cylinderGeometry args={[0.17, 0.15, 0.26, 18]} />{M('#b08a5a', 1)}</mesh>
      {/* tripod floor lamp + floor plant */}
      {[0, 2.1, 4.2].map(a => (
        <mesh key={a} position={[wx(lamp.x) + Math.cos(a) * 0.1, 0.65, wz(lamp.y) + Math.sin(a) * 0.1]} rotation={[Math.sin(a) * 0.15, 0, -Math.cos(a) * 0.15]}>
          <cylinderGeometry args={[0.012, 0.012, 1.3, 8]} />{M(wood, 0.6)}
        </mesh>))}
      <mesh position={[wx(lamp.x), 1.38, wz(lamp.y)]}><cylinderGeometry args={[0.17, 0.19, 0.28, 24, 1, true]} />{M('#fbf3e4', 0.9, { emissive: '#ffcf8a', emissiveIntensity: 0.6, side: THREE.DoubleSide })}</mesh>
      <pointLight position={[wx(lamp.x), 1.3, wz(lamp.y)]} color="#ffcf8a" intensity={1.2} distance={3} decay={1.5} />
      <mesh position={[wx(lamp.x - 0.55), 0.15, wz(lamp.y + 0.05)]}><cylinderGeometry args={[0.15, 0.12, 0.3, 16]} />{M('#d9d3c7')}</mesh>
      {[[0, 0.5, 0], [0.12, 0.45, 0.1], [-0.1, 0.55, -0.08], [0.05, 0.68, -0.05], [-0.08, 0.42, 0.12]].map(([dx, h, dz], i) => (
        <mesh key={`fp${i}`} position={[wx(lamp.x - 0.55) + dx, h, wz(lamp.y + 0.05) + dz]}><sphereGeometry args={[0.13, 8, 6]} />{M('#3f6e35', 0.9)}</mesh>))}
    </group>
  )
}

// ── Bathroom fit-out like the reference photo ──
function Bathroom() {
  const { wc, vanity: v, showerY: sy, glassX2 } = BATH
  const M = (c, r = 0.7, extra = {}) => <meshStandardMaterial color={c} roughness={r} {...extra} />
  const box = (x1, x2, y1, y2, h0, h1, mat, k) => (
    <mesh key={k} position={[wx((x1 + x2) / 2), (h0 + h1) / 2, wz((y1 + y2) / 2)]} castShadow receiveShadow>
      <boxGeometry args={[x2 - x1, h1 - h0, y2 - y1]} />{mat}
    </mesh>
  )
  const tile = M('#7d7a55', 0.35), black = M('#1b1b1b', 0.4), oak = M('#8a5a32', 0.6), stone = M('#d8cbb3', 0.8)
  const glow = M('#ffe2b0', 0.5, { emissive: '#ffb35c', emissiveIntensity: 1.4 })
  const parts = []
  // shower step
  // (floor: the house-wide SPC runs through the bathroom too, user 2026-12-17)
  parts.push(box(BOX_X1, BOX_X2, sy, BOX_Y2, 0.006, 0.03, M('#cfc4b2', 0.8), 'sfl'))
  // olive vertical tiles on the three shower walls (with joint lines)
  parts.push(box(BOX_X1, BOX_X2, BOX_Y2 - 0.008, BOX_Y2, 0, 2.3, tile, 'tB'))
  parts.push(box(BOX_X1, BOX_X1 + 0.008, sy, BOX_Y2, 0, 2.3, tile, 'tL'))
  parts.push(box(BOX_X2 - 0.008, BOX_X2, sy, BOX_Y2, 0, 2.3, tile, 'tR'))
  for (let x = BOX_X1 + 0.075; x < BOX_X2; x += 0.075)
    parts.push(box(x - 0.002, x + 0.002, BOX_Y2 - 0.01, BOX_Y2 - 0.008, 0, 2.3, M('#6a6747'), `tj${x.toFixed(2)}`))
  for (let h = 0.3; h < 2.3; h += 0.3)
    parts.push(box(BOX_X1, BOX_X2, BOX_Y2 - 0.01, BOX_Y2 - 0.008, h - 0.002, h + 0.002, M('#6a6747'), `th${h.toFixed(1)}`))
  // lit niche, LED cove at the top of the tiles
  parts.push(box(BOX_X1 + 0.6, BOX_X2 - 0.15, BOX_Y2 - 0.012, BOX_Y2 - 0.009, 1.05, 1.32, M('#5f5c40'), 'niche'))
  parts.push(box(BOX_X1 + 0.6, BOX_X2 - 0.15, BOX_Y2 - 0.03, BOX_Y2 - 0.012, 1.3, 1.32, glow, 'nicheL'))
  parts.push(box(BOX_X1, BOX_X2, BOX_Y2 - 0.04, BOX_Y2 - 0.01, 2.28, 2.3, glow, 'cove'))
  // rain shower: wall arm + head, mixer, hand shower bar
  const sx = BOX_X1 + 0.55
  parts.push(box(sx - 0.01, sx + 0.01, BOX_Y2 - 0.35, BOX_Y2 - 0.008, 2.12, 2.14, black, 'arm'))
  parts.push(<mesh key="head" position={[wx(sx), 2.1, wz(BOX_Y2 - 0.35)]}><cylinderGeometry args={[0.13, 0.13, 0.02, 24]} />{black}</mesh>)
  parts.push(<mesh key="mix" position={[wx(sx), 1.05, wz(BOX_Y2 - 0.02)]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.04, 0.04, 0.03, 16]} />{black}</mesh>)
  parts.push(box(sx + 0.18, sx + 0.2, BOX_Y2 - 0.03, BOX_Y2 - 0.01, 0.9, 1.6, black, 'bar'))
  // glass panel with black frame
  parts.push(box(BOX_X1, glassX2, sy - 0.006, sy + 0.006, 0.03, 2.1, M('#cfe3ea', 0.1, { transparent: true, opacity: 0.25 }), 'glass'))
  parts.push(box(BOX_X1, glassX2, sy - 0.01, sy + 0.01, 2.08, 2.1, black, 'gTop'))
  parts.push(box(glassX2 - 0.02, glassX2, sy - 0.01, sy + 0.01, 0.03, 2.1, black, 'gSide'))
  // wooden stool with a plant in the shower corner
  const st = [BOX_X2 - 0.25, BOX_Y2 - 0.25]
  parts.push(<mesh key="stool" position={[wx(st[0]), 0.45, wz(st[1])]} castShadow><cylinderGeometry args={[0.15, 0.15, 0.04, 20]} />{oak}</mesh>)
  ;[[-0.1, -0.1], [0.1, -0.1], [-0.1, 0.1], [0.1, 0.1]].forEach(([dx, dz], i) =>
    parts.push(box(st[0] + dx - 0.015, st[0] + dx + 0.015, st[1] + dz - 0.015, st[1] + dz + 0.015, 0.03, 0.44, oak, `sl${i}`)))
  parts.push(<mesh key="stp" position={[wx(st[0]), 0.56, wz(st[1])]}><sphereGeometry args={[0.09, 8, 6]} />{M('#4f7a3c', 0.9)}</mesh>)
  // wall-hung WC, black flush plate above
  const wy = (wc.y1 + wc.y2) / 2
  parts.push(box(wc.x1, wc.x1 + 0.12, wc.y1 + 0.02, wc.y2 - 0.02, 0.3, 0.48, M('#f4f3f0', 0.3), 'wcBack'))
  parts.push(<mesh key="wcBowl" position={[wx(wc.x1 + 0.32), 0.39, wz(wy)]} scale={[1.45, 0.55, 1]} castShadow>
    <sphereGeometry args={[0.18, 24, 16]} />{M('#f4f3f0', 0.3)}</mesh>)
  parts.push(<mesh key="wcLid" position={[wx(wc.x1 + 0.32), 0.45, wz(wy)]} scale={[1.45, 0.08, 1]}>
    <sphereGeometry args={[0.18, 24, 12]} />{M('#fafaf8', 0.3)}</mesh>)
  parts.push(box(wc.x1, wc.x1 + 0.012, wy - 0.12, wy + 0.12, 0.95, 1.12, black, 'flush'))
  // vanity: walnut drawer unit, open shelf, stone top, vessel basin, wall tap, oval LED mirror
  const vy = (v.y1 + v.y2) / 2
  parts.push(box(v.x1, v.x2, v.y1, v.y2, 0.5, 0.82, oak, 'vDr'))
  parts.push(box(v.x1, v.x2, v.y1, v.y2, 0.3, 0.32, oak, 'vSh'))
  parts.push(box(v.x1, v.x2 - 0.02, v.y1, v.y1 + 0.02, 0.3, 0.5, oak, 'vS1'))
  parts.push(box(v.x1, v.x2 - 0.02, v.y2 - 0.02, v.y2, 0.3, 0.5, oak, 'vS2'))
  parts.push(box(v.x1, v.x2 + 0.01, v.y1 - 0.01, v.y2 + 0.01, 0.82, 0.86, stone, 'vTop'))
  parts.push(<mesh key="basin" position={[wx(v.x1 + 0.25), 0.93, wz(vy)]} castShadow>
    <cylinderGeometry args={[0.2, 0.15, 0.14, 28]} />{M('#cdbd9f', 0.9)}</mesh>)
  parts.push(box(v.x1 + 0.008, v.x1 + 0.2, vy - 0.012, vy + 0.012, 1.1, 1.12, black, 'tap'))
  parts.push(<mesh key="mirror" position={[wx(v.x1 + 0.012), 1.62, wz(vy)]} scale={[1.8, 1, 1]} rotation={[0, 0, Math.PI / 2]}>
    <cylinderGeometry args={[0.24, 0.24, 0.012, 40]} />{M('#c9d2d6', 0.05, { metalness: 0.6 })}</mesh>)
  parts.push(<mesh key="mirrorGlow" position={[wx(v.x1 + 0.006), 1.62, wz(vy)]} scale={[1.8, 1, 1]} rotation={[0, 0, Math.PI / 2]}>
    <cylinderGeometry args={[0.26, 0.26, 0.004, 40]} />{glow}</mesh>)
  // jute rug, towel on a hook by the door
  parts.push(box(BOX_X1 + 0.6, BOX_X2 - 0.3, sy - 0.95, sy - 0.15, 0.006, 0.016, M('#a88458', 1), 'rug'))
  parts.push(box(BOX_X2 - 0.06, BOX_X2 - 0.01, BOX_DOOR_Y2 + 0.15, BOX_DOOR_Y2 + 0.5, 0.95, 1.55, M('#4f5a3a', 1), 'towel'))
  return (
    <group>
      {parts}
      <pointLight position={[wx((BOX_X1 + BOX_X2) / 2), 2.2, wz((BOX_Y1 + BOX_Y2) / 2)]} color="#ffd29a" intensity={2.5} distance={4} decay={1.4} />
    </group>
  )
}

// ── Interior door (BestImp G01 style, dark brown): frame lining + casings in the opening, leaf open 90°
// toward −x, hinged on the frame at d.hy. Leaf: 5 frosted strips between ~15 % stiles, lever handle + key. ──
function InteriorDoor({ d }) {
  const BROWN = '#4a3121', BROWN_D = '#3b2619', GLASS = '#e8ece8', STEEL = '#b9bcc0'
  const { x1, x2, y1, y2, leafW, leafH, hy } = d, F = DOOR_FRAME, CA = DOOR_CASING, T = DOOR_LEAF_T, H = DOOR_H
  const lx0 = x1 - leafW, lx1 = x1                     // leaf spans x (open), at y = hy
  const stile = leafW * 0.15, sh = 0.05                // strip inset, strip height
  const strips = [0.125, 0.32, 0.52, 0.72, 0.915].map(f => leafH * (1 - f))
  const free = lx0 + 0.06                              // handle near the free edge
  return (
    <group>
      {/* frame lining: two jambs + head, full wall depth */}
      <KBox x1={x1} x2={x2} y1={y1} y2={y1 + F} h0={0} h1={H} color={BROWN_D} rough={0.5} />
      <KBox x1={x1} x2={x2} y1={y2 - F} y2={y2} h0={0} h1={H} color={BROWN_D} rough={0.5} />
      <KBox x1={x1} x2={x2} y1={y1} y2={y2} h0={H - F} h1={H} color={BROWN_D} rough={0.5} />
      {/* casings on both wall faces */}
      {[[x1 - 0.012, x1], [x2, x2 + 0.012]].map(([a, b], i) => (
        <group key={i}>
          <KBox x1={a} x2={b} y1={y1 - CA + F} y2={y1 + F} h0={0} h1={H + CA - F} color={BROWN} rough={0.5} />
          <KBox x1={a} x2={b} y1={y2 - F} y2={y2 + CA - F} h0={0} h1={H + CA - F} color={BROWN} rough={0.5} />
          <KBox x1={a} x2={b} y1={y1 - CA + F} y2={y2 + CA - F} h0={H - F} h1={H + CA - F} color={BROWN} rough={0.5} />
        </group>))}
      {/* leaf, with the glass strips through it */}
      <KBox x1={lx0} x2={lx1} y1={hy - T / 2} y2={hy + T / 2} h0={0.01} h1={leafH} color={BROWN} rough={0.55} />
      {strips.map((h, i) => <KBox key={i} x1={lx0 + stile} x2={lx1 - stile} y1={hy - T / 2 - 0.002} y2={hy + T / 2 + 0.002}
        h0={h - sh / 2} h1={h + sh / 2} color={GLASS} rough={0.2} opacity={0.85} />)}
      {/* 3 hinges on the frame side */}
      {[0.2, leafH / 2, leafH - 0.2].map((h, i) => <KBox key={`h${i}`} x1={x1 - 0.008} x2={x1 + 0.004} y1={hy - 0.012} y2={hy + 0.012}
        h0={h - 0.05} h1={h + 0.05} color={STEEL} rough={0.3} />)}
      {/* lever handles + escutcheons on both faces, key below */}
      {[-1, 1].map(sd => (
        <group key={sd}>
          <KBox x1={free - 0.02} x2={free + 0.02} y1={hy + sd * T / 2} y2={hy + sd * (T / 2 + 0.008)} h0={0.92} h1={1.10} color={STEEL} rough={0.3} />
          <KBox x1={free - 0.005} x2={free + 0.12} y1={hy + sd * (T / 2 + 0.045)} y2={hy + sd * (T / 2 + 0.065)} h0={1.03} h1={1.05} color={STEEL} rough={0.3} />
          <KBox x1={free - 0.008} x2={free + 0.008} y1={hy + sd * T / 2} y2={hy + sd * (T / 2 + 0.05)} h0={1.03} h1={1.05} color={STEEL} rough={0.3} />
          <KBox x1={free - 0.006} x2={free + 0.006} y1={hy + sd * (T / 2 + 0.008)} y2={hy + sd * (T / 2 + 0.012)} h0={0.94} h1={0.97} color="#222" />
        </group>))}
    </group>
  )
}

// ── Pellet stove: BlauTech MS-SP-8, olive green body, black top cover, front faces the glass gable (+y) ──
function Stove() {
  const { x1, x2, y1, y2, h, w, flueH, flueD } = STOVE
  const OLIVE = '#59623f', BLACK = '#1c1c1c', xm = (x1 + x2) / 2, f = y2          // f = front face
  const COL = 0.085                                                                 // front side columns
  const dx0 = xm - 0.15, dx1 = xm + 0.15, dh0 = 0.44, dh1 = 0.84, FR = 0.035       // door + frame width
  return (
    <group>
      <KBox x1={x1 + 0.02} x2={x2 - 0.02} y1={y1 + 0.02} y2={f - 0.02} h0={0} h1={0.03} color={BLACK} />                 {/* plinth */}
      <KBox x1={x1} x2={x2} y1={y1} y2={f - 0.012} h0={0.03} h1={h - 0.02} color={OLIVE} rough={0.45} />                  {/* body */}
      <KBox x1={x1} x2={x1 + COL} y1={f - 0.012} y2={f} h0={0.03} h1={h - 0.02} color={OLIVE} rough={0.45} />             {/* side columns */}
      <KBox x1={x2 - COL} x2={x2} y1={f - 0.012} y2={f} h0={0.03} h1={h - 0.02} color={OLIVE} rough={0.45} />
      <KBox x1={x1 - 0.004} x2={x2 + 0.004} y1={y1 - 0.004} y2={f + 0.004} h0={h - 0.02} h1={h} color={BLACK} rough={0.4} /> {/* top cover */}
      <KBox x1={xm - 0.15} x2={xm + 0.15} y1={f - 0.013} y2={f - 0.008} h0={0.92} h1={1.02} color={BLACK} />              {/* hot-air grille */}
      {[0, 1, 2, 3, 4, 5].map(i => <KBox key={i} x1={xm - 0.145} x2={xm + 0.145} y1={f - 0.008} y2={f - 0.004}
        h0={0.93 + i * 0.015} h1={0.937 + i * 0.015} color="#3a3a3a" />)}
      <KBox x1={xm - 0.06} x2={xm + 0.06} y1={f - 0.012} y2={f - 0.009} h0={0.87} h1={0.885} color="#2b2b2b" />           {/* logo */}
      {/* door: black frame around dark glass, firebox with flame behind it */}
      <KBox x1={dx0} x2={dx1} y1={f - 0.012} y2={f - 0.006} h0={dh0} h1={dh1} color="#0d0d0d" />                         {/* firebox back */}
      <mesh position={[wx(xm), dh0 + 0.12, wz(f - 0.002)]} scale={[1, 1, 0.1]}><coneGeometry args={[0.035, 0.14, 10]} />
        <meshStandardMaterial color="#ff9a3c" emissive="#ff7a1a" emissiveIntensity={1.4} /></mesh>
      <KBox x1={xm - 0.05} x2={xm + 0.05} y1={f - 0.006} y2={f - 0.001} h0={dh0 + 0.04} h1={dh0 + 0.055} color="#552" emissive="#ff4a10" />
      <KBox x1={dx0 + FR} x2={dx1 - FR} y1={f + 0.008} y2={f + 0.011} h0={dh0 + FR} h1={dh1 - FR} color="#202020" opacity={0.45} rough={0.05} />
      <KBox x1={dx0} x2={dx1} y1={f - 0.006} y2={f + 0.014} h0={dh0} h1={dh0 + FR} color={BLACK} />
      <KBox x1={dx0} x2={dx1} y1={f - 0.006} y2={f + 0.014} h0={dh1 - FR} h1={dh1} color={BLACK} />
      <KBox x1={dx0} x2={dx0 + FR} y1={f - 0.006} y2={f + 0.014} h0={dh0} h1={dh1} color={BLACK} />
      <KBox x1={dx1 - FR} x2={dx1} y1={f - 0.006} y2={f + 0.014} h0={dh0} h1={dh1} color={BLACK} />
      <KBox x1={dx1 - 0.012} x2={dx1 - 0.004} y1={f + 0.014} y2={f + 0.026} h0={dh0 + 0.12} h1={dh1 - 0.12} color="#8a8a8a" rough={0.3} /> {/* handle */}
      {/* Ø80 flue: out the back, elbow, then straight down into the concrete base (led out under the floor) */}
      <Rod a={[wx(xm), flueH, wz(y1)]} b={[wx(xm), flueH, wz(y1 - 0.12)]} r={flueD / 2} color={BLACK} />
      <Rod a={[wx(xm), flueH + flueD / 2, wz(y1 - 0.12)]} b={[wx(xm), -SCREED, wz(y1 - 0.12)]} r={flueD / 2} color={BLACK} />
    </group>
  )
}

// ── Staircase: 16 open oak treads on two oak stringers per flight, open underneath (user, 2026-12-03);
// open side: oak slat screen floor to ceiling (reference photo, user 2026-12-17); no handrail ──
function Rod({ a, b, r = 0.022, color, clip = false }) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b)
  const dir = B.clone().sub(A), len = dir.length()
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize())
  return (
    <mesh position={A.clone().add(B).multiplyScalar(0.5)} quaternion={q} castShadow>
      <cylinderGeometry args={[r, r, len, 12]} /><meshStandardMaterial color={color} roughness={0.5} clippingPlanes={clip ? CLIP : null} />
    </mesh>
  )
}
function Stair() {
  const oak = '#b07a45', BOARD = 0.05, SD = 0.26, ST = 0.045   // tread, stringer depth/thickness
  const { px: X, py: Y, w, going: g, rise, startX, endY, nLow, nWind } = STAIR
  const { treads, stringers, level } = useMemo(() => {
    const treads = STAIR_TREADS.map(({ pts, top }) => ({
      top,
      board: new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(wx(x), -wz(y)))), { depth: BOARD, bevelEnabled: false }),
    }))
    // stringer = sloped plank in the flight's vertical plane, top edge through the treads' back-bottom corners,
    // cut level at the floor. Shape coords: (u along the flight in world units, h).
    const slope = rise / g
    const plank = (u0, h0, u1) => {           // top line passes (u0, h0), rises toward u1; floor cut where h = 0
      const dir = Math.sign(u1 - u0), uFloor = u0 - dir * h0 / slope, h1 = h0 + Math.abs(u1 - u0) * slope
      const pts = h0 - SD > 0
        ? [[u0, h0], [u1, h1], [u1, h1 - SD], [u0, h0 - SD]]
        : [[uFloor, 0], [u1, h1], [u1, h1 - SD], [uFloor + dir * SD / slope, 0]]
      return new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([u, h]) => new THREE.Vector2(u, h))), { depth: ST, bevelEnabled: false })
    }
    const lowTop = STAIR_TREADS[0].top - BOARD               // under tread 1's back edge (x = startX − g)
    const upTop = STAIR_TREADS[nLow + nWind].top - BOARD     // under the first upper tread's back edge (y = Y − g)
    const low = plank(wx(startX - g), lowTop, wx(X))
    const upFirst = upTop - slope * g                        // carried on to the winder edge y = Y
    const up = plank(-wz(Y), upFirst, -wz(endY))
    // open side round the winders (user, 2026-12-17): each flight's open stringer runs on until its top reaches
    // the underside of the first winder (hW), then a LEVEL board of the same 26 × 4.5 section carries on to the
    // corner, so the frame closes all round with one section and as much of it horizontal as possible.
    const hW = (nLow + 1) * rise - BOARD
    const lowOpen = plank(wx(startX - g), lowTop, wx(X - g))              // top reaches hW at x = X − g
    const dY = (nWind - 1) * g                                             // upper stringer: top hW at y = Y + dY
    const upOpen = plank(-wz(Y + dY), upFirst - slope * dY, -wz(endY))
    const level = [
      { x1: X - w, x2: X - g, y1: Y + w - ST, y2: Y + w },                // south edge
      { x1: X - w, x2: X - w + ST, y1: Y + dY, y2: Y + w - ST },          // west edge
    ].map(r => ({ ...r, h0: hW - SD, h1: hW }))
    return {
      treads, level,
      stringers: [
        { geo: low, pos: [0, 0, wz(Y)], rot: [0, 0, 0] },                       // wall side (bathroom)
        { geo: lowOpen, pos: [0, 0, wz(Y + w) - ST], rot: [0, 0, 0] },          // open side
        { geo: up, pos: [wx(X) - ST, 0, 0], rot: [0, Math.PI / 2, 0] },         // wall side (bathroom)
        { geo: upOpen, pos: [wx(X - w), 0, 0], rot: [0, Math.PI / 2, 0] },      // open side
      ],
    }
  }, [])
  return (
    <group>
      {treads.map((t, i) => (
        <mesh key={i} geometry={t.board} rotation={[-Math.PI / 2, 0, 0]} position={[0, t.top - BOARD, 0]} castShadow receiveShadow>
          <meshStandardMaterial color={oak} roughness={0.55} />
        </mesh>))}
      {stringers.map((s, i) => (
        <mesh key={`s${i}`} geometry={s.geo} position={s.pos} rotation={s.rot} castShadow receiveShadow>
          <meshStandardMaterial color={oak} roughness={0.6} />
        </mesh>))}
      {level.map((r, i) => (
        <mesh key={`lv${i}`} position={[wx((r.x1 + r.x2) / 2), (r.h0 + r.h1) / 2, wz((r.y1 + r.y2) / 2)]} castShadow receiveShadow>
          <boxGeometry args={[r.x2 - r.x1, r.h1 - r.h0, r.y2 - r.y1]} /><meshStandardMaterial color={oak} roughness={0.6} />
        </mesh>))}
      {/* slat screen: from the bottom edge of the open-side stringer / level board (nothing under the stair) to 250 */}
      {STAIR_SLATS.map((t, i) => {
        const hW = (nLow + 1) * rise - BOARD, dY = (nWind - 1) * g
        // corridor side, up to the 198 wall's end: down to the floor (user, 2026-12-17); else from the board's bottom edge
        const h0 = t.along === 'x'
          ? (t.x >= LW_X2 ? 0 : t.x < X - g ? hW - SD : Math.max(0, STAIR_TREADS[0].top - BOARD + (rise / g) * (startX - g - t.x) - SD))
          : (t.y > Y + dY ? hW - SD : hW + (rise / g) * (Y + dY - t.y) - SD)
        const h = CEILING_H - h0                                   // all stop at 250 (roof run reverted, user 2026-12-17)
        if (h < 0.03) return null
        return (
        <mesh key={`sl${i}`} position={[wx(t.x), h0 + h / 2, wz(t.y)]} castShadow>
          <boxGeometry args={t.along === 'x' ? [SLAT.w, h, SLAT.d] : [SLAT.d, h, SLAT.w]} />
          <meshStandardMaterial color={oak} roughness={0.55} clippingPlanes={CLIP} clipShadows />
        </mesh>) })}
      {/* support post on the open edge where the upper flight starts: floor to the underside of the tread above it */}
      {(() => { const h = stairTopAt(STAIR_POST.x, STAIR_POST.y) - BOARD; return (
        <mesh position={[wx(STAIR_POST.x), h / 2, wz(STAIR_POST.y)]} castShadow receiveShadow>
          <boxGeometry args={[STAIR_POST.s, h, STAIR_POST.s]} /><meshStandardMaterial color={oak} roughness={0.55} />
        </mesh>) })()}
    </group>
  )
}

// ── Loft floor at +272 over the back of the house, with a gallery rail on its open edges ──
function Loft() {
  const oak = '#b07a45', { y2: Y, top: T, hole } = LOFT
  const xIn = T / TAN                                        // where the roof meets the loft floor; the rail is clipped by the roof
  // gallery rail (user, 2026-12-17): the two runs facing the living room joined into ONE, across the stairwell
  // (it stands on the beam there), built like the stair screen: 4 × 6 oak slats on a 10 cm pitch, 100 high,
  // capped by a rail of the same section. Clipped by the roof at both ends.
  const RH = 1.0, parts = [], ry = LOFT.westY2 - SLAT.d / 2, x1 = xIn, x2 = W - xIn
  const n = Math.round((x2 - x1) / SLAT.pitch)
  for (let k = 0; k <= n; k++) {
    const x = x1 + (x2 - x1) * k / n
    parts.push(<mesh key={`lb${k}`} position={[wx(x), T + RH / 2, wz(ry)]} castShadow>
      <boxGeometry args={[SLAT.w, RH, SLAT.d]} /><meshStandardMaterial color={oak} roughness={0.55} clippingPlanes={CLIP} />
    </mesh>)
  }
  parts.push(<mesh key="lcap" position={[wx((x1 + x2) / 2), T + RH + SLAT.w / 2, wz(ry)]} castShadow>
    <boxGeometry args={[x2 - x1, SLAT.w, SLAT.d]} /><meshStandardMaterial color={oak} roughness={0.55} clippingPlanes={CLIP} />
  </mesh>)
  // where a run meets the roof: a sloped oak piece along the roof face ties the cut balusters together
  const d = 0.05
  ;[[xIn + d, (T + RH) / TAN + d], [W - xIn - d, W - (T + RH) / TAN - d]].forEach(([xa, xb], i) =>
    parts.push(<Rod key={`ls${i}`} a={[wx(xa), T, wz(ry)]} b={[wx(xb), T + RH, wz(ry)]} r={0.03} color={oak} />))
  return (
    <group>
      {LOFT_RECTS.map(({ id, ...r }) => <group key={id}>
        <Block {...r} h0={LOFT.bottom} h1={T - 0.02} color="#efe9df" />
        <Block {...r} h0={T - 0.02} h1={T} color="#c69a68" />
        <SpcFloor {...r} h={T + 0.001} />
      </group>)}
      {parts}
    </group>
  )
}

// ── Corridor coat rack (reference photo): oak slats + black strip, shelf with rail, hooks, coat, bag, plant ──
function CoatRack() {
  const { x0, yc, w, strip, h0, h1, shelfH, shelfD } = COAT_RACK
  const M = (c, r = 0.6, extra = {}) => <meshStandardMaterial color={c} roughness={r} {...extra} />
  const box = (x1, x2, y1, y2, a, b, mat, k) => (
    <mesh key={k} position={[wx((x1 + x2) / 2), (a + b) / 2, wz((y1 + y2) / 2)]} castShadow receiveShadow>
      <boxGeometry args={[x2 - x1, b - a, y2 - y1]} />{mat}
    </mesh>
  )
  const black = M('#1c1c1c', 0.5), oak = M('#b8834c', 0.55), oakD = M('#a8743f', 0.6)
  const y1 = yc - w / 2, y2 = yc + w / 2, ys = y1 + strip         // black strip on the door side (y1..ys)
  const parts = [box(x0, x0 + 0.02, y1, y2, h0, h1, black, 'panel')]
  const n = 7, sw = (y2 - ys - 0.02) / n
  for (let i = 0; i < n; i++)
    parts.push(box(x0 + 0.02, x0 + 0.045, ys + 0.02 + i * sw, ys + 0.02 + i * sw + sw * 0.72, h0, h1 - 0.25, i % 2 ? oak : oakD, `sl${i}`))
  // shelf over the slats, black brackets + hanging rail under it
  const sy1 = ys - 0.04, sy2 = y2 + 0.02
  parts.push(box(x0 + 0.045, x0 + shelfD, sy1, sy2, shelfH, shelfH + 0.03, oak, 'shelf'))
  ;[sy1 + 0.04, sy2 - 0.04].forEach((y, i) => {
    parts.push(box(x0 + 0.045, x0 + shelfD - 0.03, y - 0.01, y + 0.01, shelfH - 0.02, shelfH, black, `br${i}`))
    parts.push(box(x0 + shelfD - 0.05, x0 + shelfD - 0.03, y - 0.01, y + 0.01, shelfH - 0.09, shelfH, black, `bv${i}`))
  })
  parts.push(<mesh key="rail" position={[wx(x0 + shelfD - 0.04), shelfH - 0.09, wz((sy1 + sy2) / 2)]} rotation={[Math.PI / 2, 0, 0]}>
    <cylinderGeometry args={[0.012, 0.012, sy2 - sy1 - 0.06, 10]} />{black}</mesh>)
  // L hooks: two rows, on the slats and on the black strip
  const hooks = [[ys + 0.12, 1.45], [y2 - 0.16, 1.45], [(y1 + ys) / 2, 1.45], [ys + 0.12, 0.88], [y2 - 0.16, 0.88], [(y1 + ys) / 2, 0.88]]
  hooks.forEach(([y, h], i) => {
    parts.push(box(x0 + 0.045, x0 + 0.1, y - 0.012, y + 0.012, h - 0.012, h + 0.012, black, `hk${i}`))
    parts.push(box(x0 + 0.085, x0 + 0.1, y - 0.012, y + 0.012, h, h + 0.06, black, `ht${i}`))
  })
  // beige coat on the upper slat hook, woven bag on the upper right one
  const cy = ys + 0.12
  parts.push(<mesh key="coat" position={[wx(x0 + 0.13), 1.12, wz(cy)]} scale={[0.5, 1, 1]} castShadow>
    <cylinderGeometry args={[0.12, 0.2, 0.68, 14]} />{M('#c9b08c', 0.95)}</mesh>)
  parts.push(box(x0 + 0.09, x0 + 0.2, cy - 0.17, cy - 0.11, 0.86, 1.4, M('#bfa47f', 0.95), 'sleeve'))
  const by = y2 - 0.16
  parts.push(<mesh key="bagStrap" position={[wx(x0 + 0.1), 1.33, wz(by)]} rotation={[0, Math.PI / 2, 0]}>
    <torusGeometry args={[0.1, 0.008, 6, 20, Math.PI]} />{M('#9c7a4c', 0.9)}</mesh>)
  parts.push(<mesh key="bag" position={[wx(x0 + 0.13), 1.1, wz(by)]} castShadow>
    <boxGeometry args={[0.1, 0.3, 0.3]} />{M('#b08a52', 1)}</mesh>)
  // trailing plant in a woven pot on the shelf
  const py = y2 - 0.12
  parts.push(<mesh key="pot" position={[wx(x0 + 0.15), shelfH + 0.03 + 0.07, wz(py)]}>
    <cylinderGeometry args={[0.08, 0.07, 0.14, 16]} />{M('#b59a6a', 1)}</mesh>)
  ;[[0, 0.2, 0, 0.1], [0.05, 0.16, 0.06, 0.08], [0.06, 0.02, -0.05, 0.07], [0.08, -0.12, 0.1, 0.06], [0.09, -0.25, 0.12, 0.05]].forEach(([dx, dh, dz, r], i) =>
    parts.push(<mesh key={`pl${i}`} position={[wx(x0 + 0.15 + dx), shelfH + 0.03 + dh, wz(py + dz)]}><sphereGeometry args={[r, 8, 6]} />{M('#4f7a3c', 0.9)}</mesh>))
  return <group>{parts}</group>
}

// ── Yard (user, 2026-12-03): lawn with grass tufts (trees removed on request), shrubs, flowers, stepping-stone path to the glass gable ──
function rng(seed) { let a = seed; return () => { a = (a * 1664525 + 1013904223) % 4294967296; return a / 4294967296 } }
// Sloping ground (user, 2026-12-21): the foundation stands FOUNDATION_H out of the ground at the house corners
// (roof footprint corners); bilinear between them, carried on outside with the same gentle trend (clamped)
// plus a small fall away from the house so water runs off.
const FX = ROOF_BASE / 2, FZ = L / 2 + TO                       // foundation = under the house only, not the eaves
function groundY(x, z) {
  const u = Math.max(-1, Math.min(2, (x + FX) / (2 * FX))), v = Math.max(-0.6, Math.min(1.6, (z + FZ) / (2 * FZ)))
  const { backRoom: a, backCorr: b, frontRoom: c, frontCorr: d } = FOUNDATION_H
  const H = a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v
  const out = Math.hypot(Math.max(0, Math.abs(x) - FX), Math.max(0, Math.abs(z) - FZ))
  return -SCREED - H - Math.min(0.3, 0.03 * out)
}
// plane in the ground's shape: w × d centred on the origin, n × m segments, lifted by `lift`
function terrainGeo(w, d, n, m, lift = 0) {
  const g = new THREE.PlaneGeometry(w, d, n, m); g.rotateX(-Math.PI / 2)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, groundY(p.getX(i), p.getZ(i)) + lift)
  g.computeVertexNormals()
  return g
}
const HOUSE_HX = ROOF_BASE / 2 + 0.6, HOUSE_HZ = ROOF_LEN / 2 + 0.3   // gravel strip incl. the 75 cm eaves
const PATH = Array.from({ length: 11 }, (_, i) => ({ x: Math.sin(i * 0.5) * 0.35, z: ROOF_LEN / 2 + 0.45 + i * 0.75, rot: i * 0.7 }))
const nearHouseOrPath = (x, z, m = 0) =>
  (Math.abs(x) < HOUSE_HX + m && Math.abs(z) < HOUSE_HZ + m) || PATH.some(p => (x - p.x) ** 2 + (z - p.z) ** 2 < (0.45 + m) ** 2)

// Brick-slip cladding for the plinth: 24 × 6.5 cm slips, 1 cm anthracite joints, half-bond; mottled light
// brown slips (user, 2026-12-21).
// Tile = 1 m × 0.30 m (4 courses); UVs in metres.
const SLIP_U = 1.0, SLIP_V = 0.30
let slipTex = null
function slipTexture() {
  if (slipTex) return slipTex
  const cw = 1024, ch = Math.round(cw * SLIP_V / SLIP_U), c = document.createElement('canvas'); c.width = cw; c.height = ch
  const g = c.getContext('2d'); let seed = 23
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const k = cw / SLIP_U, J = 0.01 * k, BL = 0.25 * k, BH = 0.075 * k
  g.fillStyle = '#3d3e40'; g.fillRect(0, 0, cw, ch)                         // anthracite joints (user, 2026-12-21)
  for (let r = 0; r < 4; r++) {
    const off = (r % 2) * BL / 2
    for (let i = -1; i < 5; i++) {
      const x0 = off + i * BL + J / 2, y0 = r * BH + J / 2, w = BL - J, h = BH - J
      const t = rnd(), base = [150 + t * 34, 118 + t * 28, 88 + t * 22], warm = rnd() * 12   // light brown (user, 2026-12-21)
      g.fillStyle = `rgb(${(base[0] + warm) | 0},${base[1] | 0},${(base[2] - warm / 2) | 0})`
      g.fillRect(x0, y0, w, h)
      for (let n = 0; n < 260; n++) {                                         // mottled, rough face
        const l = rnd() < 0.5 ? 0 : 255
        g.fillStyle = `rgba(${l},${l},${l},${0.05 + rnd() * 0.1})`
        g.fillRect(x0 + rnd() * w, y0 + rnd() * h, 2 + rnd() * 7, 1 + rnd() * 3)
      }
      g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(x0, y0 + h - 2, w, 2)       // lower edge shadow
    }
  }
  slipTex = new THREE.CanvasTexture(c)
  slipTex.wrapS = slipTex.wrapT = THREE.RepeatWrapping
  slipTex.repeat.set(1 / SLIP_U, 1 / SLIP_V)
  slipTex.colorSpace = THREE.SRGBColorSpace
  slipTex.anisotropy = 8
  return slipTex
}
// the plinth box with UVs in metres (u along the face, v up) so the slips keep their size on every side
const plinthGeo = (() => {
  const gm = new THREE.BoxGeometry(2 * FX + 0.04, 1.5, 2 * FZ + 0.04)
  const p = gm.attributes.position, n = gm.attributes.normal, uv = gm.attributes.uv
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)) > 0.5, y = p.getY(i) + 0.75          // v from the plinth's top
    uv.setXY(i, ax ? p.getZ(i) : p.getX(i), y)
  }
  return gm
})()

function Yard() {
  const { grass, flowers, shrubs, lawnGeo, gravelGeo } = useMemo(() => {
    const rand = rng(7)
    // grass tufts: thin cones, varied green, scattered over the lawn but not under the house or on the path
    const N = 9000, geo = new THREE.ConeGeometry(0.025, 1, 3); geo.translate(0, 0.5, 0)
    const mat = new THREE.MeshStandardMaterial({ roughness: 1 })
    const grass = new THREE.InstancedMesh(geo, mat, N)
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color()
    let n = 0
    while (n < N) {
      const x = (rand() - 0.5) * 36, z = (rand() - 0.5) * 36
      if (nearHouseOrPath(x, z, -0.3)) continue
      const hgt = 0.08 + rand() * 0.14
      e.set((rand() - 0.5) * 0.5, rand() * Math.PI, (rand() - 0.5) * 0.5); q.setFromEuler(e)
      m.compose(new THREE.Vector3(x, groundY(x, z), z), q, new THREE.Vector3(1, hgt, 1))
      grass.setMatrixAt(n, m)
      grass.setColorAt(n, c.setHSL(0.26 + rand() * 0.06, 0.45 + rand() * 0.2, 0.32 + rand() * 0.14))
      n++
    }
    const flowers = [], shrubs = []
    // flower beds along both long sides of the house + scattered wildflowers
    for (const side of [-1, 1]) for (let z = -L / 2; z <= L / 2; z += 0.35) {
      flowers.push({ x: side * (HOUSE_HX + 0.15 + rand() * 0.3), z: z + rand() * 0.2, c: ['#e8b04a', '#f4f0e6', '#c86b8a', '#9c7ac9'][Math.floor(rand() * 4)] })
    }
    for (let i = 0; i < 120; i++) {
      const x = (rand() - 0.5) * 34, z = (rand() - 0.5) * 34
      if (!nearHouseOrPath(x, z, 1)) flowers.push({ x, z, c: ['#f4f0e6', '#e8c84a', '#d98aa8'][Math.floor(rand() * 3)] })
    }
    // shrubs flanking the path at the gable + a few by the corners
    ;[[-1.6, ROOF_LEN / 2 + 0.6], [1.6, ROOF_LEN / 2 + 0.6], [-HOUSE_HX, -L / 2 - 0.5], [HOUSE_HX, -L / 2 - 0.5], [-2.4, ROOF_LEN / 2 + 1.1], [2.4, ROOF_LEN / 2 + 1.1]].forEach(([x, z], i) =>
      shrubs.push({ x, z, r: 0.4 + (i % 3) * 0.12 }))
    return { grass, flowers, shrubs, lawnGeo: terrainGeo(80, 80, 160, 160), gravelGeo: terrainGeo(2 * HOUSE_HX, 2 * HOUSE_HZ, 40, 80, 0.006) }
  }, [])
  return (
    <group>
      {/* lawn, following the slope */}
      <mesh geometry={lawnGeo} receiveShadow><meshStandardMaterial color="#74a04d" roughness={1} /></mesh>
      {/* concrete foundation under the house only (gable to gable, not under the eaves): top at the screed bottom */}
      {/* clad in grey-brown brick slips (reference photo, user 2026-12-21), light joints */}
      <mesh geometry={plinthGeo} position={[0, -SCREED - 0.75, 0]} castShadow receiveShadow>
        <meshStandardMaterial map={slipTexture()} roughness={0.95} />
      </mesh>
      <primitive object={grass} receiveShadow />
      {/* stepping-stone path to the glass gable */}
      {PATH.map((p, i) => (
        <mesh key={i} position={[p.x, groundY(p.x, p.z) + 0.02, p.z]} rotation={[0, p.rot, 0]} scale={[1, 1, 0.75]} receiveShadow>
          <cylinderGeometry args={[0.32, 0.34, 0.04, 9]} /><meshStandardMaterial color={i % 2 ? '#bdb6a8' : '#c9c2b4'} roughness={0.9} />
        </mesh>))}
      {/* gravel strip around the house */}
      <mesh geometry={gravelGeo} receiveShadow><meshStandardMaterial color="#cfc8b8" roughness={1} /></mesh>
      {shrubs.map((b, i) => (
        <mesh key={`sh${i}`} position={[b.x, groundY(b.x, b.z) + b.r * 0.7, b.z]} scale={[1, 0.8, 1]} castShadow>
          <icosahedronGeometry args={[b.r, 1]} /><meshStandardMaterial color={i % 2 ? '#4a7a3c' : '#56874a'} roughness={0.95} />
        </mesh>))}
      {flowers.map((f, i) => (
        <group key={`fl${i}`} position={[f.x, groundY(f.x, f.z), f.z]}>
          <mesh position={[0, 0.12, 0]}><cylinderGeometry args={[0.006, 0.006, 0.24, 4]} /><meshStandardMaterial color="#4f7a3c" /></mesh>
          <mesh position={[0, 0.25, 0]}><sphereGeometry args={[0.035, 8, 6]} /><meshStandardMaterial color={f.c} roughness={0.8} /></mesh>
        </group>))}
    </group>
  )
}

function Label({ x, y, text }) {
  return (
    <Html position={[wx(x), 1.2, wz(y)]} center style={{ pointerEvents: 'none' }}>
      <div style={{ background: 'rgba(255,255,255,.85)', padding: '2px 8px', borderRadius: 4,
                    fontSize: 12, fontWeight: 600, color: '#1a1a2e', whiteSpace: 'nowrap',
                    fontFamily: "'Helvetica Neue', Arial, sans-serif" }}>{text}</div>
    </Html>
  )
}

function Scene({ roof, loft, walk, walkInput, isTouch, light, toggleLight, eave, toggleEave }) {
  return (
    <>
      <hemisphereLight args={['#ffffff', '#b9b2a4', 0.9]} />
      {walk && <>
        {/* interior lighting for the walk-through (the solid roof blocks the sun) */}
        <ambientLight intensity={0.55} />
        <pointLight position={[wx(2.2), 2.3, wz(L - 3)]} intensity={6} distance={9} decay={1.2} />
        <pointLight position={[wx(ROOM1_W / 2), 2.2, wz(ROOM1_D / 2)]} intensity={4} distance={7} decay={1.2} />
        <pointLight position={[wx(W - 1.2), 2.2, wz(2.5)]} intensity={3} distance={6} decay={1.2} />
        <pointLight position={[0, LOFT.top + 2.2, wz(LOFT.y2 / 2)]} intensity={4} distance={8} decay={1.2} />
      </>}
      <directionalLight position={[8, 14, 6]} intensity={1.4} castShadow
                        shadow-mapSize={[2048, 2048]} shadow-bias={-0.0005} shadow-camera-left={-20} shadow-camera-right={20}
                        shadow-camera-top={20} shadow-camera-bottom={-20} shadow-camera-far={60} />
      {/* ground; 10 cm screed (finished floor = y 0) */}
      <Yard />
      <Block x1={-1} x2={W + 1} y1={0} y2={L} h0={-SCREED} h1={0} color="#d9c3a0" />
      <SpcFloor x1={0} x2={W} y1={0} y2={L} />

      <GableWalls />
      {INNER_WALL_RECTS.map(({ id, ...r }) => <Block key={id} {...r} />)}
      {DOOR_LINTELS.map(({ id, ...r }) => <Block key={id} {...r} h0={DOOR_H} />)}
      {INTERIOR_DOORS.map(d => <InteriorDoor key={d.id} d={d} />)}

      {roof && <Roof />}
      <Bed />
      <Mudroom />
      <Kitchen />
      <CornerShelf />
      <LivingRoom />
      <Bathroom />
      <CoatRack />
      <Stair />
      <Stove />
      <Chandelier on={light} />
      {roof && <EaveSpots on={eave} />}
      <LightSwitch sw={EAVE_SWITCH} on={eave} onToggle={toggleEave} />
      {LIVING_LIGHT_SWITCHES.map(sw => <LightSwitch key={sw.id} sw={sw} on={light} onToggle={toggleLight} />)}
      {loft && <Loft />}
      {/* beams: on top of the 198 wall + two more toward the entrance gable (structural: shown even with the loft floor hidden); 5 mm proud of the slab */}
      {LOFT_BEAMS.map((b, i) => <Block key={`beam${i}`} x1={b.x1} x2={b.x2} y1={b.y1 - 0.005} y2={b.y2 + 0.005}
             h0={b.h0} h1={b.h1 - 0.021} color="#9c6b3c" />)}

      {!walk && <>
        <Label x={ROOM1_W / 2} y={ROOM1_D / 2} text="Hálószoba" />
        <Label x={VP_X + VP_T + (W - VP_X - VP_T) / 2} y={1.6} text="Folyosó" />
        <Label x={1.8} y={L - 3.4} text="Nappali" />
      </>}

      {walk ? <WalkControls inputRef={walkInput} isTouch={isTouch} loft={loft} toggleLight={toggleLight} /> : <OrbitCam />}
    </>
  )
}

// ── First-person walk-through (ported from AFrameDesign) ──────────
// Desktop: mouse-look (pointer lock) + W/S walk, A/D turn.
// Touch: drag to look, on-screen buttons drive the same input ref.
const EYE = 1.65
const WORLD_UP = new THREE.Vector3(0, 1, 0)

// Floor height under the walker after a move to plan (x, y) from floor height h, or null if blocked.
// Surfaces: ground, stair treads, loft. You step up/down at most STEP (no jumping off edges),
// the head must clear anything above (treads, loft slab) and the sloped roof, and below the loft
// level walls/furniture block as before (doors are gaps in the rects).
const STEP = 0.25, DUCK = 1.3
// Eye height at plan (x, y) standing on floor h: full EYE, or lower to duck under a tread or the loft slab
function eyeAt(x, y, h, loft = true) {
  let clear = Infinity
  const t = stairTopAt(x, y)
  if (t > h + 0.01) clear = Math.min(clear, t - 0.05 - h)
  if (loft && LOFT.bottom > h + 0.01 && LOFT_RECTS.some(r => x >= r.x1 && x <= r.x2 && y >= r.y1 && y <= r.y2)) clear = Math.min(clear, LOFT.bottom - h)
  return Math.min(EYE, clear - 0.12)
}
function walkSupport(x, y, h, loft = true) {
  const M = 0.18
  if (x < M || x > W - M || y < M || y > L - M) return null
  const surf = [{ top: 0, bot: -1 }]
  const t = stairTopAt(x, y)
  if (t > 0) surf.push({ top: t, bot: t - 0.05 })
  if (loft && LOFT_RECTS.some(r => x >= r.x1 && x <= r.x2 && y >= r.y1 && y <= r.y2)) surf.push({ top: LOFT.top, bot: LOFT.bottom })
  const reach = surf.filter(s => Math.abs(s.top - h) <= STEP)
  if (!reach.length) return null
  const nh = Math.max(...reach.map(s => s.top))
  if (surf.some(s => s.bot > nh + 0.01 && s.bot < nh + DUCK)) return null      // lower than that: blocked; else duck
  if (roofHeightAt(x) < nh + EYE + 0.12) return null
  if (nh < CEILING_H) {
    const rects = nh < 0.5
      ? [...INNER_WALL_RECTS, BED, ...NIGHTSTANDS, MUDROOM, ...KITCHEN_RECTS, CORNER_SHELF_RECT, ...LIVING_RECTS, ...BATH_RECTS, COAT_RACK_RECT, ...STAIR_SLAT_RECTS, STAIR_POST_RECT, STOVE_RECT, ...INTERIOR_DOORS.map(d => d.leafRect)]
      : INNER_WALL_RECTS
    for (const r of rects) {
      const nx = Math.max(r.x1, Math.min(x, r.x2)), ny = Math.max(r.y1, Math.min(y, r.y2))
      if ((x - nx) ** 2 + (y - ny) ** 2 < M * M) return null
    }
  }
  return nh
}

function WalkControls({ inputRef, isTouch, loft, toggleLight }) {
  const { camera, gl } = useThree()
  const SPEED = 2.4, TURN = 1.8
  const yaw = useRef(Math.PI), pitch = useRef(0), floorH = useRef(0)   // looking toward the bedroom end
  const toggleLightRef = useRef(toggleLight); toggleLightRef.current = toggleLight
  const applyLook = () => camera.quaternion.setFromEuler(new THREE.Euler(pitch.current, yaw.current, 0, 'YXZ'))

  useEffect(() => {
    for (const k in inputRef.current) inputRef.current[k] = false
    const fov0 = camera.fov
    camera.fov = 70; camera.updateProjectionMatrix()
    // start in the living room by the glass gable, looking into the house
    floorH.current = 0
    camera.position.set(wx(1.9), EYE, wz(L - 0.6))
    yaw.current = -0.25; pitch.current = 0; applyLook()
    const down = e => {
      inputRef.current[e.code] = true
      // E: flip the living-room light if a switch is within reach (1.5 m)
      if (e.code === 'KeyE' && !e.repeat && LIVING_LIGHT_SWITCHES.some(sw =>
        Math.hypot(camera.position.x - wx(sw.x), camera.position.z - wz(sw.y)) < 1.5 && Math.abs(camera.position.y - EYE) < 0.5)) toggleLightRef.current()
    }
    const up = e => { inputRef.current[e.code] = false }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      camera.fov = fov0; camera.updateProjectionMatrix()
    }
  }, [camera, inputRef])

  useEffect(() => {
    if (!isTouch) return
    const el = gl.domElement
    let lx = 0, ly = 0, active = false
    const start = e => { const t = e.touches[0]; lx = t.clientX; ly = t.clientY; active = true }
    const move = e => {
      if (!active) return
      const t = e.touches[0]
      yaw.current -= (t.clientX - lx) * 0.005
      pitch.current = Math.max(-1.2, Math.min(1.2, pitch.current - (t.clientY - ly) * 0.005))
      lx = t.clientX; ly = t.clientY
      applyLook(); e.preventDefault()
    }
    const end = () => { active = false }
    el.addEventListener('touchstart', start, { passive: true })
    el.addEventListener('touchmove', move, { passive: false })
    el.addEventListener('touchend', end)
    el.addEventListener('touchcancel', end)
    return () => {
      el.removeEventListener('touchstart', start)
      el.removeEventListener('touchmove', move)
      el.removeEventListener('touchend', end)
      el.removeEventListener('touchcancel', end)
    }
  }, [isTouch, camera, gl])

  useFrame((_, delta) => {
    const k = inputRef.current
    let f = 0, t = 0
    if (k.KeyW || k.ArrowUp) f += 1
    if (k.KeyS || k.ArrowDown) f -= 1
    if (k.KeyA || k.ArrowLeft) t += 1
    if (k.KeyD || k.ArrowRight) t -= 1
    if (t) {
      if (isTouch) { yaw.current += t * TURN * delta; applyLook() }
      else camera.rotateOnWorldAxis(WORLD_UP, t * TURN * delta)
    }
    if (f) {
      const dir = new THREE.Vector3()
      camera.getWorldDirection(dir); dir.y = 0
      if (dir.lengthSq() > 0) {
        dir.normalize().multiplyScalar(f * SPEED * delta)
        const step = (dx, dz) => {
          const nx = camera.position.x + dx, nz = camera.position.z + dz
          const nh = walkSupport(nx + W / 2, nz + L / 2, floorH.current, loft)
          if (nh === null) return false
          camera.position.x = nx; camera.position.z = nz; floorH.current = nh; return true
        }
        if (!step(dir.x, dir.z)) { step(dir.x, 0); step(0, dir.z) }
      }
    }
    const ty = floorH.current + eyeAt(camera.position.x + W / 2, camera.position.z + L / 2, floorH.current, loft)   // ease over steps / ducking
    camera.position.y += (ty - camera.position.y) * Math.min(1, delta * 12)
  })

  return isTouch ? null : <PointerLockControls />
}

function OrbitCam() {
  const { camera } = useThree()
  useEffect(() => { camera.position.set(13, 9, 15) }, [camera])
  return <OrbitControls target={[0, 1.5, 0]} maxPolarAngle={Math.PI / 2 - 0.02} />
}

function HoldButton({ code, inputRef, label }) {
  const set = v => e => { e.preventDefault(); inputRef.current[code] = v }
  return (
    <button onPointerDown={set(true)} onPointerUp={set(false)} onPointerLeave={set(false)}
            onPointerCancel={set(false)} onContextMenu={e => e.preventDefault()}
            style={{ width: 56, height: 56, borderRadius: 12, fontSize: 22, fontWeight: 700, color: '#1a1f2a',
                     background: 'rgba(255,255,255,0.85)', border: '1px solid rgba(0,0,0,0.15)',
                     touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none' }}>{label}</button>
  )
}

const btn = on => ({
  padding: '7px 14px', border: '1px solid #d6d0c4', borderRadius: 6, cursor: 'pointer',
  background: on ? '#1a1a2e' : '#fff', color: on ? '#fff' : '#374151', fontSize: 13,
  fontFamily: "'Helvetica Neue', Arial, sans-serif",
})

export default function House3D() {
  const [roof, setRoof] = useState(true)
  const [loft, setLoft] = useState(true)
  const [walk, setWalk] = useState(() => location.hash === '#walk')
  const [light, setLight] = useState(false)
  const toggleLight = () => setLight(v => !v)
  const [eave, setEave] = useState(false)
  const toggleEave = () => setEave(v => !v)
  const walkInput = useRef({})
  const isTouch = useMemo(() => typeof window !== 'undefined' &&
    (window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window), [])
  return (
    <div style={{ position: 'relative', height: 'calc(100vh - 110px)', minHeight: 420,
                  background: '#f4f1ea', borderRadius: 8, overflow: 'hidden' }}>
      <Canvas shadows camera={{ position: [13, 9, 15], fov: 45 }}
              onCreated={({ gl }) => { gl.localClippingEnabled = true }}>
        <color attach="background" args={['#eef1f4']} />
        <Scene roof={walk || roof} loft={loft} walk={walk} walkInput={walkInput} isTouch={isTouch} light={light} toggleLight={toggleLight} eave={eave} toggleEave={toggleEave} />
      </Canvas>
      <div style={{ position: 'absolute', top: 12, left: 12, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        <button style={{ ...btn(walk), background: walk ? '#2f7d4f' : '#fff', color: walk ? '#fff' : '#374151' }}
                onClick={() => setWalk(w => !w)}>{walk ? 'Kilépés' : 'Bejárás'}</button>
        {!walk && <>
        <button style={btn(roof)} onClick={() => setRoof(r => !r)}>Tető</button>
        </>}
        <button style={btn(loft)} onClick={() => setLoft(v => !v)}>Galéria padló</button>
      </div>
      {/* separate header: the lights, one row per circuit (same as their wall switches) */}
      <div style={{ position: 'absolute', top: 12, right: 12, display: 'grid', gridTemplateColumns: 'auto auto', alignItems: 'center',
                    columnGap: 10, rowGap: 6, padding: '6px 6px 6px 12px', background: 'rgba(255,255,255,0.92)', border: '1px solid #d6d0c4',
                    borderRadius: 8, fontFamily: "'Helvetica Neue', Arial, sans-serif" }}>
        {[['Nappali fény', light, toggleLight, 'Csillár – váltókapcsoló: bejárat / kályha mögött'],
          ['Eresz fény', eave, toggleEave, '6 + 6 spot az eresz alatt elöl és hátul (oldalanként 3) – kapcsoló kint, a bejárattól balra']].flatMap(([name, on, tog, tip]) => [
          <span key={`n${name}`} style={{ fontSize: 13, fontWeight: 600, color: '#1a1a2e' }}>{name}</span>,
          <button key={`b${name}`} onClick={tog} title={tip}
                  style={{ ...btn(on), minWidth: 52, background: on ? '#f2a640' : '#fff', color: on ? '#fff' : '#374151',
                           borderColor: on ? '#e09230' : '#d6d0c4', boxShadow: on ? '0 0 10px rgba(255,182,110,0.8)' : 'none' }}>
            {on ? 'Be' : 'Ki'}</button>,
        ])}
      </div>
      {walk && !isTouch && (
        <div style={{ position: 'absolute', top: '50%', left: '50%', width: 7, height: 7, marginLeft: -3.5,
                      marginTop: -3.5, borderRadius: '50%', background: 'rgba(255,255,255,0.8)',
                      boxShadow: '0 0 0 1px rgba(0,0,0,0.4)', pointerEvents: 'none' }} />
      )}
      {walk && isTouch && (
        <>
          <div style={{ position: 'absolute', bottom: 40, left: 18, display: 'flex', gap: 10 }}>
            <HoldButton code="KeyA" inputRef={walkInput} label="‹" />
            <HoldButton code="KeyD" inputRef={walkInput} label="›" />
          </div>
          <div style={{ position: 'absolute', bottom: 40, right: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <HoldButton code="KeyW" inputRef={walkInput} label="▲" />
            <HoldButton code="KeyS" inputRef={walkInput} label="▼" />
          </div>
        </>
      )}
      <div style={{ position: 'absolute', bottom: 10, left: 12, right: walk ? 'auto' : 12, fontSize: 12,
                    color: walk ? '#fff' : '#6b7280', background: walk ? 'rgba(0,0,0,0.45)' : 'none',
                    padding: walk ? '5px 10px' : 0, borderRadius: 6,
                    fontFamily: "'Helvetica Neue', Arial, sans-serif" }}>
        {walk ? (isTouch ? 'Húzással nézelődés · ▲▼ séta · ‹› fordulás'
                         : 'W / S séta · A / D fordulás · kattints az egérrel nézelődéshez · E: villanykapcsoló (közelében) · Esc elengedi') : <>
        A-frame 60°, a tető egyben az oldalfal · külső talp {ROOF_BASE.toFixed(2)} m (esztrich alján) ·
        gerinc belül {ROOF_RIDGE_H.toFixed(2)} m · belmagasság {Math.round(CEILING_H * 100)} cm (10 cm esztrich felett) ·
        forgatás: húzás, zoom: görgő / csípés</>}
      </div>
    </div>
  )
}
