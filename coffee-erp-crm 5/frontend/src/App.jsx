import { BrowserRouter, Routes, Route, Navigate, NavLink } from 'react-router-dom'
import { AuthProvider, useAuth } from './hooks/useAuth.jsx'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Batches from './pages/Batches.jsx'
import BatchForm from './pages/BatchForm.jsx'
import Procurement from './pages/Procurement.jsx'
import Processing from './pages/Processing.jsx'
import Costing from './pages/Costing.jsx'
import Inventory from './pages/Inventory.jsx'
import Sales from './pages/Sales.jsx'
import Expenses from './pages/Expenses.jsx'
import Reports from './pages/Reports.jsx'
// CRM
import CRMDashboard from './pages/CRMDashboard.jsx'
import Contacts from './pages/Contacts.jsx'
import ContactDetail from './pages/ContactDetail.jsx'
import Pipeline from './pages/Pipeline.jsx'
import Tasks from './pages/Tasks.jsx'
import Quotations from './pages/Quotations.jsx'
import Orders from './pages/Orders.jsx'

const ERP_NAV = [
  { to: '/',            icon: '📊', label: 'Dashboard' },
  { to: '/batches',     icon: '📦', label: 'Batches' },
  { to: '/procurement', icon: '🌿', label: 'Procurement' },
  { to: '/processing',  icon: '⚙️',  label: 'Processing' },
  { to: '/costing',     icon: '🧮', label: 'Costing' },
  { to: '/inventory',   icon: '🏭', label: 'Inventory' },
  { to: '/sales',       icon: '☕', label: 'Sales' },
  { to: '/expenses',    icon: '💰', label: 'Expenses' },
  { to: '/reports',     icon: '📄', label: 'Reports' },
]

const CRM_NAV = [
  { to: '/crm',              icon: '🤝', label: 'CRM Dashboard' },
  { to: '/crm/contacts',     icon: '👥', label: 'Contacts' },
  { to: '/crm/pipeline',     icon: '🎯', label: 'Pipeline' },
  { to: '/crm/tasks',        icon: '✅', label: 'Tasks' },
  { to: '/crm/quotations',   icon: '📋', label: 'Quotations' },
  { to: '/crm/orders',       icon: '🛒', label: 'Orders' },
]

const navStyle = isActive => ({
  display: 'flex', alignItems: 'center', gap: 10,
  padding: '9px 20px', fontSize: 13, fontWeight: 500,
  color: isActive ? '#95d5b2' : 'rgba(255,255,255,0.72)',
  background: isActive ? 'rgba(255,255,255,0.08)' : 'transparent',
  borderLeft: isActive ? '3px solid #52b788' : '3px solid transparent',
  transition: 'all 0.15s',
})

function Sidebar() {
  const { user, logout } = useAuth()
  return (
    <aside style={{
      width: 'var(--sidebar-w)', background: 'var(--primary)',
      minHeight: '100vh', display: 'flex', flexDirection: 'column',
      position: 'fixed', top: 0, left: 0, bottom: 0, overflowY: 'auto'
    }}>
      <div style={{ padding: '20px 20px 14px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
        <div style={{ fontSize: 20, fontWeight: 800, color: '#fff', letterSpacing: '-0.5px' }}>☕ Coffee ERP</div>
        <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.45)', marginTop: 2 }}>ERP + CRM Platform</div>
      </div>

      {/* ERP Section */}
      <div style={{ padding: '10px 20px 4px', fontSize: 10, fontWeight: 700, color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase', letterSpacing: 1, marginTop: 6 }}>
        Operations
      </div>
      <nav>
        {ERP_NAV.map(n => (
          <NavLink key={n.to} to={n.to} end={n.to === '/'}
            style={({ isActive }) => navStyle(isActive)}>
            <span>{n.icon}</span>{n.label}
          </NavLink>
        ))}
      </nav>

      {/* CRM Section */}
      <div style={{ padding: '10px 20px 4px', fontSize: 10, fontWeight: 700, color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase', letterSpacing: 1, marginTop: 8, borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 14 }}>
        CRM
      </div>
      <nav>
        {CRM_NAV.map(n => (
          <NavLink key={n.to} to={n.to} end={n.to === '/crm'}
            style={({ isActive }) => navStyle(isActive)}>
            <span>{n.icon}</span>{n.label}
          </NavLink>
        ))}
      </nav>

      <div style={{ flex: 1 }} />
      <div style={{ padding: '14px 20px', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
        <div style={{ color: '#95d5b2', fontSize: 12, fontWeight: 600 }}>{user?.full_name || user?.username}</div>
        <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 11, marginBottom: 8, textTransform: 'capitalize' }}>{user?.role}</div>
        <button onClick={logout} className="btn btn-ghost btn-sm"
          style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.2)', width: '100%', justifyContent: 'center' }}>
          Sign Out
        </button>
      </div>
    </aside>
  )
}

function Layout({ children }) {
  return (
    <div style={{ display: 'flex' }}>
      <Sidebar />
      <main style={{ marginLeft: "var(--sidebar-w)", flex: 1, padding: '28px 32px', minHeight: '100vh' }}>
        {children}
      </main>
    </div>
  )
}

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <div style={{ display:'flex', justifyContent:'center', alignItems:'center', height:'100vh' }}><div className="spinner" /></div>
  if (!user) return <Navigate to="/login" replace />
  return <Layout>{children}</Layout>
}

const P = ({ children }) => <ProtectedRoute>{children}</ProtectedRoute>

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          {/* ERP */}
          <Route path="/"                   element={<P><Dashboard /></P>} />
          <Route path="/batches"            element={<P><Batches /></P>} />
          <Route path="/batches/new"        element={<P><BatchForm /></P>} />
          <Route path="/batches/:id/edit"   element={<P><BatchForm /></P>} />
          <Route path="/procurement"        element={<P><Procurement /></P>} />
          <Route path="/processing"         element={<P><Processing /></P>} />
          <Route path="/costing"            element={<P><Costing /></P>} />
          <Route path="/inventory"          element={<P><Inventory /></P>} />
          <Route path="/sales"              element={<P><Sales /></P>} />
          <Route path="/expenses"           element={<P><Expenses /></P>} />
          <Route path="/reports"            element={<P><Reports /></P>} />
          {/* CRM */}
          <Route path="/crm"                      element={<P><CRMDashboard /></P>} />
          <Route path="/crm/contacts"             element={<P><Contacts /></P>} />
          <Route path="/crm/contacts/:id"         element={<P><ContactDetail /></P>} />
          <Route path="/crm/pipeline"             element={<P><Pipeline /></P>} />
          <Route path="/crm/tasks"                element={<P><Tasks /></P>} />
          <Route path="/crm/quotations"           element={<P><Quotations /></P>} />
          <Route path="/crm/orders"               element={<P><Orders /></P>} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
// Build: 1777160807
