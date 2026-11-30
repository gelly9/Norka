import { useMemo, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, Html, Line } from '@react-three/drei'
import * as THREE from 'three'
import {
  OUTER_WALL as TO, W, L, CEILING_H, DOOR_H,
  ROOM1_W, ROOM1_D, VP_X, VP_T, VP_WALL_TOP, VP_DOOR_W, BOX_X1, BOX_X2, BOX_Y1, BOX_Y2,
  TOP_WINDOW, CORRIDOR_WINDOW, WINDOW_SILL, WINDOW_TOP,
  INNER_WALL_RECTS, DOOR_LINTELS, GABLE_SEGMENTS, GABLE_WIN_H,
  ROOF_BASE, ROOF_RIDGE_H, ROOF_LEN, ROOF_PITCH_DEG, ROOF_THICK, SCREED,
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
          parts.push(<Block key={`w${i}`} x1={x} x2={o.x1} y1={-TO} y2={0} h0={h0} color={c} />)
          parts.push(<Block key={`s${i}`} x1={o.x1} x2={o.x2} y1={-TO} y2={0} h0={h0} h1={o.sill} color={c} />)
          parts.push(<Block key={`h${i}`} x1={o.x1} x2={o.x2} y1={-TO} y2={0} h0={o.top} color={c} />)
          parts.push(<Block key={`g${i}`} x1={o.x1} x2={o.x2} y1={-TO / 2 - 0.01} y2={-TO / 2 + 0.01} h0={o.sill} h1={o.top}
                            color="#9cc7e0" opacity={0.35} />)
          x = o.x2
        })
        parts.push(<Block key="end" x1={x} x2={X1} y1={-TO} y2={0} h0={h0} color={c} />)
        return parts
      })()}
      {/* far gable: wall | beam | window | beam | window | beam | window | beam | wall */}
      {GABLE_SEGMENTS.map((g, i) => {
        const x1 = i === 0 ? X0 : g.x1, x2 = i === GABLE_SEGMENTS.length - 1 ? X1 : g.x2
        if (g.type === 'wall') return <Block key={i} x1={x1} x2={x2} y1={L} y2={L + TO} h0={h0} color={c} />
        if (g.type === 'beam') return <Block key={i} x1={x1} x2={x2} y1={L} y2={L + TO} h0={h0} color="#8b6b4a" />
        return (
          <group key={i}>
            <Block x1={x1} x2={x2} y1={L} y2={L + TO} h0={h0} h1={0} color={c} />
            <Block x1={x1} x2={x2} y1={L} y2={L + TO} h0={GABLE_WIN_H} color={c} />
            <Block x1={x1} x2={x2} y1={L + TO / 2 - 0.01} y2={L + TO / 2 + 0.01} h0={0} h1={GABLE_WIN_H}
                   color="#9cc7e0" opacity={0.35} />
          </group>
        )
      })}
    </group>
  )
}

function Roof({ see }) {
  const { slab, gable } = useMemo(() => {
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
    return { slab, gable: new THREE.ShapeGeometry(g) }
  }, [])
  return (
    <group>
      <mesh geometry={slab} castShadow={!see} receiveShadow>
        <meshStandardMaterial color={see ? '#8d8178' : '#3f3a36'} transparent={see} opacity={see ? 0.18 : 1}
                              depthWrite={!see} side={THREE.DoubleSide} />
      </mesh>
      {[-1, 1].map(s => (
        <mesh key={s} geometry={gable} position={[0, 0, s * (ROOF_LEN / 2 + 0.01)]}>
          <meshStandardMaterial color="#9cc7e0" transparent opacity={0.18} depthWrite={false}
                                side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  )
}

// ── Interior dimensions (toggleable) ──
const cm = m => Math.round(m * 100)
const DIM_C = '#c2410c'
// a, b = world [x, y, z]; tick = direction of the end ticks
function Dim({ a, b, tick = [0, 0.12, 0], text }) {
  const t = (p, k) => [p[0] + tick[0] * k, p[1] + tick[1] * k, p[2] + tick[2] * k]
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]
  const mat = { color: DIM_C, lineWidth: 2, depthTest: false, transparent: true }
  return (
    <group renderOrder={10}>
      <Line points={[a, b]} {...mat} />
      <Line points={[t(a, -1), t(a, 1)]} {...mat} />
      <Line points={[t(b, -1), t(b, 1)]} {...mat} />
      <Html position={mid} center style={{ pointerEvents: 'none' }}>
        <div style={{ background: '#fff', border: `1px solid ${DIM_C}`, color: DIM_C, padding: '1px 6px',
                      borderRadius: 3, fontSize: 11, fontWeight: 700, whiteSpace: 'nowrap',
                      fontFamily: "'Helvetica Neue', Arial, sans-serif" }}>{text}</div>
      </Html>
    </group>
  )
}

function Dims() {
  const f = 0.05                                    // just above the floor
  const P = (x, y, h = f) => [wx(x), h, wz(y)]       // plan → world
  const xz = [0, 0, 0.12], zx = [0.12, 0, 0]          // tick directions on the floor
  const cx = VP_X + VP_T                             // corridor left face
  const ceilHalf = W / 2 - CEILING_H / TAN           // half-width at ceiling height
  const yEnd = L - 0.25
  return (
    <group>
      {/* room */}
      <Dim a={P(0, 0.45)} b={P(ROOM1_W, 0.45)} tick={xz} text={cm(ROOM1_W)} />
      <Dim a={P(1.2, 0)} b={P(1.2, ROOM1_D)} tick={zx} text={cm(ROOM1_D)} />
      {/* corridor */}
      <Dim a={P(cx, 1.0)} b={P(W, 1.0)} tick={xz} text={cm(W - cx)} />
      {/* bathroom */}
      <Dim a={P(BOX_X1, BOX_Y1 + 0.6)} b={P(BOX_X2, BOX_Y1 + 0.6)} tick={xz} text={cm(BOX_X2 - BOX_X1)} />
      <Dim a={P(BOX_X1 + 0.45, BOX_Y1)} b={P(BOX_X1 + 0.45, BOX_Y2)} tick={zx} text={cm(BOX_Y2 - BOX_Y1)} />
      {/* whole interior */}
      <Dim a={P(0, yEnd)} b={P(W, yEnd)} tick={xz} text={`belső ${cm(W)}`} />
      <Dim a={P(W - 0.45, 0)} b={P(W - 0.45, L)} tick={zx} text={`belső ${cm(L)}`} />
      {/* room door height, on the corridor side */}
      <Dim a={P(VP_X + VP_T + 0.08, VP_WALL_TOP + VP_DOOR_W / 2, 0)} b={P(VP_X + VP_T + 0.08, VP_WALL_TOP + VP_DOOR_W / 2, DOOR_H)}
           tick={[0, 0, 0.12]} text={`ajtó ${cm(DOOR_H)}`} />
      {/* heights at the far gable */}
      <Dim a={P(W / 2 - 1.2, yEnd, 0)} b={P(W / 2 - 1.2, yEnd, CEILING_H)} tick={[0.12, 0, 0]} text={`belmagasság ${cm(CEILING_H)}`} />
      <Dim a={P(W / 2 - ceilHalf, yEnd, CEILING_H)} b={P(W / 2 + ceilHalf, yEnd, CEILING_H)} tick={[0, 0.12, 0]}
           text={`${cm(2 * ceilHalf)} széles ${cm(CEILING_H)}-en`} />
      <Dim a={P(W / 2, yEnd, 0)} b={P(W / 2, yEnd, ROOF_RIDGE_H)} tick={[0.12, 0, 0]} text={`gerinc ${cm(ROOF_RIDGE_H)}`} />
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

function Scene({ roof, see, dims }) {
  return (
    <>
      <hemisphereLight args={['#ffffff', '#b9b2a4', 0.9]} />
      <directionalLight position={[8, 14, 6]} intensity={1.4} castShadow
                        shadow-mapSize={[2048, 2048]} shadow-bias={-0.0005} shadow-camera-left={-12} shadow-camera-right={12}
                        shadow-camera-top={12} shadow-camera-bottom={-12} />
      {/* ground; 10 cm screed (finished floor = y 0) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -SCREED - 0.005, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#c9d3b5" />
      </mesh>
      <Block x1={-1} x2={W + 1} y1={0} y2={L} h0={-SCREED} h1={0} color="#d9c3a0" />

      <GableWalls />
      {INNER_WALL_RECTS.map(({ id, ...r }) => <Block key={id} {...r} />)}
      {DOOR_LINTELS.map(({ id, ...r }) => <Block key={id} {...r} h0={DOOR_H} />)}

      {roof && <Roof see={see} />}
      {dims && <Dims />}

      <Label x={ROOM1_W / 2} y={ROOM1_D / 2} text="Hálószoba" />
      <Label x={VP_X + VP_T + (W - VP_X - VP_T) / 2} y={1.6} text="Folyosó" />
      <Label x={1.8} y={L - 3.4} text="Nappali" />

      <OrbitControls target={[0, 1.5, 0]} maxPolarAngle={Math.PI / 2 - 0.02} />
    </>
  )
}

const btn = on => ({
  padding: '7px 14px', border: '1px solid #d6d0c4', borderRadius: 6, cursor: 'pointer',
  background: on ? '#1a1a2e' : '#fff', color: on ? '#fff' : '#374151', fontSize: 13,
  fontFamily: "'Helvetica Neue', Arial, sans-serif",
})

export default function House3D() {
  const [roof, setRoof] = useState(true)
  const [see, setSee] = useState(true)
  const [dims, setDims] = useState(true)
  return (
    <div style={{ position: 'relative', height: 'calc(100vh - 110px)', minHeight: 420,
                  background: '#f4f1ea', borderRadius: 8, overflow: 'hidden' }}>
      <Canvas shadows camera={{ position: [13, 9, 15], fov: 45 }}
              onCreated={({ gl }) => { gl.localClippingEnabled = true }}>
        <color attach="background" args={['#eef1f4']} />
        <Scene roof={roof} see={see} dims={dims} />
      </Canvas>
      <div style={{ position: 'absolute', top: 12, left: 12, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        <button style={btn(roof)} onClick={() => setRoof(r => !r)}>Tető</button>
        <button style={btn(see)} onClick={() => setSee(s => !s)} disabled={!roof}>Átlátszó tető</button>
        <button style={btn(dims)} onClick={() => setDims(d => !d)}>Belső méretek</button>
      </div>
      <div style={{ position: 'absolute', bottom: 10, left: 12, right: 12, fontSize: 12, color: '#6b7280',
                    fontFamily: "'Helvetica Neue', Arial, sans-serif" }}>
        A-frame 60°, a tető egyben az oldalfal · külső talp {ROOF_BASE.toFixed(2)} m (esztrich alján) ·
        gerinc belül {ROOF_RIDGE_H.toFixed(2)} m · belmagasság {Math.round(CEILING_H * 100)} cm (10 cm esztrich felett) ·
        forgatás: húzás, zoom: görgő / csípés
      </div>
    </div>
  )
}
