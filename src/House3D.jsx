import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, PointerLockControls, Html } from '@react-three/drei'
import * as THREE from 'three'
import {
  OUTER_WALL as TO, W, L, CEILING_H, DOOR_H,
  ROOM1_W, ROOM1_D, VP_X, VP_T, VP_WALL_TOP, VP_DOOR_W, BOX_X1, BOX_X2, BOX_Y1, BOX_Y2,
  TOP_WINDOW, CORRIDOR_WINDOW, WINDOW_SILL, WINDOW_TOP,
  INNER_WALL_RECTS, DOOR_LINTELS, BED, BED_HEAD_H, NIGHTSTANDS, WARDROBE, COAT_RACK, GABLE_SEGMENTS, GABLE_WIN_H,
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

function Roof({ inside }) {
  const see = !inside   // outside: always see-through; inside the walk: solid, painted white inside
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
        <meshStandardMaterial color={see ? '#8d8178' : '#f2f0ec'} transparent={see} opacity={see ? 0.18 : 1}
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

// ── Wardrobe + coat rack along the 204 wall (fronts face −x, into the bedroom) ──
function Wardrobe() {
  const { x1, x2, y1, y2, h } = WARDROBE
  const oak = '#c9a074', oakDark = '#a57d52', groove = '#7a5c3c'
  const B = (a, b, c, d, h0, h1, color, k) => (
    <mesh key={k} position={[wx((a + b) / 2), (h0 + h1) / 2, wz((c + d) / 2)]} castShadow receiveShadow>
      <boxGeometry args={[b - a, h1 - h0, d - c]} />
      <meshStandardMaterial color={color} roughness={0.75} />
    </mesh>
  )
  const ym = (y1 + y2) / 2
  return (
    <group>
      {B(x1 + 0.06, x2, y1, y2, 0, 0.08, oakDark)}                         {/* recessed plinth */}
      {B(x1, x2, y1, y2, 0.08, h, oak)}                                    {/* body + flush doors */}
      {B(x1 - 0.004, x1, ym - 0.004, ym + 0.004, 0.1, h - 0.02, groove)}   {/* door joint */}
      {/* handleless: vertical finger grooves by the joint */}
      {B(x1 - 0.006, x1, ym - 0.05, ym - 0.03, 0.9, 1.3, groove)}
      {B(x1 - 0.006, x1, ym + 0.03, ym + 0.05, 0.9, 1.3, groove)}
    </group>
  )
}

function CoatRack() {
  const { x1, x2, y1, y2 } = COAT_RACK
  const oak = '#c9a074', metal = '#2b2b2b'
  const hooks = [0.12, 0.29, 0.46, 0.58].map(o => y1 + o)
  return (
    <group>
      {/* oak back board with hooks, shelf above */}
      <mesh position={[wx(x2 - 0.012), 1.7, wz((y1 + y2) / 2)]} castShadow>
        <boxGeometry args={[0.024, 0.14, y2 - y1]} /><meshStandardMaterial color={oak} />
      </mesh>
      <mesh position={[wx(x2 - 0.14), 1.9, wz((y1 + y2) / 2)]} castShadow>
        <boxGeometry args={[0.28, 0.03, y2 - y1]} /><meshStandardMaterial color={oak} />
      </mesh>
      {hooks.map(y => (
        <mesh key={y} position={[wx(x2 - 0.06), 1.72, wz(y)]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.009, 0.009, 0.08, 8]} /><meshStandardMaterial color={metal} />
        </mesh>
      ))}
      {/* a couple of coats */}
      {[[hooks[0], '#556270'], [hooks[2], '#8a6d52']].map(([y, c]) => (
        <mesh key={y} position={[wx(x2 - 0.14), 1.25, wz(y)]} castShadow>
          <boxGeometry args={[0.2, 0.9, 0.3]} /><meshStandardMaterial color={c} roughness={0.95} />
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

function Scene({ roof, walk, walkInput, isTouch }) {
  return (
    <>
      <hemisphereLight args={['#ffffff', '#b9b2a4', 0.9]} />
      {walk && <>
        {/* interior lighting for the walk-through (the solid roof blocks the sun) */}
        <ambientLight intensity={0.55} />
        <pointLight position={[wx(2.2), 2.3, wz(L - 3)]} intensity={6} distance={9} decay={1.2} />
        <pointLight position={[wx(ROOM1_W / 2), 2.2, wz(ROOM1_D / 2)]} intensity={4} distance={7} decay={1.2} />
        <pointLight position={[wx(W - 1.2), 2.2, wz(2.5)]} intensity={3} distance={6} decay={1.2} />
      </>}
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

      {roof && <Roof inside={walk} />}
      <Bed />
      <Wardrobe />
      <CoatRack />

      {!walk && <>
        <Label x={ROOM1_W / 2} y={ROOM1_D / 2} text="Hálószoba" />
        <Label x={VP_X + VP_T + (W - VP_X - VP_T) / 2} y={1.6} text="Folyosó" />
        <Label x={1.8} y={L - 3.4} text="Nappali" />
      </>}

      {walk ? <WalkControls inputRef={walkInput} isTouch={isTouch} /> : <OrbitCam />}
    </>
  )
}

// ── First-person walk-through (ported from AFrameDesign) ──────────
// Desktop: mouse-look (pointer lock) + W/S walk, A/D turn.
// Touch: drag to look, on-screen buttons drive the same input ref.
const EYE = 1.65
const WORLD_UP = new THREE.Vector3(0, 1, 0)

// Plan point is walkable: inside the house, head clear of the sloped roof,
// and not inside (or too close to) any wall. Door openings are gaps in the rects.
function walkClear(x, y) {
  const M = 0.18
  if (x < M || x > W - M || y < M || y > L - M) return false
  if ((W / 2 - Math.abs(x - W / 2)) * TAN < EYE + 0.12) return false
  for (const r of [...INNER_WALL_RECTS, BED, ...NIGHTSTANDS, WARDROBE, COAT_RACK]) {
    const nx = Math.max(r.x1, Math.min(x, r.x2)), ny = Math.max(r.y1, Math.min(y, r.y2))
    if ((x - nx) ** 2 + (y - ny) ** 2 < M * M) return false
  }
  return true
}

function WalkControls({ inputRef, isTouch }) {
  const { camera, gl } = useThree()
  const SPEED = 2.4, TURN = 1.8
  const yaw = useRef(Math.PI), pitch = useRef(0)   // looking toward the bedroom end
  const applyLook = () => camera.quaternion.setFromEuler(new THREE.Euler(pitch.current, yaw.current, 0, 'YXZ'))

  useEffect(() => {
    for (const k in inputRef.current) inputRef.current[k] = false
    const fov0 = camera.fov
    camera.fov = 70; camera.updateProjectionMatrix()
    // start in the living room by the glass gable, looking into the house
    camera.position.set(wx(1.9), EYE, wz(L - 0.6))
    yaw.current = -0.25; pitch.current = 0; applyLook()
    const down = e => { inputRef.current[e.code] = true }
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
          if (!walkClear(nx + W / 2, nz + L / 2)) return false
          camera.position.x = nx; camera.position.z = nz; return true
        }
        if (!step(dir.x, dir.z)) { step(dir.x, 0); step(0, dir.z) }
      }
    }
    camera.position.y = EYE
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
  const [walk, setWalk] = useState(() => location.hash === '#walk')
  const walkInput = useRef({})
  const isTouch = useMemo(() => typeof window !== 'undefined' &&
    (window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window), [])
  return (
    <div style={{ position: 'relative', height: 'calc(100vh - 110px)', minHeight: 420,
                  background: '#f4f1ea', borderRadius: 8, overflow: 'hidden' }}>
      <Canvas shadows camera={{ position: [13, 9, 15], fov: 45 }}
              onCreated={({ gl }) => { gl.localClippingEnabled = true }}>
        <color attach="background" args={['#eef1f4']} />
        <Scene roof={walk || roof} walk={walk} walkInput={walkInput} isTouch={isTouch} />
      </Canvas>
      <div style={{ position: 'absolute', top: 12, left: 12, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        <button style={{ ...btn(walk), background: walk ? '#2f7d4f' : '#fff', color: walk ? '#fff' : '#374151' }}
                onClick={() => setWalk(w => !w)}>{walk ? 'Kilépés' : 'Bejárás'}</button>
        {!walk && <>
        <button style={btn(roof)} onClick={() => setRoof(r => !r)}>Tető</button>
        </>}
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
                         : 'W / S séta · A / D fordulás · kattints az egérrel nézelődéshez · Esc elengedi') : <>
        A-frame 60°, a tető egyben az oldalfal · külső talp {ROOF_BASE.toFixed(2)} m (esztrich alján) ·
        gerinc belül {ROOF_RIDGE_H.toFixed(2)} m · belmagasság {Math.round(CEILING_H * 100)} cm (10 cm esztrich felett) ·
        forgatás: húzás, zoom: görgő / csípés</>}
      </div>
    </div>
  )
}
