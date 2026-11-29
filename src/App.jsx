import FloorPlan from './FloorPlan'

export default function App() {
  return (
    <div style={{ minHeight: '100vh', background: '#eeeae4' }}>
      <nav style={{
        padding: '14px 24px', background: '#fff', borderBottom: '1px solid #e5e0d8',
        fontFamily: "'Helvetica Neue', Arial, sans-serif", fontWeight: 700, fontSize: 16, color: '#1a1a2e',
      }}>
        Norka háza · Alaprajz
      </nav>
      <FloorPlan />
    </div>
  )
}
