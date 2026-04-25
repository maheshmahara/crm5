import { useState, useEffect } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import api from '../api/client'

const fmt = n => Number(n||0).toLocaleString('en-IN',{maximumFractionDigits:0})
const STAGES = ['lead','qualified','proposal','negotiation','won','lost']
const STAGE_COLORS = {lead:'#a29bfe',qualified:'#74b9ff',proposal:'#ffeaa7',negotiation:'#fd79a8',won:'#55efc4',lost:'#ff7675'}
const STAGE_LABELS = {lead:'🎯 Lead',qualified:'✅ Qualified',proposal:'📋 Proposal',negotiation:'🤝 Negotiation',won:'🏆 Won',lost:'❌ Lost'}

export default function Pipeline() {
  const [opps, setOpps] = useState([])
  const [contacts, setContacts] = useState([])
  const [pipeline, setPipeline] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [view, setView] = useState('kanban')
  const [searchParams] = useSearchParams()
  const nav = useNavigate()
  const [form, setForm] = useState({contact_id:'',title:'',type:'sale',stage:'lead',value_rs:0,probability:20,product_type:'cafe_cup',quantity_kg:0,expected_close_date:'',notes:''})

  const load = () => {
    api.get('/crm/opportunities/').then(r=>setOpps(r.data))
    api.get('/crm/opportunities/pipeline').then(r=>setPipeline(r.data))
    api.get('/crm/contacts/?type=customer').then(r=>setContacts(r.data))
  }
  useEffect(()=>{ load(); const cid = searchParams.get('contact_id'); if(cid){setForm(p=>({...p,contact_id:cid}));setShowForm(true)} },[])

  const submit = async e => {
    e.preventDefault()
    const payload = {...form, contact_id:parseInt(form.contact_id), probability:parseInt(form.probability)}
    if (editing) await api.put(`/crm/opportunities/${editing.id}`, payload)
    else await api.post('/crm/opportunities/', payload)
    setShowForm(false); setEditing(null); load()
  }

  const moveStage = async (id, stage) => {
    await api.patch(`/crm/opportunities/${id}/stage?stage=${stage}`)
    load()
  }

  const del = async id => { if(confirm('Delete opportunity?')){await api.delete(`/crm/opportunities/${id}`);load()} }
  const openEdit = o => { setEditing(o); setForm({...o,contact_id:o.contact_id||'',expected_close_date:o.expected_close_date||''}); setShowForm(true) }

  const byStage = STAGES.reduce((acc,s)=>({...acc,[s]:opps.filter(o=>o.stage===s)}),[])

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">🎯 Sales Pipeline</h1>
        <div style={{display:'flex',gap:8}}>
          <button className={`btn ${view==='kanban'?'btn-primary':'btn-ghost'}`} onClick={()=>setView('kanban')}>Kanban</button>
          <button className={`btn ${view==='list'?'btn-primary':'btn-ghost'}`} onClick={()=>setView('list')}>List</button>
          <button className="btn btn-accent" onClick={()=>{setEditing(null);setForm({contact_id:'',title:'',type:'sale',stage:'lead',value_rs:0,probability:20,product_type:'cafe_cup',quantity_kg:0,expected_close_date:'',notes:''});setShowForm(true)}}>+ New Opportunity</button>
        </div>
      </div>

      {/* Pipeline totals */}
      <div style={{display:'flex',gap:12,marginBottom:20,overflowX:'auto'}}>
        {pipeline.map(s=>(
          <div key={s.stage} style={{minWidth:140,background:STAGE_COLORS[s.stage]+'22',borderTop:`3px solid ${STAGE_COLORS[s.stage]}`,borderRadius:8,padding:'10px 14px',flexShrink:0}}>
            <div style={{fontSize:11,fontWeight:700,textTransform:'uppercase',marginBottom:2}}>{s.stage}</div>
            <div style={{fontWeight:800,fontSize:18}}>{s.count}</div>
            <div style={{fontSize:11,color:'var(--text-muted)'}}>Rs {fmt(s.total_value)}</div>
          </div>
        ))}
      </div>

      {view==='kanban' ? (
        <div style={{display:'grid',gridTemplateColumns:'repeat(6,1fr)',gap:12,overflowX:'auto'}}>
          {STAGES.map(stage=>(
            <div key={stage} style={{background:'var(--bg)',borderRadius:10,padding:12,minHeight:300,minWidth:180}}>
              <div style={{fontWeight:700,fontSize:12,textTransform:'uppercase',marginBottom:12,color:STAGE_COLORS[stage],borderBottom:`2px solid ${STAGE_COLORS[stage]}`,paddingBottom:6}}>{STAGE_LABELS[stage]} ({byStage[stage]?.length||0})</div>
              <div style={{display:'flex',flexDirection:'column',gap:8}}>
                {(byStage[stage]||[]).map(o=>(
                  <div key={o.id} style={{background:'var(--card)',borderRadius:8,padding:10,boxShadow:'0 1px 4px rgba(0,0,0,0.07)',border:'1px solid var(--border)'}}>
                    <div style={{fontWeight:600,fontSize:12,marginBottom:4,lineHeight:1.3}}>{o.title}</div>
                    <div style={{fontWeight:700,fontSize:14,color:'var(--primary-light)'}}>Rs {fmt(o.value_rs)}</div>
                    <div style={{fontSize:11,color:'var(--text-muted)',marginTop:2}}>{o.product_type||''} {o.probability}%</div>
                    {o.expected_close_date && <div style={{fontSize:10,color:new Date(o.expected_close_date)<new Date()?'var(--danger)':'var(--text-muted)',marginTop:2}}>Close: {o.expected_close_date}</div>}
                    <div style={{display:'flex',gap:4,marginTop:8,flexWrap:'wrap'}}>
                      {stage!=='won'&&stage!=='lost'&&(
                        <select style={{fontSize:10,padding:'2px 4px',flex:1,minWidth:0}} onChange={e=>{if(e.target.value)moveStage(o.id,e.target.value)}} defaultValue="">
                          <option value="">Move →</option>
                          {STAGES.filter(s=>s!==stage).map(s=><option key={s} value={s}>{s}</option>)}
                        </select>
                      )}
                      <button className="btn btn-ghost btn-sm" style={{fontSize:10,padding:'2px 6px'}} onClick={()=>openEdit(o)}>✏️</button>
                      <button className="btn btn-danger btn-sm" style={{fontSize:10,padding:'2px 6px'}} onClick={()=>del(o.id)}>×</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card" style={{padding:0,overflow:'hidden'}}>
          <table>
            <thead><tr><th>Title</th><th>Contact</th><th>Type</th><th>Stage</th><th>Value</th><th>Probability</th><th>Close Date</th><th>Actions</th></tr></thead>
            <tbody>
              {opps.map(o=>(
                <tr key={o.id}>
                  <td style={{fontWeight:600}}>{o.title}</td>
                  <td>{o.contact_id}</td>
                  <td>{o.type}</td>
                  <td><span style={{background:STAGE_COLORS[o.stage]+'33',color:STAGE_COLORS[o.stage],padding:'2px 8px',borderRadius:10,fontSize:11,fontWeight:700}}>{o.stage}</span></td>
                  <td style={{fontWeight:600}}>Rs {fmt(o.value_rs)}</td>
                  <td>{o.probability}%</td>
                  <td style={{fontSize:12,color:o.expected_close_date&&new Date(o.expected_close_date)<new Date()?'var(--danger)':'inherit'}}>{o.expected_close_date||'—'}</td>
                  <td>
                    <div style={{display:'flex',gap:4}}>
                      <button className="btn btn-ghost btn-sm" onClick={()=>openEdit(o)}>Edit</button>
                      <button className="btn btn-danger btn-sm" onClick={()=>del(o.id)}>Del</button>
                    </div>
                  </td>
                </tr>
              ))}
              {opps.length===0&&<tr><td colSpan={8} style={{textAlign:'center',padding:32,color:'var(--text-muted)'}}>No opportunities</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.5)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:200}}>
          <div className="card" style={{width:540,maxHeight:'90vh',overflowY:'auto'}}>
            <div className="section-title">{editing?'Edit Opportunity':'New Opportunity'}</div>
            <form onSubmit={submit}>
              <div className="form-grid">
                <div className="form-group" style={{gridColumn:'1/-1'}}>
                  <label>Contact *</label>
                  <select required value={form.contact_id} onChange={e=>setForm(p=>({...p,contact_id:e.target.value}))}>
                    <option value="">Select contact…</option>
                    {contacts.map(c=><option key={c.id} value={c.id}>{c.name} {c.company?`(${c.company})`:''}</option>)}
                  </select>
                </div>
                <div className="form-group" style={{gridColumn:'1/-1'}}><label>Title *</label><input required value={form.title} onChange={e=>setForm(p=>({...p,title:e.target.value}))} /></div>
                <div className="form-group">
                  <label>Type</label>
                  <select value={form.type} onChange={e=>setForm(p=>({...p,type:e.target.value}))}>
                    <option value="sale">Sale</option><option value="supply">Supply</option><option value="partnership">Partnership</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Stage</label>
                  <select value={form.stage} onChange={e=>setForm(p=>({...p,stage:e.target.value}))}>
                    {STAGES.map(s=><option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group"><label>Value (Rs)</label><input type="number" value={form.value_rs} onChange={e=>setForm(p=>({...p,value_rs:e.target.value}))} /></div>
                <div className="form-group"><label>Probability (%)</label><input type="number" min="0" max="100" value={form.probability} onChange={e=>setForm(p=>({...p,probability:e.target.value}))} /></div>
                <div className="form-group">
                  <label>Product Type</label>
                  <select value={form.product_type||''} onChange={e=>setForm(p=>({...p,product_type:e.target.value}))}>
                    <option value="cafe_cup">Café Cup</option><option value="packaged">Packaged Bag</option><option value="wholesale">Wholesale kg</option>
                  </select>
                </div>
                <div className="form-group"><label>Quantity (kg)</label><input type="number" value={form.quantity_kg} onChange={e=>setForm(p=>({...p,quantity_kg:e.target.value}))} /></div>
                <div className="form-group"><label>Expected Close Date</label><input type="date" value={form.expected_close_date||''} onChange={e=>setForm(p=>({...p,expected_close_date:e.target.value}))} /></div>
                <div className="form-group" style={{gridColumn:'1/-1'}}><label>Notes</label><textarea rows={2} value={form.notes||''} onChange={e=>setForm(p=>({...p,notes:e.target.value}))} style={{resize:'vertical'}} /></div>
              </div>
              <div style={{display:'flex',gap:10,marginTop:16}}>
                <button type="submit" className="btn btn-primary">Save</button>
                <button type="button" className="btn btn-ghost" onClick={()=>setShowForm(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
