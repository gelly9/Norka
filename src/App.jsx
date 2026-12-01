import { useState } from 'react'
import FloorPlan from './FloorPlan'
import House3D from './House3D'

const TABS = [
  { id: 'plan', label: 'Alaprajz' },
  { id: '3d',   label: '3D' },
]

export default function App() {
  const [view, setViewState] = useState(() => ((location.hash === '#3d' || location.hash === '#walk') ? '3d' : 'plan'))
  const setView = v => { setViewState(v); history.replaceState(null, '', v === '3d' ? '#3d' : location.pathname) }
  return (
    <div style={{ minHeight: '100vh', background: '#eeeae4' }}>
      <nav style={{
        display: 'flex', alignItems: 'center', padding: '12px 16px', background: '#fff',
        borderBottom: '1px solid #e5e0d8', position: 'sticky', top: 0, zIndex: 10,
        fontFamily: "'Helvetica Neue', Arial, sans-serif",
      }}>
        <div style={{ fontWeight: 700, fontSize: 16, color: '#1a1a2e', marginRight: 24 }}>Norka háza</div>
        {TABS.map(t => (
          <button key={t.id} onClick={() => setView(t.id)} style={{
            padding: '8px 18px', marginRight: 4, border: 'none', borderRadius: 6, cursor: 'pointer',
            background: view === t.id ? '#1a1a2e' : 'transparent',
            color: view === t.id ? '#fff' : '#374151', fontSize: 13, fontWeight: 500, fontFamily: 'inherit',
          }}>{t.label}</button>
        ))}
      </nav>
      {view === 'plan' && <FloorPlan />}
      {view === '3d' && <div style={{ padding: 16 }}><House3D /></div>}
    </div>
  )
}
