import { useState, useEffect } from 'react'
import api from '../api/client'

const PRIORITY_COLORS = {low:'#95d5b2',medium:'#ffd166',high:'#ef476f',urgent:'#d00000'}
const fmt_date = d => d ? new Date(d+'T00:00:00').toLocaleDateString() : '—'

export default function Tasks() {
  const [tasks, setTasks] = useState([])
  const [summary, setSummary] = useState({open:0,overdue:0,done:0})
  const [contacts, setContacts] = useState([])
  const [filter, setFilter] = useState('open')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({contact_id:'',title:'',description:'',due_date:'',priority:'medium',status:'open',assigned_to:''})

  const load = () => {
    const params = filter !== 'all' ? `?status=${filter}` : ''
    api.get(`/crm/tasks/${params}`).then(r=>setTasks(r.data))
    api.get('/crm/tasks/summary').then(r=>setSummary(r.data))
    api.get('/crm/contacts/').then(r=>setContacts(r.data))
  }
  useEffect(()=>{ load() },[filter])

  const submit = async e => {
    e.preventDefault()
    const payload = {...form}
    if (payload.contact_id) payload.contact_id = parseInt(payload.contact_id)
    await api.post('/crm/tasks/', payload)
    setShowForm(false); load()
    setForm({contact_id:'',title:'',description:'',due_date:'',priority:'medium',status:'open',assigned_to:''})
  }

  const done = async id => { await api.patch(`/crm/tasks/${id}/status?status=done`); load() }
  const del = async id => { if(confirm('Delete task?')){await api.delete(`/crm/tasks/${id}`);load()} }

  const today = new Date().toISOString().split('T')[0]
  const isOverdue = t => t.due_date && t.due_date < today && t.status !== 'done'

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">✅ Tasks & Follow-ups</h1>
        <button className="btn btn-primary" onClick={()=>setShowForm(!showForm)}>+ New Task</button>
      </div>

      <div className="kpi-grid" style={{marginBottom:20}}>
        <div className="kpi-card"><div className="kpi-label">Open Tasks</div><div className="kpi-value">{summary.open}</div></div>
        <div className="kpi-card" style={{borderLeft:'4px solid var(--danger)'}}><div className="kpi-label">Overdue</div><div className="kpi-value" style={{color:'var(--danger)'}}>{summary.overdue}</div></div>
        <div className="kpi-card"><div className="kpi-label">Completed</div><div className="kpi-value" style={{color:'var(--success)'}}>{summary.done}</div></div>
      </div>

      <div style={{display:'flex',gap:6,marginBottom:16}}>
        {['open','in_progress','done','all'].map(f=>(
          <button key={f} className={`btn ${filter===f?'btn-primary':'btn-ghost'}`} onClick={()=>setFilter(f)} style={{textTransform:'capitalize'}}>{f.replace('_',' ')}</button>
        ))}
      </div>

      {showForm && (
        <div className="card" style={{marginBottom:20}}>
          <div className="section-title">New Task</div>
          <form onSubmit={submit}>
            <div className="form-grid">
              <div className="form-group" style={{gridColumn:'1/-1'}}><label>Title *</label><input required value={form.title} onChange={e=>setForm(p=>({...p,title:e.target.value}))} /></div>
              <div className="form-group" style={{gridColumn:'1/-1'}}><label>Description</label><textarea rows={2} value={form.description} onChange={e=>setForm(p=>({...p,description:e.target.value}))} style={{resize:'vertical'}} /></div>
              <div className="form-group">
                <label>Linked Contact</label>
                <select value={form.contact_id} onChange={e=>setForm(p=>({...p,contact_id:e.target.value}))}>
                  <option value="">None</option>
                  {contacts.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group"><label>Due Date</label><input type="date" value={form.due_date} onChange={e=>setForm(p=>({...p,due_date:e.target.value}))} /></div>
              <div className="form-group">
                <label>Priority</label>
                <select value={form.priority} onChange={e=>setForm(p=>({...p,priority:e.target.value}))}>
                  <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="urgent">Urgent</option>
                </select>
              </div>
            </div>
            <div style={{display:'flex',gap:10,marginTop:16}}>
              <button type="submit" className="btn btn-primary">Create</button>
              <button type="button" className="btn btn-ghost" onClick={()=>setShowForm(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div style={{display:'flex',flexDirection:'column',gap:8}}>
        {tasks.map(t=>(
          <div key={t.id} className="card" style={{padding:'12px 16px',display:'flex',gap:12,alignItems:'center',borderLeft:`4px solid ${isOverdue(t)?'var(--danger)':PRIORITY_COLORS[t.priority]}`}}>
            <input type="checkbox" checked={t.status==='done'} onChange={()=>t.status!=='done'&&done(t.id)} style={{width:18,height:18,cursor:'pointer',accentColor:'var(--accent)'}} />
            <div style={{flex:1}}>
              <div style={{fontWeight:600,textDecoration:t.status==='done'?'line-through':'',color:t.status==='done'?'var(--text-muted)':'inherit'}}>{t.title}</div>
              {t.description && <div style={{fontSize:12,color:'var(--text-muted)',marginTop:2}}>{t.description}</div>}
              <div style={{display:'flex',gap:12,marginTop:4,fontSize:11,flexWrap:'wrap'}}>
                {t.due_date && <span style={{color:isOverdue(t)?'var(--danger)':'var(--text-muted)'}}>📅 Due: {fmt_date(t.due_date)}{isOverdue(t)?' ⚠️ OVERDUE':''}</span>}
                {t.contact_id && <span>👤 Contact #{t.contact_id}</span>}
              </div>
            </div>
            <div style={{display:'flex',gap:6,alignItems:'center',flexShrink:0}}>
              <span style={{background:PRIORITY_COLORS[t.priority]+'33',color:PRIORITY_COLORS[t.priority],padding:'2px 8px',borderRadius:10,fontSize:11,fontWeight:700}}>{t.priority}</span>
              <span className={`badge ${t.status==='done'?'badge-green':t.status==='in_progress'?'badge-blue':'badge-yellow'}`}>{t.status}</span>
              {t.status!=='done' && <button className="btn btn-accent btn-sm" onClick={()=>done(t.id)}>✓ Done</button>}
              <button className="btn btn-danger btn-sm" onClick={()=>del(t.id)}>×</button>
            </div>
          </div>
        ))}
        {tasks.length===0 && <div className="empty-state"><div className="icon">✅</div><p>No {filter} tasks</p></div>}
      </div>
    </div>
  )
}
