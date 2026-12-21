import {
  OUTER_WALL as TO, INNER_WALL as TI, W, L,
  ROOM1_W, ROOM1_D, CEILING_H, DOOR_H,
  HP_T, HP_LIVING_T, BATH_WALL, VP_X, VP_T, VP_STUB, CORRIDOR_W, VP_WALL_TOP, VP_DOOR_W, HP_Y, TOP_WINDOW, CORRIDOR_WINDOW,
  BOX, BOX_X1, BOX_X2, BOX_Y1, BOX_Y2, BOX_DOOR_Y1, BOX_DOOR_Y2, LW_X1, LW_X2, LW_Y1, LW_Y2,
  INNER_WALL_RECTS, BED, NIGHTSTANDS, MUDROOM, KITCHEN, KITCHEN_RECTS, CORNER_SHELF, LIVING, BATH, GABLE_SEGMENTS, GABLE_BEAM, GABLE_WIN_H, GABLE_TRANSOM, ENTRANCE_DOOR,
  STAIR, STAIR_TREADS, STAIR_SLATS, SLAT, STAIR_POST_RECT, STOVE, LOFT, LOFT_BEAM, LOFT_BEAMS, PURLIN, LIGHTS, SWITCHES, SOCKETS, COAT_RACK,
} from './houseData.js'

const S = 62                              // px per meter
const ML = 150, MT = 215, MR = 250, MB = 208
const svgW = ML + W * S + MR
const svgH = MT + L * S + MB
const px = m => ML + m * S
const py = m => MT + m * S
const FONT = "'Helvetica Neue', Arial, sans-serif"
const C = {
  wall: '#2b2b2b', inner: '#4b5563', floor: '#fbf8f2', dim: '#374151',
  opening: '#3a7ca5', helper: '#b0b8c4', ink: '#1a1a2e', sub: '#6b7280',
  unsure: '#c2410c', grid: '#e6dfd2',
}
const cm = m => `${Math.round(m * 200) / 2}`   // cm, to the half

// Rect in plan meters
const R = ({ x1, y1, x2, y2, ...p }) =>
  <rect x={px(x1)} y={py(y1)} width={(x2 - x1) * S} height={(y2 - y1) * S} {...p} />

function Arrows() {
  return (
    <defs>
      {Object.entries({ g: C.dim, b: C.opening, o: C.unsure }).map(([k, c]) => (
        <marker key={k} id={`ar-${k}`} viewBox="0 0 10 10" refX="5" refY="5"
                markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,1 L9,5 L0,9" fill="none" stroke={c} strokeWidth="1.4" />
        </marker>
      ))}
    </defs>
  )
}
const mk = c => c === C.opening ? 'b' : c === C.unsure ? 'o' : 'g'

function Label({ x, y, text, color }) {
  if (!text) return null
  const w = text.length * 7 + 10
  return (
    <g>
      <rect x={x - w / 2} y={y - 9} width={w} height={17} rx={2} fill="#fff" />
      <text x={x} y={y + 4} textAnchor="middle" fontSize={12} fontWeight={500}
            fill={color} fontFamily={FONT}>{text}</text>
    </g>
  )
}

function HDim({ x1, x2, y, off = -30, label, color = C.dim }) {
  const yl = py(y) + off
  return (
    <g>
      <line x1={px(x1)} y1={py(y)} x2={px(x1)} y2={yl} stroke={C.helper} strokeWidth={0.8} />
      <line x1={px(x2)} y1={py(y)} x2={px(x2)} y2={yl} stroke={C.helper} strokeWidth={0.8} />
      <line x1={px(x1)} y1={yl} x2={px(x2)} y2={yl} stroke={color} strokeWidth={1.1}
            markerStart={`url(#ar-${mk(color)})`} markerEnd={`url(#ar-${mk(color)})`} />
      <Label x={(px(x1) + px(x2)) / 2} y={yl} text={label ?? cm(x2 - x1)} color={color} />
    </g>
  )
}

function VDim({ x, y1, y2, off = 34, label, color = C.dim }) {
  const xl = px(x) + off
  return (
    <g>
      <line x1={px(x)} y1={py(y1)} x2={xl} y2={py(y1)} stroke={C.helper} strokeWidth={0.8} />
      <line x1={px(x)} y1={py(y2)} x2={xl} y2={py(y2)} stroke={C.helper} strokeWidth={0.8} />
      <line x1={xl} y1={py(y1)} x2={xl} y2={py(y2)} stroke={color} strokeWidth={1.1}
            markerStart={`url(#ar-${mk(color)})`} markerEnd={`url(#ar-${mk(color)})`} />
      <Label x={xl} y={(py(y1) + py(y2)) / 2} text={label ?? cm(y2 - y1)} color={color} />
    </g>
  )
}

function RoomTag({ x, y, name, size, note }) {
  return (
    <g fontFamily={FONT} textAnchor="middle">
      <text x={px(x)} y={py(y)} fontSize={15} fontWeight={700} fill={C.ink}>{name}</text>
      {size && <text x={px(x)} y={py(y) + 18} fontSize={12} fill={C.sub}>{size}</text>}
      {note && <text x={px(x)} y={py(y) + 34} fontSize={11} fill={C.sub}>{note}</text>}
    </g>
  )
}

export default function FloorPlan() {
  const innerWalls = INNER_WALL_RECTS
  const doorY1 = VP_WALL_TOP, doorY2 = VP_WALL_TOP + VP_DOOR_W
  const area1 = (ROOM1_W * ROOM1_D).toFixed(1)
  const stripW = W - VP_X - VP_T

  return (
    <div style={{ padding: '24px 16px', display: 'flex', justifyContent: 'center' }}>
      <svg viewBox={`0 0 ${svgW} ${svgH}`} width="100%" style={{ maxWidth: 820, background: '#fff',
           borderRadius: 8, boxShadow: '0 1px 4px rgba(0,0,0,.08)' }}>
        <Arrows />
        <text x={ML} y={46} fontSize={22} fontWeight={700} fill={C.ink} fontFamily={FONT}>
          Norka háza — földszint
        </text>
        <text x={ML} y={68} fontSize={12} fill={C.sub} fontFamily={FONT}>
          Belső (tiszta) méretek cm-ben · falak 20 cm (szoba–folyosó és szoba–nappali fal 15, fürdő 15, felső fala 30) · narancs = bizonytalan
        </text>

        {/* outer wall band + floor */}
        <R x1={-TO} y1={-TO} x2={W + TO} y2={L + TO} fill={C.wall} />
        <R x1={0} y1={0} x2={W} y2={L} fill={C.floor} />
        <g stroke={C.grid} strokeWidth={0.6}>
          {Array.from({ length: Math.floor(W) }, (_, i) => i + 1).map(x =>
            <line key={`x${x}`} x1={px(x)} y1={py(0)} x2={px(x)} y2={py(L)} />)}
          {Array.from({ length: Math.floor(L) }, (_, i) => i + 1).map(y =>
            <line key={`y${y}`} x1={px(0)} y1={py(y)} x2={px(W)} y2={py(y)} />)}
        </g>

        {/* top window */}
        <R x1={TOP_WINDOW.x1} y1={-TO} x2={TOP_WINDOW.x1 + TOP_WINDOW.w} y2={0} fill="#fff" />
        {[0.33, 0.66].map(f => (
          <line key={f} x1={px(TOP_WINDOW.x1)} x2={px(TOP_WINDOW.x1 + TOP_WINDOW.w)}
                y1={py(-TO * f)} y2={py(-TO * f)} stroke={C.opening} strokeWidth={1.5} />
        ))}

        {/* far gable: windows between 12 cm beams */}
        {GABLE_SEGMENTS.map((g, i) => g.type === 'window' ? (
          <g key={i}>
            <R x1={g.x1} y1={L} x2={g.x2} y2={L + TO} fill="#fff" />
            {[0.33, 0.66].map(f => (
              <line key={f} x1={px(g.x1)} x2={px(g.x2)} y1={py(L + TO * f)} y2={py(L + TO * f)}
                    stroke={C.opening} strokeWidth={1.5} />
            ))}
            {i === 4 && (() => { const D = ENTRANCE_DOOR, hw = D.mid - D.x1; return (
              /* double entrance door: two leaves swinging in, active (handle) leaf on the left seen from outside */
              <g fill="none" stroke={C.opening}>
                <line x1={px(D.x1)} y1={py(L)} x2={px(D.x1)} y2={py(L - hw)} strokeWidth={2} />
                <line x1={px(D.x2)} y1={py(L)} x2={px(D.x2)} y2={py(L - hw)} strokeWidth={2} />
                <path d={`M ${px(D.x1)} ${py(L - hw)} A ${hw * S} ${hw * S} 0 0 1 ${px(D.mid)} ${py(L)}`} strokeWidth={1} strokeDasharray="4 3" />
                <path d={`M ${px(D.x2)} ${py(L - hw)} A ${hw * S} ${hw * S} 0 0 0 ${px(D.mid)} ${py(L)}`} strokeWidth={1} strokeDasharray="4 3" />
              </g>) })()}
          </g>
        ) : g.type === 'beam' ? <R key={i} x1={g.x1} y1={L} x2={g.x2} y2={L + TO} fill="#8b6b4a" /> : null)}

        {/* corridor-end window */}
        <R x1={CORRIDOR_WINDOW.x1} y1={-TO} x2={CORRIDOR_WINDOW.x1 + CORRIDOR_WINDOW.w} y2={0} fill="#fff" />
        {[0.33, 0.66].map(f => (
          <line key={f} x1={px(CORRIDOR_WINDOW.x1)} x2={px(CORRIDOR_WINDOW.x1 + CORRIDOR_WINDOW.w)}
                y1={py(-TO * f)} y2={py(-TO * f)} stroke={C.opening} strokeWidth={1.5} />
        ))}

        {/* inner walls */}
        {innerWalls.map(({ id, ...w }) => <R key={id} {...w} fill={C.inner} />)}

        {/* door in the upper partition, swings into room 1 */}
        <line x1={px(VP_X)} y1={py(doorY2)} x2={px(VP_X - VP_DOOR_W)} y2={py(doorY2)}
              stroke="#4a3121" strokeWidth={3} />
        <path d={`M ${px(VP_X - VP_DOOR_W)} ${py(doorY2)} A ${VP_DOOR_W * S} ${VP_DOOR_W * S} 0 0 1 ${px(VP_X)} ${py(doorY1)}`}
              fill="none" stroke={C.opening} strokeWidth={1} strokeDasharray="4 3" />
        {/* bathroom door, hinged at the top, swings in */}
        <line x1={px(BOX_X2)} y1={py(BOX_DOOR_Y1)} x2={px(BOX_X2 - (BOX_DOOR_Y2 - BOX_DOOR_Y1))} y2={py(BOX_DOOR_Y1)}
              stroke="#4a3121" strokeWidth={3} />
        <path d={`M ${px(BOX_X2 - (BOX_DOOR_Y2 - BOX_DOOR_Y1))} ${py(BOX_DOOR_Y1)} A ${(BOX_DOOR_Y2 - BOX_DOOR_Y1) * S} ${(BOX_DOOR_Y2 - BOX_DOOR_Y1) * S} 0 0 0 ${px(BOX_X2)} ${py(BOX_DOOR_Y2)}`}
              fill="none" stroke={C.opening} strokeWidth={1} strokeDasharray="4 3" />
        <VDim x={BOX_X2 + BATH_WALL} y1={HP_Y - VP_STUB} y2={BOX_DOOR_Y1} off={62} label={`${cm(VP_STUB)}+${cm(HP_T)}+${cm(BOX_DOOR_Y1 - BOX_Y1)}`} />
        <VDim x={BOX_X2 + BATH_WALL} y1={BOX_DOOR_Y1} y2={BOX_DOOR_Y2} off={30} color={C.opening} label="ajtó 92" />
        <VDim x={BOX_X2 + BATH_WALL} y1={BOX_DOOR_Y2} y2={BOX_Y2} off={30} />

        {/* free-standing wall in the living area */}
        <HDim x1={LW_X1} x2={LW_X2} y={LW_Y2} off={26} />
        <HDim x1={LW_X2} x2={BOX_X2 + BATH_WALL} y={LW_Y2} off={26} />
        <VDim x={LW_X2} y1={BOX_Y2 + BATH_WALL} y2={LW_Y1} off={0} />

        {/* bed (200 × 200), headboard at the left (sloped side), nightstands each side */}
        <g stroke="#a07a4f" strokeWidth={1.2}>
          <rect x={px(BED.x1)} y={py(BED.y1)} width={(BED.x2 - BED.x1) * S} height={(BED.y2 - BED.y1) * S} fill="#f1e6d6" />
          <rect x={px(BED.x1 + 0.08)} y={py(BED.y1 + 0.1)} width={(BED.x2 - BED.x1 - 0.18) * S} height={(BED.y2 - BED.y1 - 0.2) * S} fill="#e3e5ea" stroke="#8b93a1" />
          <rect x={px(BED.x1)} y={py(BED.y1)} width={0.08 * S} height={(BED.y2 - BED.y1) * S} fill="#c9a074" />
          {[0.25, 1.05].map(o => (
            <rect key={o} x={px(BED.x1 + 0.14)} y={py(BED.y1 + o)} width={0.36 * S} height={0.7 * S} rx={5} fill="#fff" stroke="#8b93a1" />
          ))}
          {NIGHTSTANDS.map((n, i) => (
            <rect key={i} x={px(n.x1)} y={py(n.y1)} width={(n.x2 - n.x1) * S} height={(n.y2 - n.y1) * S} fill="#e6d2b5" />
          ))}
        </g>
        <text x={px(BED.x2 - 0.75)} y={py((BED.y1 + BED.y2) / 2) + 4} textAnchor="middle" fontSize={11} fill={C.sub} fontFamily={FONT}>ágy 200×200</text>

        {/* built-in mudroom unit along the 204 wall */}
        <g stroke="#4f5a40" strokeWidth={1.2}>
          <rect x={px(MUDROOM.x1)} y={py(MUDROOM.y1)} width={(MUDROOM.x2 - MUDROOM.x1) * S} height={(MUDROOM.y2 - MUDROOM.y1) * S} fill="#dfe3d3" />
          {Array.from({ length: MUDROOM.bays - 1 }, (_, i) => MUDROOM.y1 + (MUDROOM.y2 - MUDROOM.y1) * (i + 1) / MUDROOM.bays).map(y => (
            <line key={y} x1={px(MUDROOM.x1)} y1={py(y)} x2={px(MUDROOM.x2)} y2={py(y)} strokeWidth={0.8} />
          ))}
        </g>
        <text transform={`translate(${px((MUDROOM.x1 + MUDROOM.x2) / 2) + 4} ${py((MUDROOM.y1 + MUDROOM.y2) / 2)}) rotate(-90)`}
              textAnchor="middle" fontSize={10} fill={C.sub} fontFamily={FONT}>{`fogas + pad ${cm(MUDROOM.y2 - MUDROOM.y1)}×${cm(MUDROOM.x2 - MUDROOM.x1)}`}</text>

        {/* kitchen: L along the bathroom (259) wall and the 353 wall */}
        {(() => {
          const K = KITCHEN, [A, B] = KITCHEN_RECTS, te = K.endY - K.tallW
          return (
            <g stroke="#6f7a5a" strokeWidth={1.2}>
              {KITCHEN_RECTS.map(r => <rect key={r.id} x={px(r.x1)} y={py(r.y1)} width={(r.x2 - r.x1) * S} height={(r.y2 - r.y1) * S} fill="#e4e9da" />)}
              {/* tall unit */}
              {K.tallW > 0 && <>
                <rect x={px(A.x1)} y={py(te)} width={(A.x2 - A.x1) * S} height={K.tallW * S} fill="#cfd8be" />
                <line x1={px(A.x1)} y1={py(te)} x2={px(A.x2)} y2={py(K.endY)} strokeWidth={0.8} />
                <line x1={px(A.x2)} y1={py(te)} x2={px(A.x1)} y2={py(K.endY)} strokeWidth={0.8} />
              </>}
              {/* hob */}
              <rect x={px(A.x1 + 0.05)} y={py(K.cornerY + K.depth + 0.52)} width={0.5 * S} height={0.56 * S} fill="none" />
              {[[0.15, 0.15], [0.15, 0.41], [0.4, 0.15], [0.4, 0.41]].map(([dx, dy]) => (
                <circle key={`${dx}${dy}`} cx={px(A.x1 + 0.05 + dx - 0.02)} cy={py(K.cornerY + K.depth + 0.52 + dy)} r={0.08 * S} fill="none" strokeWidth={0.8} />
              ))}
              {/* sink */}
              <rect x={px(K.endX + 1.25)} y={py(K.cornerY + 0.1)} width={0.5 * S} height={0.4 * S} rx={4} fill="#fff" />
              {/* uppers (dashed) */}
              <rect x={px(K.cornerX - K.upperD)} y={py(K.cornerY)} width={K.upperD * S} height={(te - K.cornerY) * S} fill="none" strokeDasharray="4 3" strokeWidth={0.8} />
              {/* open wall shelf (dashed) + stepped open shelves under the slope */}
              <rect x={px(0.95)} y={py(K.cornerY)} width={(K.cornerX - K.upperD - 0.95) * S} height={0.25 * S} fill="none" strokeDasharray="2 3" strokeWidth={0.8} />
              <rect x={px(0)} y={py(K.cornerY)} width={K.endX * S} height={K.depth * S} fill="#efe3cf" />
            </g>
          )
        })()}
        <text x={px(KITCHEN.cornerX - 1.1)} y={py(KITCHEN.cornerY + 1.05)} textAnchor="middle" fontSize={12} fontWeight={600} fill={C.text ?? '#1a1a2e'} fontFamily={FONT}>Konyha</text>

        {/* pellet stove (BlauTech MS-SP-8, olive green) in front of the 198 wall, flue behind it */}
        <g>
          <rect x={px(STOVE.x1)} y={py(STOVE.y1)} width={STOVE.w * S} height={STOVE.d * S} fill="#7d875a" stroke="#3f4529" strokeWidth={1} />
          <circle cx={px((STOVE.x1 + STOVE.x2) / 2)} cy={py(STOVE.y1 - 0.12)} r={STOVE.flueD / 2 * S} fill="#222" />
          <text x={px((STOVE.x1 + STOVE.x2) / 2)} y={py(STOVE.y2) + 12} textAnchor="middle" fontSize={10} fill={C.sub} fontFamily={FONT}>pelletkályha</text>
        </g>
        {/* staircase: 16 wooden steps, walking line with arrow up, slat screen */}
        {(() => { const T = STAIR, mid = T.w / 2; return (
          <g>
            <g stroke="#8a5a32" strokeWidth={1} fill="#ecd9c2">
              {STAIR_TREADS.map((t, i) => <polygon key={i} points={t.pts.map(([x, y]) => `${px(x)},${py(y)}`).join(' ')} />)}
            </g>
            {/* oak slat screen on the open side */}
            {STAIR_SLATS.map((t, i) => { const [dx, dy] = t.along === 'x' ? [SLAT.w, SLAT.d] : [SLAT.d, SLAT.w]; return (
              <rect key={`sl${i}`} x={px(t.x - dx / 2)} y={py(t.y - dy / 2)} width={dx * S} height={dy * S} fill="#b07a45" stroke="none" />) })}
            {/* support post on the open edge where the upper flight starts (below the treads: dashed) */}
            <rect x={px(STAIR_POST_RECT.x1)} y={py(STAIR_POST_RECT.y1)} width={(STAIR_POST_RECT.x2 - STAIR_POST_RECT.x1) * S}
                  height={(STAIR_POST_RECT.y2 - STAIR_POST_RECT.y1) * S} fill="none" stroke="#5a3a1e" strokeWidth={1} strokeDasharray="3 2" />
            <polyline points={`${px(T.startX - 0.1)},${py(T.py + mid)} ${px(T.px - mid)},${py(T.py + mid)} ${px(T.px - mid)},${py(T.endY + 0.12)}`}
                      fill="none" stroke={C.dim} strokeWidth={1} markerEnd="url(#ar-g)" />
            <circle cx={px(T.startX - 0.1)} cy={py(T.py + mid)} r={3} fill={C.ink} />
            <text x={px(T.px + 1.25)} y={py(T.py + mid) - 6} textAnchor="middle" fontSize={9.5} fill={C.ink} fontFamily={FONT}>
              lépcső {T.n} fok × {cm(T.rise)} · {cm(T.w)} széles · alatta nyitott · fel
            </text>
            <text x={px(T.px - mid)} y={py(T.endY) - 5} textAnchor="middle" fontSize={9.5} fontWeight={600} fill={C.ink} fontFamily={FONT}>+{cm(T.top)}</text>
          </g>) })()}

        {/* beam on top of the 198 wall, roof to roof (dashed brown, above) */}
        {LOFT_BEAMS.map((b, i) => <rect key={i} x={px(b.x1)} y={py(b.y1)} width={(b.x2 - b.x1) * S} height={(b.y2 - b.y1) * S}
              fill="none" stroke="#9c6b3c" strokeWidth={1.2} strokeDasharray="3 3" />)}
        {LOFT_BEAMS.slice(1).map((b, i) => <text key={i} x={px(0.3)} y={py(b.y1) - 4} fontSize={9.5} fill="#9c6b3c" fontFamily={FONT}>gerenda</text>)}
        <text x={px(0.3)} y={py(LOFT_BEAM.y2) + 12} fontSize={9.5} fill="#9c6b3c" fontFamily={FONT}>gerenda a 198-as fal tetején, végig a nappali oldalig</text>
        {/* side purlins 20 × 25 along both slopes (in the roof; only their inner corner shows), dashed */}
        {[PURLIN.xIn, W - PURLIN.xIn].map((x, i) => <line key={`pu${i}`} x1={px(x)} y1={py(0)} x2={px(x)} y2={py(L)}
              stroke="#9c6b3c" strokeWidth={1.2} strokeDasharray="8 4" />)}
        {/* loft (gallery) edge, dashed */}
        {(() => { const F = LOFT, h = F.hole; return (
          <polyline points={[[0, F.westY2], [h.x1, F.westY2], [h.x1, h.y1], [h.x2, h.y1], [h.x2, F.y2], [F.seX, F.y2], [F.seX, F.westY2], [W, F.westY2]].map(([x, y]) => `${px(x)},${py(y)}`).join(' ')}
                    fill="none" stroke="#7c3aed" strokeWidth={1.4} strokeDasharray="7 4" />) })()}
        <text x={px(0.3)} y={py(LOFT.westY2) - 5} fontSize={9.5} fill="#7c3aed" fontFamily={FONT}>galéria széle +{cm(LOFT.top)}</text>

        {/* corridor coat rack on the bathroom wall (shelf depth shown) */}
        {(() => { const c = COAT_RACK, y1 = c.yc - c.w / 2; return (<g>
          <rect x={px(c.x0)} y={py(y1)} width={c.shelfD * S} height={c.w * S} fill="#ecd9c2" stroke="#8a5a32" strokeWidth={1} strokeDasharray="3 2" />
          <rect x={px(c.x0)} y={py(y1)} width={0.045 * S} height={c.w * S} fill="#8a5a32" />
          <text transform={`translate(${px(c.x0 + c.shelfD) + 11} ${py(c.yc)}) rotate(-90)`} textAnchor="middle" fontSize={10} fill={C.sub} fontFamily={FONT}>fogas {cm(c.w)}</text>
        </g>) })()}

        {/* corridor corner shelves (L) */}
        {(() => { const c = CORNER_SHELF; return (
          <g stroke="#8a5a32" strokeWidth={1.2} fill="#ecd9c2">
            <path d={`M ${px(c.x0)} ${py(c.y0)} H ${px(c.x0 + c.armX)} V ${py(c.y0 + c.depth)} H ${px(c.x0 + c.depth)} V ${py(c.y0 + c.armY)} H ${px(c.x0)} Z`} />
          </g>) })()}
        <text x={px(CORNER_SHELF.x0 + CORNER_SHELF.depth + 0.08)} y={py(CORNER_SHELF.y0 + CORNER_SHELF.depth + 0.25)} fontSize={10} fill={C.sub} fontFamily={FONT}>polc</text>

        {/* living room set */}
        {(() => { const V = LIVING, s = V.sofa; return (
          <g stroke="#8a4f25" strokeWidth={1.1}>
            <rect x={px(V.rug.x1)} y={py(V.rug.y1)} width={(V.rug.x2 - V.rug.x1) * S} height={(V.rug.y2 - V.rug.y1) * S} fill="#eceeea" stroke="#b9bdb9" strokeDasharray="4 3" />
            <rect x={px(s.x1)} y={py(s.y1)} width={(s.x2 - s.x1) * S} height={(s.y2 - s.y1) * S} rx={4} fill="#e8cdb3" />
            <rect x={px(s.x2 - 0.2)} y={py(s.y1)} width={0.2 * S} height={(s.y2 - s.y1) * S} fill="#d9b08a" />
            <circle cx={px(V.table.x)} cy={py(V.table.y)} r={V.table.r * S} fill="#ead6bd" />
            {V.chairs.map((c, i) => (
              <rect key={i} x={px(c.x - 0.33)} y={py(c.y - 0.33)} width={0.66 * S} height={0.66 * S} rx={4} fill="#f4efe6"
                    transform={`rotate(${(c.rot * 180) / Math.PI} ${px(c.x)} ${py(c.y)})`} />
            ))}
            <circle cx={px(V.side.x)} cy={py(V.side.y)} r={V.side.r * S} fill="#ead6bd" />
            <circle cx={px(V.lamp.x)} cy={py(V.lamp.y)} r={0.18 * S} fill="#fbf3e4" />
          </g>) })()}
        <text x={px((LIVING.sofa.x1 + LIVING.sofa.x2) / 2 - 0.05)} y={py((LIVING.sofa.y1 + LIVING.sofa.y2) / 2)} textAnchor="middle" fontSize={10} fill={C.sub} fontFamily={FONT}
              transform={`rotate(-90 ${px((LIVING.sofa.x1 + LIVING.sofa.x2) / 2 - 0.05)} ${py((LIVING.sofa.y1 + LIVING.sofa.y2) / 2)})`}>kanapé 210</text>

        {/* bathroom fit-out */}
        {(() => { const B = BATH, wy = (B.wc.y1 + B.wc.y2) / 2, vy = (B.vanity.y1 + B.vanity.y2) / 2; return (
          <g stroke="#6b6b6b" strokeWidth={1.1}>
            <rect x={px(BOX_X1)} y={py(B.showerY)} width={(BOX_X2 - BOX_X1) * S} height={(BOX_Y2 - B.showerY) * S} fill="#e3e1d2" />
            <line x1={px(BOX_X1)} y1={py(B.showerY)} x2={px(BOX_X2)} y2={py(BOX_Y2)} strokeDasharray="3 3" strokeWidth={0.7} />
            <line x1={px(BOX_X1)} y1={py(B.showerY)} x2={px(B.glassX2)} y2={py(B.showerY)} stroke="#1b1b1b" strokeWidth={2.2} />
            <rect x={px(B.wc.x1)} y={py(B.wc.y1)} width={0.12 * S} height={(B.wc.y2 - B.wc.y1) * S} fill="#fff" />
            <ellipse cx={px(B.wc.x1 + 0.33)} cy={py(wy)} rx={0.21 * S} ry={0.17 * S} fill="#fff" />
            <rect x={px(B.vanity.x1)} y={py(B.vanity.y1)} width={(B.vanity.x2 - B.vanity.x1) * S} height={(B.vanity.y2 - B.vanity.y1) * S} fill="#ead6bd" />
            <circle cx={px(B.vanity.x1 + 0.25)} cy={py(vy)} r={0.17 * S} fill="#fff" />
          </g>) })()}
        <text x={px((BOX_X1 + BOX_X2) / 2)} y={py(BATH.showerY + 0.55)} textAnchor="middle" fontSize={10} fill={C.sub} fontFamily={FONT}>zuhany</text>

        {/* rooms */}
        <RoomTag x={3.55} y={1.2} name="Hálószoba" size={`${cm(ROOM1_W)} × ${cm(ROOM1_D)} · ${area1} m²`} note={`belmagasság ${cm(CEILING_H)}`} />
        <RoomTag x={VP_X + VP_T + stripW / 2} y={1.8} name="Folyosó" size={`${cm(stripW)} széles`} />
        <RoomTag x={1.75} y={8.4} name="Nappali" />

        {/* ── outer dims ── */}
        <HDim x1={0} x2={W} y={L} off={TO * S + 64} />
        {GABLE_SEGMENTS.map((g, i) => (
          <HDim key={i} x1={g.x1} x2={g.x2} y={L} off={TO * S + 28}
                color={g.type === 'window' ? C.opening : C.dim}
                label={g.type === 'beam' ? '' : undefined} />
        ))}
        <HDim x1={0} x2={TOP_WINDOW.x1} y={0} off={-(TO * S + 26)} />
        <HDim x1={TOP_WINDOW.x1} x2={TOP_WINDOW.x1 + TOP_WINDOW.w} y={0} off={-(TO * S + 26)} color={C.opening} label={`ablak ${cm(TOP_WINDOW.w)}`} />
        <HDim x1={TOP_WINDOW.x1 + TOP_WINDOW.w} x2={VP_X} y={0} off={-(TO * S + 26)} />
        <HDim x1={VP_X + VP_T} x2={CORRIDOR_WINDOW.x1} y={0} off={-(TO * S + 26)} />
        <HDim x1={CORRIDOR_WINDOW.x1} x2={CORRIDOR_WINDOW.x1 + CORRIDOR_WINDOW.w} y={0} off={-(TO * S + 26)} color={C.opening} label={cm(CORRIDOR_WINDOW.w)} />
        <HDim x1={CORRIDOR_WINDOW.x1 + CORRIDOR_WINDOW.w} x2={W} y={0} off={-(TO * S + 26)} />
        <HDim x1={VP_X + VP_T} x2={W} y={0} off={-(TO * S + 60)} />
        <HDim x1={VP_X} x2={VP_X + VP_T} y={0} off={-(TO * S + 60)} label={`fal ${cm(VP_T)}`} />
        <HDim x1={-TO} x2={W + TO} y={0} off={-(TO * S + 94)} label={`külső ${cm(W + 2 * TO)}`} />
        <VDim x={W} y1={0} y2={L} off={TO * S + 44} />
        <VDim x={W + TO} y1={-TO} y2={L + TO} off={TO * S + 165} label={`külső ${cm(L + 2 * TO)}`} />
        <VDim x={0} y1={0} y2={HP_Y} off={-(TO * S + 40)} />
        <VDim x={0} y1={HP_Y + HP_LIVING_T} y2={L} off={-(TO * S + 40)} />

        {/* ── inner dims ── */}
        <HDim x1={0} x2={ROOM1_W} y={HP_Y} off={-8} />
        <VDim x={VP_X + VP_T} y1={0} y2={VP_WALL_TOP} off={26} />
        <VDim x={VP_X + VP_T} y1={doorY1} y2={doorY2} off={26} color={C.opening} label={`ajtó ${cm(VP_DOOR_W)}`} />
        <HDim x1={0} x2={BOX.xOuterLeft} y={5.2} off={0} />
        <HDim x1={BOX_X1} x2={BOX_X2} y={BOX_Y1 + 0.17} off={0} />
        <VDim x={BOX_X1 + 1.0} y1={BOX_Y1} y2={BOX_Y2} off={0} />

        {/* electrics: lights (circle with a cross), switches (dot + tick), sockets (half circle), floor boxes (square) */}
        <g>
          {LIGHTS.filter(l => l.type !== 'purlinLed').map(l => {
            const x = px(l.x), y = py(Math.min(l.y, L)), r = l.type === 'cluster' ? 9 : l.type === 'drum' ? 8 : 5
            return <g key={l.id} stroke="#d08a1c" strokeWidth={1.2} fill="#fff7e6">
              <circle cx={x} cy={y} r={r} />
              <line x1={x - r * 0.7} y1={y - r * 0.7} x2={x + r * 0.7} y2={y + r * 0.7} />
              <line x1={x - r * 0.7} y1={y + r * 0.7} x2={x + r * 0.7} y2={y - r * 0.7} />
            </g>
          })}
          {LIGHTS.filter(l => l.type === 'purlinLed').map(l => {
            const x = l.side < 0 ? 0.45 : W - 0.45
            return <line key={l.id} x1={px(x)} y1={py(l.y1)} x2={px(x)} y2={py(l.y2)} stroke="#d08a1c" strokeWidth={1.5} strokeDasharray="2 3" />
          })}
          {SWITCHES.map(sw => {
            const x = px(sw.x), y = py(sw.y), d = sw.face[0] === '+' ? 1 : -1, ax = sw.face[1] === 'x'
            const tx = ax ? x + d * 9 : x, ty = ax ? y : y + d * 9
            return <g key={sw.id} stroke="#1f5fa8" fill="#1f5fa8">
              <line x1={x} y1={y} x2={tx} y2={ty} strokeWidth={1.2} />
              <circle cx={tx} cy={ty} r={3} />
              <line x1={tx} y1={ty} x2={tx + (ax ? 0 : 5)} y2={ty - (ax ? 5 : 0)} strokeWidth={1.2} />
            </g>
          })}
          {SOCKETS.map((so, i) => {
            const x = px(so.x), y = py(Math.min(so.y, L + 0.2))
            if (so.floor) return <rect key={i} x={x - 4} y={y - 4} width={8} height={8} fill="none" stroke="#2e8b57" strokeWidth={1.3} />
            const d = so.face[0] === '+' ? 1 : -1, ax = so.face[1] === 'x'
            const cx = ax ? x + d * 5 : x, cy = ax ? y : y + d * 5
            const a0 = ax ? (d > 0 ? -90 : 90) : (d > 0 ? 180 : 0)
            const rad = t => (t * Math.PI) / 180
            const p1 = [cx + 5 * Math.cos(rad(a0)), cy + 5 * Math.sin(rad(a0))], p2 = [cx + 5 * Math.cos(rad(a0 + 180)), cy + 5 * Math.sin(rad(a0 + 180))]
            return <path key={i} d={`M ${p1[0]} ${p1[1]} A 5 5 0 0 1 ${p2[0]} ${p2[1]} Z`} fill={so.ip ? '#bfe3cc' : '#fff'} stroke="#2e8b57" strokeWidth={1.3} />
          })}
        </g>

        {/* notes */}
        <g fontFamily={FONT} fontSize={11} fill={C.sub}>
          <text x={ML} y={svgH - 124}>Galéria padló +{cm(STAIR.top)} (szaggatott): mindkét oldalon a gerendáig (198-as fal síkja); a lépcső fölött nyitott, kivéve az alsó {LOFT.overSteps} fokot (belmagasság az {LOFT.overSteps}. fok fölött {cm(LOFT.bottom - LOFT.overSteps * STAIR.rise)}).</text>
          <text x={ML} y={svgH - 106}>Hálószoba és folyosó ablaka: a padlótól {cm(CORRIDOR_WINDOW.sill)}, a plafontól {cm(CEILING_H - CORRIDOR_WINDOW.top)} cm (ablak {cm(CORRIDOR_WINDOW.top - CORRIDOR_WINDOW.sill)} magas).</text>
          <text x={ML} y={svgH - 88}>Üvegfal: alsó sor {cm(GABLE_WIN_H)} magas, {cm(GABLE_BEAM)} cm-es gerendák között; fölötte gerenda ({cm(GABLE_TRANSOM.h0)}–{cm(GABLE_TRANSOM.h1)}), felette a 9–12. ablak a tetőig.</text>
          <text x={ML} y={svgH - 70}>Belmagasság {cm(CEILING_H)} és ajtómagasság {cm(DOOR_H)} a 10 cm-es esztrich tetejétől mérve.</text>
          <text x={ML} y={svgH - 52}>Tető: A-frame, 60° — a hosszanti oldalfalak maga a tető, az esztrich aljáig fut le.</text>
          <text x={ML} y={svgH - 34} fill={C.unsure}>Narancs: a rajzról nem egyértelmű, egyeztetni kell.</text>
          <text x={ML} y={svgH - 16}>Villany: <tspan fill="#d08a1c">⊗ lámpa (pontozott: LED a szelemenen)</tspan> · <tspan fill="#1f5fa8">● kapcsoló</tspan> · <tspan fill="#2e8b57">◗ konnektor (zöld: IP44), □ padlódoboz</tspan></text>
        </g>
      </svg>
    </div>
  )
}
