import { useMemo, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, Html } from '@react-three/drei'
import * as THREE from 'three'
import {
  OUTER_WALL as TO, W, L, CEILING_H, DOOR_H,
  ROOM1_W, ROOM1_D, VP_X, VP_T, BOX_X1, BOX_X2, BOX_Y1, BOX_Y2,
  TOP_WINDOW, WINDOW_SILL, WINDOW_TOP,
  INNER_WALL_RECTS, DOOR_LINTELS,
  ROOF_BASE, ROOF_RIDGE_H, ROOF_LEN, ROOF_PITCH_DEG,
} from './houseData.js'

// Plan (x right, y down, origin = top-left interior corner) → world (x, z), y up.
// Identity on z keeps the model the same way round as the 2D plan.
const wx = x => x - W / 2
const wz = y => y - L / 2

const PITCH = (ROOF_PITCH_DEG * Math.PI) / 180
const ROOF_THICK = 0.15

// Clip everything (walls) to the inside of the A-frame roof.
const TAN = Math.tan(PITCH)
const CLIP = [
  new THREE.Plane(new THREE.Vector3(TAN, -1, 0).normalize(), (TAN * ROOF_BASE) / 2 / Math.hypot(TAN, 1)),
  new THREE.Plane(new THREE.Vector3(-TAN, -1, 0).normalize(), (TAN * ROOF_BASE) / 2 / Math.hypot(TAN, 1)),
]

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

function OuterWalls() {
  const c = '#d8d2c6'
  const wx1 = TOP_WINDOW.x1, wx2 = TOP_WINDOW.x1 + TOP_WINDOW.w
  return (
    <group>
      {/* long sides (clipped by the roof slope) */}
      <Block x1={-TO} x2={0} y1={-TO} y2={L + TO} color={c} />
      <Block x1={W} x2={W + TO} y1={-TO} y2={L + TO} color={c} />
      {/* top wall with the room window */}
      <Block x1={0} x2={wx1} y1={-TO} y2={0} color={c} />
      <Block x1={wx2} x2={W} y1={-TO} y2={0} color={c} />
      <Block x1={wx1} x2={wx2} y1={-TO} y2={0} h1={WINDOW_SILL} color={c} />
      <Block x1={wx1} x2={wx2} y1={-TO} y2={0} h0={WINDOW_TOP} color={c} />
      <Block x1={wx1} x2={wx2} y1={-TO / 2 - 0.01} y2={-TO / 2 + 0.01} h0={WINDOW_SILL} h1={WINDOW_TOP}
             color="#9cc7e0" opacity={0.35} />
      {/* bottom wall */}
      <Block x1={0} x2={W} y1={L} y2={L + TO} color={c} />
    </group>
  )
}

function RoofSlab({ side }) {
  // side = -1 (left, rises to the right) or +1 (right)
  const nx = side * Math.sin(PITCH), ny = Math.cos(PITCH)            // outward normal
  const cx = side * (ROOF_BASE / 4) + nx * ROOF_THICK / 2
  const cy = ROOF_RIDGE_H / 2 + ny * ROOF_THICK / 2
  return { cx, cy, rot: -side * PITCH }
}

function Roof({ see }) {
  const slabs = [-1, 1].map(s => RoofSlab({ side: s }))
  const gable = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(-ROOF_BASE / 2, 0); s.lineTo(ROOF_BASE / 2, 0); s.lineTo(0, ROOF_RIDGE_H); s.closePath()
    return new THREE.ShapeGeometry(s)
  }, [])
  return (
    <group>
      {slabs.map((sl, i) => (
        <mesh key={i} position={[sl.cx, sl.cy, 0]} rotation={[0, 0, sl.rot]} castShadow={!see}>
          <boxGeometry args={[ROOF_BASE, ROOF_THICK, ROOF_LEN]} />
          <meshStandardMaterial color={see ? "#8d8178" : "#3f3a36"} transparent={see} opacity={see ? 0.18 : 1}
                                depthWrite={!see} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {[-1, 1].map(s => (
        <mesh key={s} geometry={gable} position={[0, 0, s * (ROOF_LEN / 2 + 0.01)]}>
          <meshStandardMaterial color="#9cc7e0" transparent opacity={0.18} depthWrite={false}
                                side={THREE.DoubleSide} />
        </mesh>
      ))}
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

function Scene({ roof, see }) {
  return (
    <>
      <hemisphereLight args={['#ffffff', '#b9b2a4', 0.9]} />
      <directionalLight position={[8, 14, 6]} intensity={1.4} castShadow
                        shadow-mapSize={[2048, 2048]} shadow-bias={-0.0005} shadow-camera-left={-12} shadow-camera-right={12}
                        shadow-camera-top={12} shadow-camera-bottom={-12} />
      {/* ground + floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#c9d3b5" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]} receiveShadow>
        <planeGeometry args={[W, L]} />
        <meshStandardMaterial color="#d9c3a0" />
      </mesh>

      <OuterWalls />
      {INNER_WALL_RECTS.map(({ id, ...r }) => <Block key={id} {...r} />)}
      {DOOR_LINTELS.map(({ id, ...r }) => <Block key={id} {...r} h0={DOOR_H} />)}

      {roof && <Roof see={see} />}

      <Label x={ROOM1_W / 2} y={ROOM1_D / 2} text="Szoba" />
      <Label x={VP_X + VP_T + (W - VP_X - VP_T) / 2} y={1.6} text="Folyosó" />
      <Label x={1.8} y={L - 2} text="Nappali" />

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
  return (
    <div style={{ position: 'relative', height: 'calc(100vh - 110px)', minHeight: 420,
                  background: '#f4f1ea', borderRadius: 8, overflow: 'hidden' }}>
      <Canvas shadows camera={{ position: [13, 9, 15], fov: 45 }}
              onCreated={({ gl }) => { gl.localClippingEnabled = true }}>
        <color attach="background" args={['#eef1f4']} />
        <Scene roof={roof} see={see} />
      </Canvas>
      <div style={{ position: 'absolute', top: 12, left: 12, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        <button style={btn(roof)} onClick={() => setRoof(r => !r)}>Tető</button>
        <button style={btn(see)} onClick={() => setSee(s => !s)} disabled={!roof}>Átlátszó tető</button>
      </div>
      <div style={{ position: 'absolute', bottom: 10, left: 12, right: 12, fontSize: 12, color: '#6b7280',
                    fontFamily: "'Helvetica Neue', Arial, sans-serif" }}>
        A-frame tető 60° · talp {ROOF_BASE} m · gerinc {ROOF_RIDGE_H.toFixed(2)} m · belmagasság {Math.round(CEILING_H * 100)} cm ·
        forgatás: húzás, zoom: görgő / csípés
      </div>
    </div>
  )
}
