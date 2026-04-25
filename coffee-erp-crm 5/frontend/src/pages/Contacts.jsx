import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/client'

const TYPE_BADGE = {supplier:'badge-green',customer:'badge-blue',lead:'badge-yellow',partner:'badge-blue'}
const TYPE_ICON = {supplier:'🌿',customer:'☕',lead:'🎯',partner:'🤝'}
const STATUS_BADGE = {active:'badge-green',inactive:'badge-yellow',blocked:'badge-red'}

export default function Contacts() {
  const [contacts, setContacts] = useState([])
  const [stats, setStats] = useState({})
  const [filter, setFilter] = useState({type:'',status:'',search:''})
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({type:'supplier',name:'',company:'',phone:'',email:'',address:'',region:'',source_type:'fresh_cherry',avg_quality_score:0,preferred_payment:'',tags:'',status:'active',notes:''})
  const nav = useNavigate()

  const load = () => {
    const params = new URLSearchParams()
    if (filter.type) params.append('type', filter.type)
    if (filter.status) params.append('status', filter.status)
    if (filter.search) params.append('search', filter.search)
    api.get(`/crm/contacts/?${params}`).then(r => setContacts(r.data))
    api.get('/crm/contacts/stats').then(r => setStats(r.data))
  }

  useEffect(() => { load() }, [filter])

  const openNew = () => { setEditing(null); setForm({type:'supplier',name:'',company:'',phone:'',email:'',address:'',region:'',source_type:'fresh_cherry',avg_quality_score:0,preferred_payment:'',tags:'',status:'active',notes:''}); setShowForm(true) }
  const openEdit = (c) => { setEditing(c); setForm({...c}); setShowForm(true) }

  const submit = async e => {
    e.preventDefault()
    if (editing) await api.put(`/crm/contacts/${editing.id}`, form)
    else await api.post('/crm/contacts/', form)
    setShowForm(false); load()
  }

  const del = async id => { if (confirm('Delete contact and all related data?')) { await api.delete(`/crm/contacts/${id}`); load() } }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">👥 Contacts</h1>
        <button className="btn btn-primary" onClick={openNew}>+ New Contact</button>
      </div>

      <div className="kpi-grid" style={{marginBottom:20}}>
        {[['Total',stats.total,''],['Suppliers',stats.suppliers,'🌿'],['Customers',stats.customers,'☕'],['Leads',stats.leads,'🎯']].map(([l,v,i])=>(
          <div key={l} className="kpi-card"><div className="kpi-label">{l}</div><div className="kpi-value">{i} {v||0}</div></div>
        ))}
      </div>

      <div style={{display:'flex',gap:12,marginBottom:16,flexWrap:'wrap'}}>
        <input placeholder="Search name, company, phone, region..." style={{flex:1,minWidth:200}} value={filter.search} onChange={e=>setFilter(p=>({...p,search:e.target.value}))} />
        <select style={{width:140}} value={filter.type} onChange={e=>setFilter(p=>({...p,type:e.target.value}))}>
          <option value="">All Types</option>
          <option value="supplier">Supplier</option>
          <option value="customer">Customer</option>
          <option value="lead">Lead</option>
          <option value="partner">Partner</option>
        </select>
        <select style={{width:130}} value={filter.status} onChange={e=>setFilter(p=>({...p,status:e.target.value}))}>
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="blocked">Blocked</option>
        </select>
      </div>

      {showForm && (
        <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.5)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:200,overflowY:'auto'}}>
          <div className="card" style={{width:680,maxHeight:'90vh',overflowY:'auto'}}>
            <div className="section-title">{editing?'Edit Contact':'New Contact'}</div>
            <form onSubmit={submit}>
              <div className="form-grid">
                <div className="form-group">
                  <label>Type</label>
                  <select value={form.type} onChange={e=>setForm(p=>({...p,type:e.target.value}))}>
                    <option value="supplier">Supplier / Collector</option>
                    <option value="customer">Customer / Café</option>
                    <option value="lead">Lead</option>
                    <option value="partner">Partner</option>
                  </select>
                </div>
                <div className="form-group"><label>Full Name *</label><input required value={form.name} onChange={e=>setForm(p=>({...p,name:e.target.value}))} /></div>
                <div className="form-group"><label>Company / Farm</label><input value={form.company||''} onChange={e=>setForm(p=>({...p,company:e.target.value}))} /></div>
                <div className="form-group"><label>Phone</label><input value={form.phone||''} onChange={e=>setForm(p=>({...p,phone:e.target.value}))} /></div>
                <div className="form-group"><label>Email</label><input type="email" value={form.email||''} onChange={e=>setForm(p=>({...p,email:e.target.value}))} /></div>
                <div className="form-group"><label>Region / Village</label><input value={form.region||''} onChange={e=>setForm(p=>({...p,region:e.target.value}))} /></div>
                {form.type === 'supplier' && (
                  <div className="form-group">
                    <label>Source Type</label>
                    <select value={form.source_type||''} onChange={e=>setForm(p=>({...p,source_type:e.target.value}))}>
                      <option value="fresh_cherry">Fresh Cherry</option>
                      <option value="dry_cherry">Dry Cherry</option>
                      <option value="parchment">Parchment</option>
                      <option value="green_bean">Green Bean</option>
                    </select>
                  </div>
                )}
                <div className="form-group"><label>Quality Score (0-10)</label><input type="number" min="0" max="10" step="0.1" value={form.avg_quality_score||0} onChange={e=>setForm(p=>({...p,avg_quality_score:e.target.value}))} /></div>
                <div className="form-group"><label>Preferred Payment</label><input value={form.preferred_payment||''} onChange={e=>setForm(p=>({...p,preferred_payment:e.target.value}))} placeholder="Cash / Bank / Mobile" /></div>
                <div className="form-group"><label>Tags</label><input value={form.tags||''} onChange={e=>setForm(p=>({...p,tags:e.target.value}))} placeholder="premium, organic, bulk" /></div>
                <div className="form-group">
                  <label>Status</label>
                  <select value={form.status} onChange={e=>setForm(p=>({...p,status:e.target.value}))}>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="blocked">Blocked</option>
                  </select>
                </div>
                <div className="form-group" style={{gridColumn:'1/-1'}}><label>Address</label><textarea rows={2} value={form.address||''} onChange={e=>setForm(p=>({...p,address:e.target.value}))} style={{resize:'vertical'}} /></div>
                <div className="form-group" style={{gridColumn:'1/-1'}}><label>Notes</label><textarea rows={2} value={form.notes||''} onChange={e=>setForm(p=>({...p,notes:e.target.value}))} style={{resize:'vertical'}} /></div>
              </div>
              <div style={{display:'flex',gap:10,marginTop:16}}>
                <button type="submit" className="btn btn-primary">Save Contact</button>
                <button type="button" className="btn btn-ghost" onClick={()=>setShowForm(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="card" style={{padding:0,overflow:'hidden'}}>
        <table>
          <thead><tr><th>Name</th><th>Type</th><th>Company</th><th>Phone</th><th>Region</th><th>Source</th><th>Quality</th><th>Status</th><th>Tags</th><th>Actions</th></tr></thead>
          <tbody>
            {contacts.map(c=>(
              <tr key={c.id}>
                <td><button className="btn btn-ghost btn-sm" style={{padding:0,fontWeight:600,color:'var(--primary-light)'}} onClick={()=>nav(`/crm/contacts/${c.id}`)}>{TYPE_ICON[c.type]} {c.name}</button></td>
                <td><span className={`badge ${TYPE_BADGE[c.type]||'badge-blue'}`}>{c.type}</span></td>
                <td>{c.company||'—'}</td>
                <td>{c.phone||'—'}</td>
                <td>{c.region||'—'}</td>
                <td style={{fontSize:11}}>{c.source_type?.replace('_',' ')||'—'}</td>
                <td>{c.avg_quality_score>0?`⭐ ${c.avg_quality_score}`:'—'}</td>
                <td><span className={`badge ${STATUS_BADGE[c.status]||'badge-blue'}`}>{c.status}</span></td>
                <td style={{fontSize:11,color:'var(--text-muted)'}}>{c.tags||'—'}</td>
                <td>
                  <div style={{display:'flex',gap:4}}>
                    <button className="btn btn-ghost btn-sm" onClick={()=>nav(`/crm/contacts/${c.id}`)}>View</button>
                    <button className="btn btn-ghost btn-sm" onClick={()=>openEdit(c)}>Edit</button>
                    <button className="btn btn-danger btn-sm" onClick={()=>del(c.id)}>Del</button>
                  </div>
                </td>
              </tr>
            ))}
            {contacts.length===0 && <tr><td colSpan={10} style={{textAlign:'center',padding:32,color:'var(--text-muted)'}}>No contacts found</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}
