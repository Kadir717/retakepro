import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import ReactDOM from 'react-dom/client'
import {
  BrowserRouter, Navigate, NavLink, Route, Routes, useNavigate
} from 'react-router-dom'
import {
  Boxes, Building2, CloudCog, LayoutDashboard,
  LogOut, Package, Settings, ShoppingCart, Users,
  Warehouse, Activity, Globe, Shield, Zap,
  Server, Lock, TrendingUp, ArrowUpRight
} from 'lucide-react'
import './styles.css'

// ── Types ──────────────────────────────────────────────
type User = { id: number; fullName: string; email: string; role: string; department: string }
type Auth = { user: User | null; login: (e: string, p: string) => Promise<void>; logout: () => void }

// ── Context ────────────────────────────────────────────
const AuthCtx = createContext<Auth | null>(null)

// ── API helpers ────────────────────────────────────────
const apiBase = '/api'
const token = () => localStorage.getItem('cw_token')

async function req<T>(path: string, opts: RequestInit = {}): Promise<T> {
  const h: Record<string, string> = { 'Content-Type': 'application/json', ...(opts.headers as any || {}) }
  if (token()) h.Authorization = 'Bearer ' + token()
  const r = await fetch(apiBase + path, { ...opts, headers: h })
  if (!r.ok) throw new Error(await r.text())
  return r.json()
}

// ── Auth provider ──────────────────────────────────────
function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  useEffect(() => {
    if (token()) req<User>('/auth/me').then(setUser).catch(() => localStorage.removeItem('cw_token'))
  }, [])
  const v = useMemo(() => ({
    user,
    async login(email: string, password: string) {
      const r = await req<{ token: string; user: User }>('/auth/login', {
        method: 'POST', body: JSON.stringify({ email, password })
      })
      localStorage.setItem('cw_token', r.token)
      setUser(r.user)
    },
    logout() { localStorage.removeItem('cw_token'); setUser(null) }
  }), [user])
  return <AuthCtx.Provider value={v}>{children}</AuthCtx.Provider>
}

function useAuth() {
  const c = useContext(AuthCtx)
  if (!c) throw new Error('no auth')
  return c
}

// ── Animated Background ────────────────────────────────
function AnimatedBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animId: number
    let w = 0, h = 0

    // Particles
    const particles: Array<{
      x: number; y: number; vx: number; vy: number;
      size: number; opacity: number; color: string; pulse: number; pulseSpeed: number;
    }> = []

    const colors = [
      'rgba(59,130,246,', 'rgba(99,102,241,', 'rgba(139,92,246,',
      'rgba(16,185,129,', 'rgba(6,182,212,'
    ]

    function resize() {
      w = canvas!.width = window.innerWidth
      h = canvas!.height = window.innerHeight
    }

    function initParticles() {
      particles.length = 0
      const count = Math.min(120, Math.floor((w * h) / 14000))
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.3,
          vy: (Math.random() - 0.5) * 0.3,
          size: Math.random() * 1.5 + 0.3,
          opacity: Math.random() * 0.5 + 0.1,
          color: colors[Math.floor(Math.random() * colors.length)],
          pulse: Math.random() * Math.PI * 2,
          pulseSpeed: Math.random() * 0.02 + 0.005
        })
      }
    }

    resize()
    initParticles()
    window.addEventListener('resize', () => { resize(); initParticles() })

    let frame = 0
    function draw() {
      if (!ctx) return
      ctx.clearRect(0, 0, w, h)
      frame++

      // Draw connections between nearby particles
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x
          const dy = particles[i].y - particles[j].y
          const dist = Math.sqrt(dx * dx + dy * dy)
          if (dist < 120) {
            const alpha = (1 - dist / 120) * 0.08
            ctx.beginPath()
            ctx.strokeStyle = `rgba(59,130,246,${alpha})`
            ctx.lineWidth = 0.5
            ctx.moveTo(particles[i].x, particles[i].y)
            ctx.lineTo(particles[j].x, particles[j].y)
            ctx.stroke()
          }
        }
      }

      // Draw particles
      for (const p of particles) {
        p.x += p.vx
        p.y += p.vy
        p.pulse += p.pulseSpeed

        if (p.x < 0) p.x = w
        if (p.x > w) p.x = 0
        if (p.y < 0) p.y = h
        if (p.y > h) p.y = 0

        const pulsedOpacity = p.opacity * (0.7 + 0.3 * Math.sin(p.pulse))
        const pulsedSize = p.size * (0.8 + 0.2 * Math.sin(p.pulse * 1.3))

        ctx.beginPath()
        ctx.arc(p.x, p.y, pulsedSize, 0, Math.PI * 2)
        ctx.fillStyle = `${p.color}${pulsedOpacity})`
        ctx.fill()

        // Glow for larger particles
        if (p.size > 1.2) {
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, pulsedSize * 4)
          grad.addColorStop(0, `${p.color}${pulsedOpacity * 0.3})`)
          grad.addColorStop(1, `${p.color}0)`)
          ctx.beginPath()
          ctx.arc(p.x, p.y, pulsedSize * 4, 0, Math.PI * 2)
          ctx.fillStyle = grad
          ctx.fill()
        }
      }

      animId = requestAnimationFrame(draw)
    }

    draw()
    return () => { cancelAnimationFrame(animId); window.removeEventListener('resize', resize) }
  }, [])

  return (
    <div className="bg-canvas">
      <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
      <div className="orb orb-1" />
      <div className="orb orb-2" />
      <div className="orb orb-3" />
      <div className="orb orb-4" />
      <div className="orb orb-5" />
      <div className="bg-grid" />
      <div className="aurora" />
      <div className="bg-scanline" />
    </div>
  )
}

// ── Shared UI components ───────────────────────────────
function Pill({ v }: { v: string }) {
  const cls = 'pill ' + v.toLowerCase().replace(/_/g, '-')
  return <span className={cls}>{v.replace(/_/g, ' ')}</span>
}

function Loading() {
  return <div className="loading"><div className="spinner" /><span>Loading data…</span></div>
}

function PageHeader({
  breadcrumb, title, desc, action
}: {
  breadcrumb: string; title: string; desc?: string; action?: React.ReactNode
}) {
  return (
    <div className="page-top">
      <div className="page-top-left">
        <div className="page-breadcrumb">{breadcrumb}</div>
        <div className="page-title">{title}</div>
        {desc && <div className="page-desc">{desc}</div>}
      </div>
      {action}
    </div>
  )
}

function Table({ heads, rows }: { heads: string[]; rows: React.ReactNode[][] }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>{heads.map(h => <th key={h}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ── Login page ─────────────────────────────────────────
function Login() {
  const { login } = useAuth()
  const nav = useNavigate()
  const [email, setEmail] = useState('admin@cloudware.local')
  const [password, setPassword] = useState('admin123')
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setErr('')
    setLoading(true)
    try {
      await login(email, password)
      nav('/')
    } catch {
      setErr('Incorrect email or password.')
    } finally {
      setLoading(false)
    }
  }

  const accounts = [
    { role: 'Admin', email: 'admin@cloudware.local', pass: 'admin123' },
    { role: 'Warehouse', email: 'warehouse@cloudware.local', pass: 'warehouse123' },
    { role: 'Sales', email: 'sales@cloudware.local', pass: 'sales123' },
  ]

  return (
    <>
      <AnimatedBackground />
      <div className="login">
        <div className="login-left">
          <div className="login-grid" />

          <div className="login-logo">
            <div className="login-logo-icon">☁</div>
            <div>
              <div style={{ fontWeight: 700, fontFamily: 'Syne, sans-serif' }}>Retake Pro</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Cloud Operations Platform</div>
            </div>
          </div>

          <div className="login-hero">
            <div className="login-badge">BTEC Unit 6 · Cloud Networking</div>
            <h1 className="login-title">
              <strong>ERP, CRM &amp; WMS</strong><br />
              in one secure<br />cloud platform.
            </h1>
            <p className="login-desc">
              A wholesale clothing company migrates its business operations
              into a VPC-based cloud network with load balancing, role-based
              access and real-time monitoring.
            </p>
            <div className="login-modules">
              {[
                { dot: '#10b981', label: 'ERP Orders' },
                { dot: '#3b82f6', label: 'CRM Customers' },
                { dot: '#8b5cf6', label: 'WMS Inventory' },
                { dot: '#f59e0b', label: 'Load Balancer' },
              ].map(m => (
                <div key={m.label} className="login-module">
                  <div className="login-module-dot" style={{ background: m.dot, boxShadow: `0 0 6px ${m.dot}` }} />
                  {m.label}
                </div>
              ))}
            </div>
          </div>

          <div className="login-footer">
            <div className="login-footer-text">
              VPC · Private subnets · Nginx gateway · PostgreSQL
            </div>
          </div>
        </div>

        <div className="login-right">
          <div className="login-form-wrap">
            <h2 className="login-form-title">Sign in</h2>
            <p className="login-form-sub">Access your cloud operations console.</p>

            <form onSubmit={submit}>
              <div className="field">
                <label>Email address</label>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" />
              </div>
              <div className="field">
                <label>Password</label>
                <input type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" />
              </div>
              {err && <div className="error-msg">{err}</div>}
              <button type="submit" className="btn-primary" disabled={loading}>
                {loading ? 'Signing in…' : 'Sign in →'}
              </button>
            </form>

            <div className="login-demo-accounts">
              <div className="login-demo-header">Demo accounts</div>
              {accounts.map(a => (
                <div key={a.role} className="login-demo-row"
                  style={{ cursor: 'pointer' }}
                  onClick={() => { setEmail(a.email); setPassword(a.pass) }}
                >
                  {a.email} <span>{a.role}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

// ── Sidebar nav config ─────────────────────────────────
const NAV = [
  {
    group: 'Overview',
    links: [
      { to: '/', label: 'Dashboard', Icon: LayoutDashboard },
    ]
  },
  {
    group: 'Business',
    links: [
      { to: '/orders', label: 'ERP Orders', Icon: ShoppingCart },
      { to: '/products', label: 'Products', Icon: Package },
      { to: '/customers', label: 'CRM Customers', Icon: Building2 },
    ]
  },
  {
    group: 'Warehouse',
    links: [
      { to: '/inventory', label: 'WMS Inventory', Icon: Boxes },
      { to: '/warehouses', label: 'Warehouses', Icon: Warehouse },
    ]
  },
  {
    group: 'Infrastructure',
    links: [
      { to: '/cloud', label: 'Cloud Network', Icon: CloudCog },
      { to: '/users', label: 'Users & Roles', Icon: Users },
      { to: '/settings', label: 'Settings', Icon: Settings },
    ]
  },
]

// ── Shell layout ───────────────────────────────────────
function Shell() {
  const { user, logout } = useAuth()
  const nav = useNavigate()

  if (!user) return <Navigate to="/login" />

  const initials = user.fullName.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()

  return (
    <>
      <AnimatedBackground />
      <div className="shell">
        <aside className="sidebar">
          <div className="sidebar-brand">
            <div className="brand-icon">☁</div>
            <div>
              <div className="brand-name">Retake Pro</div>
              <div className="brand-sub">Cloud Platform</div>
            </div>
          </div>

          <div className="sidebar-section">
            {NAV.map(group => (
              <div key={group.group}>
                <div className="sidebar-group-label">{group.group}</div>
                {group.links.map(({ to, label, Icon }) => (
                  <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
                    <Icon size={15} />
                    {label}
                  </NavLink>
                ))}
              </div>
            ))}
          </div>

          <div className="sidebar-footer">
            <div className="user-card">
              <div className="user-avatar">{initials}</div>
              <div className="user-info">
                <div className="user-name">{user.fullName}</div>
                <div className="user-role">{user.role}</div>
              </div>
              <button className="logout-btn" title="Sign out" onClick={() => { logout(); nav('/login') }}>
                <LogOut size={14} />
              </button>
            </div>
          </div>
        </aside>

        <div className="main-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/products" element={<Products />} />
            <Route path="/inventory" element={<Inventory />} />
            <Route path="/warehouses" element={<Warehouses />} />
            <Route path="/customers" element={<Customers />} />
            <Route path="/cloud" element={<CloudPage />} />
            <Route path="/users" element={<UsersPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
        </div>
      </div>
    </>
  )
}

// ── Dashboard ──────────────────────────────────────────
function Dashboard() {
  const [d, setD] = useState<any>(null)
  useEffect(() => { req('/dashboard/summary').then(setD) }, [])

  if (!d) return (
    <>
      <PageHeader breadcrumb="Overview" title="Executive Dashboard" />
      <div className="page-body"><Loading /></div>
    </>
  )

  const maxCount = Math.max(...Object.values(d.ordersByStatus as Record<string, number>).map(Number), 1)

  const areaColor: Record<string, string> = {
    Cloud: '#3b82f6', WMS: '#10b981', CRM: '#8b5cf6', ERP: '#f59e0b'
  }

  return (
    <>
      <PageHeader
        breadcrumb="Overview"
        title="Executive Dashboard"
        desc="Live overview of ERP, CRM, WMS and cloud infrastructure."
      />
      <div className="page-body">
        {/* Stats */}
        <div className="stats-grid">
          {[
            { label: 'Total Orders', value: d.totalOrders, icon: '📦' },
            { label: 'Active Orders', value: d.activeOrders, icon: '⚡' },
            { label: 'Customers', value: d.customers, icon: '🏢' },
            { label: 'Products', value: d.products, icon: '🎁' },
            { label: 'Stock Units', value: Number(d.totalStock).toLocaleString(), icon: '📊' },
            { label: 'Revenue', value: '$' + Number(d.revenue).toLocaleString(), icon: '💰' },
          ].map(s => (
            <div key={s.label} className="stat-card">
              <div className="stat-label">{s.label}</div>
              <div className="stat-value">{s.value}</div>
            </div>
          ))}
        </div>

        {/* Two-column grid */}
        <div className="dash-grid">
          <div className="card">
            <div className="card-title">Order pipeline</div>
            {Object.entries(d.ordersByStatus as Record<string, number>).map(([k, v]) => (
              <div key={k} className="status-bar-row">
                <div className="status-bar-label">{k}</div>
                <div className="status-bar-track">
                  <div className="status-bar-fill" style={{ width: Math.max(4, (Number(v) / maxCount) * 100) + '%' }} />
                </div>
                <div className="status-bar-count">{String(v)}</div>
              </div>
            ))}
          </div>

          <div className="card">
            <div className="card-title">Cloud instance</div>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12, lineHeight: 1.6 }}>
              API served through the Nginx gateway / load balancer.
            </p>
            <div className="instance-chip">
              <div className="instance-dot" />
              {d.instanceId}
            </div>
          </div>
        </div>

        {/* Activity feed */}
        <div className="card">
          <div className="card-title">Recent activity</div>
          {d.latestActivities.map((a: any, i: number) => (
            <div key={i} className="activity-item" style={{ animationDelay: `${i * 0.05}s` }}>
              <div className="activity-icon" style={{
                background: (areaColor[a.area] || '#6b7fa0') + '18',
                color: areaColor[a.area] || '#6b7fa0',
                border: `1px solid ${(areaColor[a.area] || '#6b7fa0')}22`
              }}>
                {a.area === 'Cloud' ? <Server size={13} /> :
                  a.area === 'WMS' ? <Boxes size={13} /> :
                    a.area === 'CRM' ? <Building2 size={13} /> :
                      <ShoppingCart size={13} />}
              </div>
              <div className="activity-content">
                <div className="activity-action">{a.action}</div>
                <div className="activity-desc">{a.description}</div>
              </div>
              <Pill v={a.area} />
            </div>
          ))}
        </div>
      </div>
    </>
  )
}

// ── Orders ─────────────────────────────────────────────
function Orders() {
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const load = () => req<any[]>('/orders').then(r => { setRows(r); setLoading(false) })
  useEffect(() => { void load() }, [])

  async function upd(id: number, status: string) {
    await req('/orders/' + id + '/status', { method: 'PATCH', body: JSON.stringify({ status }) })
    load()
  }

  const statuses = ['NEW', 'CONFIRMED', 'PICKING', 'PACKED', 'SHIPPED', 'DELIVERED', 'CANCELLED']

  return (
    <>
      <PageHeader
        breadcrumb="ERP"
        title="Orders"
        desc="Manage wholesale orders from new request to delivery."
      />
      <div className="page-body">
        {loading ? <Loading /> : (
          <Table
            heads={['Order', 'Customer', 'Status', 'Priority', 'City', 'Total', 'Update status']}
            rows={rows.map(o => [
              <><b>{o.orderNumber}</b><small>{o.items.join(', ')}</small></>,
              o.customerName,
              <Pill v={o.status} />,
              <span style={{ color: o.priority === 'HIGH' ? 'var(--yellow)' : 'var(--text-muted)', fontSize: 12, fontWeight: 700 }}>{o.priority}</span>,
              o.deliveryCity,
              <span style={{ fontWeight: 700, fontFamily: 'Syne, sans-serif' }}>${Number(o.totalAmount).toLocaleString()}</span>,
              <select value={o.status} onChange={e => upd(o.id, e.target.value)}>
                {statuses.map(s => <option key={s}>{s}</option>)}
              </select>
            ])}
          />
        )}
      </div>
    </>
  )
}

// ── Products ───────────────────────────────────────────
function Products() {
  const [rows, setRows] = useState<any[]>([])
  const [name, setName] = useState('')
  const [sku, setSku] = useState('')
  const load = () => req<any[]>('/products').then(setRows)
  useEffect(() => { void load() }, [])

  async function add() {
    if (!name || !sku) return
    await req('/products', {
      method: 'POST',
      body: JSON.stringify({ sku, name, category: 'New Collection', sizeRange: 'S-XL', season: 'All season', wholesalePrice: 12.5, minimumStock: 100 })
    })
    setName(''); setSku(''); load()
  }

  return (
    <>
      <PageHeader
        breadcrumb="ERP"
        title="Products"
        desc="Central product catalogue shared across ERP and WMS."
        action={
          <div className="form-row">
            <input placeholder="SKU" value={sku} onChange={e => setSku(e.target.value)} style={{ width: 120 }} />
            <input placeholder="Product name" value={name} onChange={e => setName(e.target.value)} style={{ width: 200 }} />
            <button className="btn btn-solid" onClick={add}>Add product</button>
          </div>
        }
      />
      <div className="page-body">
        <div className="product-grid">
          {rows.map((p, i) => (
            <div key={p.id} className="product-card" style={{ animationDelay: `${i * 0.05}s` }}>
              <div className="product-card-sku">{p.sku}</div>
              <h3>{p.name}</h3>
              <div className="meta">{p.category} · {p.sizeRange} · {p.season}</div>
              <div className="price">${p.wholesalePrice.toFixed(2)}</div>
              <div className="min-stock">Min. stock: {p.minimumStock.toLocaleString()} units</div>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}

// ── Inventory ──────────────────────────────────────────
function Inventory() {
  const [rows, setRows] = useState<any[]>([])
  const [products, setProducts] = useState<any[]>([])
  const [warehouses, setWarehouses] = useState<any[]>([])
  const [pid, setPid] = useState(1)
  const [wid, setWid] = useState(1)
  const [delta, setDelta] = useState(20)

  async function load() {
    const [inv, prods, wares] = await Promise.all([
      req<any[]>('/inventory'),
      req<any[]>('/products'),
      req<any[]>('/inventory/warehouses'),
    ])
    setRows(inv); setProducts(prods); setWarehouses(wares)
    if (prods.length) setPid(prods[0].id)
    if (wares.length) setWid(wares[0].id)
  }

  useEffect(() => { void load() }, [])

  async function adjust() {
    await req('/inventory/adjust', {
      method: 'POST',
      body: JSON.stringify({ productId: pid, warehouseId: wid, quantityDelta: delta, reason: 'Manual correction' })
    })
    load()
  }

  return (
    <>
      <PageHeader
        breadcrumb="WMS"
        title="Inventory"
        desc="Stock levels, reserved quantities and warehouse health."
        action={
          <div className="form-row">
            <select value={pid} onChange={e => setPid(+e.target.value)}>
              {products.map(p => <option value={p.id} key={p.id}>{p.sku}</option>)}
            </select>
            <select value={wid} onChange={e => setWid(+e.target.value)}>
              {warehouses.map(w => <option value={w.id} key={w.id}>{w.name}</option>)}
            </select>
            <input type="number" value={delta} onChange={e => setDelta(+e.target.value)} style={{ width: 80 }} />
            <button className="btn btn-solid" onClick={adjust}>Adjust stock</button>
          </div>
        }
      />
      <div className="page-body">
        <Table
          heads={['SKU', 'Product', 'Warehouse', 'Quantity', 'Reserved', 'Available', 'Status']}
          rows={rows.map(i => [
            <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 12, color: 'var(--accent)', fontWeight: 600 }}>{i.sku}</span>,
            i.productName,
            i.warehouse,
            i.quantity.toLocaleString(),
            i.reservedQuantity.toLocaleString(),
            <b style={{ fontFamily: 'Syne, sans-serif' }}>{i.availableQuantity.toLocaleString()}</b>,
            <Pill v={i.stockStatus} />
          ])}
        />
      </div>
    </>
  )
}

// ── Warehouses ─────────────────────────────────────────
function Warehouses() {
  const [rows, setRows] = useState<any[]>([])
  useEffect(() => { req<any[]>('/inventory/warehouses').then(setRows) }, [])

  return (
    <>
      <PageHeader
        breadcrumb="WMS"
        title="Warehouses"
        desc="Regional warehouses connected to the cloud through secure site-to-site VPN."
      />
      <div className="page-body">
        <div className="product-grid">
          {rows.map((w, i) => (
            <div key={w.id} className="product-card" style={{ animationDelay: `${i * 0.07}s` }}>
              <div className="product-card-sku">{w.code}</div>
              <h3>{w.name}</h3>
              <div className="meta">{w.address}</div>
              <div className="price" style={{ fontSize: 20 }}>{Number(w.capacityUnits).toLocaleString()} units</div>
              <div className="min-stock">{w.city} · {w.active ? '✓ Active' : '✗ Inactive'}</div>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}

// ── Customers ──────────────────────────────────────────
function Customers() {
  const [rows, setRows] = useState<any[]>([])
  const [company, setCompany] = useState('')
  const load = () => req<any[]>('/customers').then(setRows)
  useEffect(() => { void load() }, [])

  async function add() {
    if (!company) return
    await req('/customers', { method: 'POST', body: JSON.stringify({ companyName: company }) })
    setCompany(''); load()
  }

  return (
    <>
      <PageHeader
        breadcrumb="CRM"
        title="Customers"
        desc="Customer profiles, segments and credit limits."
        action={
          <div className="form-row">
            <input placeholder="Company name" value={company} onChange={e => setCompany(e.target.value)} style={{ width: 220 }} />
            <button className="btn btn-solid" onClick={add}>Add customer</button>
          </div>
        }
      />
      <div className="page-body">
        <div className="product-grid">
          {rows.map((c, i) => (
            <div key={c.id} className="product-card" style={{ animationDelay: `${i * 0.05}s` }}>
              <h3>{c.companyName}</h3>
              <div className="meta">{c.segment}</div>
              <div className="meta" style={{ marginTop: 6 }}>{c.contactPerson}</div>
              <div className="meta">{c.email}</div>
              <div className="meta">{c.city}</div>
              <div className="price" style={{ fontSize: 20, marginTop: 12 }}>
                ${Number(c.creditLimit).toLocaleString()}
              </div>
              <div className="min-stock">Credit limit</div>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}

// ── Cloud Network ──────────────────────────────────────
function CloudPage() {
  const [overview, setOverview] = useState<any>(null)
  const [lbResults, setLbResults] = useState<any[]>([])
  const [testing, setTesting] = useState(false)

  useEffect(() => { req('/network/overview').then(setOverview) }, [])

  async function testLb() {
    setTesting(true)
    const results: any[] = []
    for (let i = 0; i < 8; i++) {
      results.push(await req('/network/instance'))
    }
    setLbResults(results)
    setTesting(false)
  }

  return (
    <>
      <PageHeader
        breadcrumb="Infrastructure"
        title="Cloud Network"
        desc="VPC architecture with public/private subnets, load balancing, VPN and firewall."
        action={
          <button className="btn btn-solid" onClick={testLb} disabled={testing}>
            <Activity size={14} />
            {testing ? 'Testing…' : 'Test load balancer'}
          </button>
        }
      />
      <div className="page-body">
        {/* Network diagram */}
        <div className="card">
          <div className="card-title"><Globe size={14} style={{ marginRight: 8 }} />Network topology</div>
          <div className="network-diagram">
            <div className="net-node net-accent">
              Internet Users
              <small>Public traffic via HTTPS</small>
            </div>
            <div className="net-connector" />
            <div className="net-node net-accent">
              Public Subnet — Nginx Gateway
              <small>Load Balancer · SSL termination</small>
            </div>
            <div className="net-connector" />
            <div className="net-row">
              <div className="net-node net-green">
                Backend A
                <small>Private API subnet</small>
              </div>
              <div className="net-node net-green">
                Backend B
                <small>Scaled replica</small>
              </div>
            </div>
            <div className="net-connector" />
            <div className="net-node" style={{ borderColor: 'rgba(139,92,246,0.35)', background: 'rgba(139,92,246,0.07)', color: '#c4b5fd' }}>
              Database Subnet — PostgreSQL
              <small>Private · not internet-accessible</small>
            </div>
            <div className="net-vpn-label">
              🔒 Offices &amp; warehouses connect via site-to-site VPN
            </div>
          </div>
        </div>

        {/* LB results */}
        {lbResults.length > 0 && (
          <div className="card">
            <div className="card-title">Load balancer responses ({lbResults.length} requests)</div>
            <div className="lb-grid">
              {lbResults.map((x, i) => (
                <div key={i} className="lb-cell" style={{ animationDelay: `${i * 0.05}s` }}>
                  <b>{x.instanceId}</b>
                  <small>{x.hostname}</small>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Components */}
        {overview && (
          <>
            <div className="card">
              <div className="card-title"><Shield size={14} style={{ marginRight: 8 }} />Network components</div>
              <div className="net-component-grid">
                {overview.components.map((c: any, i: number) => (
                  <div key={c.name} className="net-component" style={{ animationDelay: `${i * 0.07}s` }}>
                    <div className="net-component-type">{c.type}</div>
                    <h4>{c.name}</h4>
                    <p>{c.purpose}</p>
                    <div className="security">🔒 {c.securityNote}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <div className="card-title"><Zap size={14} style={{ marginRight: 8 }} />Recommendations</div>
              <div className="rec-list">
                {overview.recommendations.map((r: string, i: number) => (
                  <div key={r} className="rec-item" style={{ animationDelay: `${i * 0.05}s` }}>{r}</div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </>
  )
}

// ── Users ──────────────────────────────────────────────
function UsersPage() {
  const [rows, setRows] = useState<any[]>([])
  const [err, setErr] = useState('')
  useEffect(() => {
    req<any[]>('/users').then(setRows).catch(() => setErr('Access denied. Admin role required.'))
  }, [])

  return (
    <>
      <PageHeader breadcrumb="Infrastructure" title="Users & Roles" desc="Access control for admin, sales and warehouse staff." />
      <div className="page-body">
        {err
          ? <div className="card" style={{ color: 'var(--red)', display: 'flex', alignItems: 'center', gap: 10 }}><Lock size={16} />{err}</div>
          : <Table
            heads={['Name', 'Email', 'Department', 'Role']}
            rows={rows.map(u => [u.fullName, u.email, u.department, <Pill v={u.role} />])}
          />
        }
      </div>
    </>
  )
}

// ── Settings ───────────────────────────────────────────
function SettingsPage() {
  const settings = [
    { icon: <Shield size={18} />, color: '#3b82f6', bg: 'rgba(59,130,246,0.1)', title: 'Security', desc: 'Use HTTPS, secret manager and least-privilege roles. Rotate credentials regularly and enforce MFA for admin accounts.' },
    { icon: <Globe size={18} />, color: '#10b981', bg: 'rgba(16,185,129,0.1)', title: 'Network', desc: 'Public gateway in DMZ subnet, API in private subnet, database in isolated subnet. VPN for staff access.' },
    { icon: <Activity size={18} />, color: '#8b5cf6', bg: 'rgba(139,92,246,0.1)', title: 'Monitoring', desc: 'Track CPU, memory, latency, error rates and throughput. Set up alerts for anomalies and scaling thresholds.' },
    { icon: <Zap size={18} />, color: '#f59e0b', bg: 'rgba(245,158,11,0.1)', title: 'Scaling', desc: 'Horizontal scaling via load balancer. Add backend replicas during seasonal peaks. Auto-scale based on CPU.' },
    { icon: <Server size={18} />, color: '#ef4444', bg: 'rgba(239,68,68,0.1)', title: 'Backup', desc: 'Daily automated PostgreSQL snapshots. Geo-redundant storage. RTO < 4h, RPO < 1h for business continuity.' },
    { icon: <Lock size={18} />, color: '#6366f1', bg: 'rgba(99,102,241,0.1)', title: 'Compliance', desc: 'Data residency, audit logging, access reviews. Encrypt data at rest and in transit with TLS 1.3.' },
  ]

  return (
    <>
      <PageHeader breadcrumb="Infrastructure" title="Settings" desc="Production configuration guidelines for security, network and operations." />
      <div className="page-body">
        <div className="settings-grid">
          {settings.map((s, i) => (
            <div key={s.title} className="setting-card" style={{ animationDelay: `${i * 0.07}s` }}>
              <div className="setting-card-icon" style={{ background: s.bg, color: s.color }}>{s.icon}</div>
              <h3>{s.title}</h3>
              <p>{s.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}

// ── App root ───────────────────────────────────────────
function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/*" element={<Shell />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

ReactDOM.createRoot(document.getElementById('root')!).render(<App />)
