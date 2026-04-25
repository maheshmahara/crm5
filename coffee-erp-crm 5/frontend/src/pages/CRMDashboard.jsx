import { useState, useEffect } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import api from '../api/client'

const fmt = n => Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })
const STAGE_COLORS = { lead:'#a29bfe', qualified:'#74b9ff', proposal:'#ffeaa7', negotiation:'#fd79a8', won:'#55efc4', lost:'#ff7675' }

export default function CRMDashboard() {
  const [data, setData] = useState(null)
  useEffect(() => { api.get('/crm/dashboard/summary').then(r => setData(r.data)) }, [])
  if (!data) return <div className="spinner" />

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">🤝 CRM Dashboard</h1>
        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Relationships · Pipeline · Orders</span>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card"><div className="kpi-label">Total Contacts</div><div className="kpi-value">{data.contacts.total}</div><div className="kpi-sub">{data.contacts.suppliers} suppliers · {data.contacts.customers} customers · {data.contacts.leads} leads</div></div>
        <div className="kpi-card"><div className="kpi-label">Open Tasks</div><div className="kpi-value" style={{color: data.tasks.overdue > 0 ? 'var(--danger)':'var(--primary)'}}>{data.tasks.open}</div><div className="kpi-sub" style={{color:'var(--danger)'}}>{data.tasks.overdue} overdue</div></div>
        <div className="kpi-card"><div className="kpi-label">Active Pipeline</div><div className="kpi-value">Rs {fmt(data.pipeline.active_value)}</div><div className="kpi-sub">across open stages</div></div>
        <div className="kpi-card" style={{borderLeft:'4px solid var(--success)'}}><div className="kpi-label">Won Value</div><div className="kpi-value" style={{color:'var(--success)'}}>Rs {fmt(data.pipeline.won_value)}</div><div className="kpi-sub">closed won deals</div></div>
        <div className="kpi-card"><div className="kpi-label">Total Orders</div><div className="kpi-value">{data.orders.total}</div><div className="kpi-sub">{data.orders.pending} pending</div></div>
        <div className="kpi-card"><div className="kpi-label">Order Revenue</div><div className="kpi-value">Rs {fmt(data.orders.total_value)}</div><div className="kpi-sub">all orders combined</div></div>
      </div>

      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:20,marginBottom:24}}>
        <div className="card">
          <div className="section-title">Sales Pipeline by Stage</div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={data.pipeline.stages}>
              <XAxis dataKey="stage" tick={{fontSize:11}} />
              <YAxis tick={{fontSize:11}} tickFormatter={v=>`Rs ${fmt(v)}`} width={80} />
              <Tooltip formatter={v=>[`Rs ${fmt(v)}`,'Value']} />
              <Bar dataKey="value" radius={[4,4,0,0]}>
                {data.pipeline.stages.map((s,i)=><Cell key={i} fill={STAGE_COLORS[s.stage]||'#74b9ff'} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="card">
          <div className="section-title">Recent Interactions</div>
          <div style={{display:'flex',flexDirection:'column',gap:8,maxHeight:220,overflowY:'auto'}}>
            {data.recent_interactions.length === 0
              ? <div className="empty-state" style={{padding:20}}><p>No interactions yet</p></div>
              : data.recent_interactions.map(i=>(
                <div key={i.id} style={{display:'flex',gap:10,padding:'8px 0',borderBottom:'1px solid var(--border)'}}>
                  <span style={{fontSize:18}}>{{call:'📞',visit:'🚶',email:'✉️',whatsapp:'💬',meeting:'🤝',note:'📝'}[i.type]||'💬'}</span>
                  <div>
                    <div style={{fontSize:13,fontWeight:600}}>{i.subject||i.type}</div>
                    <div style={{fontSize:11,color:'var(--text-muted)'}}>{i.outcome||'—'} · {new Date(i.interaction_date).toLocaleDateString()}</div>
                  </div>
                </div>
              ))
            }
          </div>
        </div>
      </div>

      {/* Pipeline Kanban preview */}
      <div className="card">
        <div className="section-title">Pipeline Stage Summary</div>
        <div style={{display:'grid',gridTemplateColumns:'repeat(6,1fr)',gap:12}}>
          {['lead','qualified','proposal','negotiation','won','lost'].map(stage=>{
            const s = data.pipeline.stages.find(x=>x.stage===stage)||{count:0,value:0}
            return (
              <div key={stage} style={{background:STAGE_COLORS[stage]+'33',borderTop:`3px solid ${STAGE_COLORS[stage]}`,borderRadius:8,padding:12,textAlign:'center'}}>
                <div style={{fontSize:11,fontWeight:700,textTransform:'uppercase',color:'var(--primary)',marginBottom:4}}>{stage}</div>
                <div style={{fontSize:22,fontWeight:800}}>{s.count}</div>
                <div style={{fontSize:11,color:'var(--text-muted)'}}>Rs {fmt(s.value)}</div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
