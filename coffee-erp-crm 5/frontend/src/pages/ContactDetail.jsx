import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../api/client'

const fmt = n => Number(n||0).toLocaleString('en-IN',{maximumFractionDigits:2})
const INTERACTION_ICONS = {call:'📞',visit:'🚶',email:'✉️',whatsapp:'💬',meeting:'🤝',note:'📝'}
const PRIORITY_COLORS = {low:'#95d5b2',medium:'#ffd166',high:'#ef476f',urgent:'#d00000'}

export default function ContactDetail() {
  const { id } = useParams()
  const nav = useNavigate()
  const [contact, setContact] = useState(null)
  const [timeline, setTimeline] = useState({interactions:[],tasks:[],opportunities:[],orders:[],procurement:[]})
  const [activeTab, setActiveTab] = useState('timeline')
  const [showInteraction, setShowInteraction] = useState(false)
  const [showTask, setShowTask] = useState(false)
  const [iForm, setIForm] = useState({type:'call',direction:'out',subject:'',body:'',outcome:'',follow_up_date:''})
  const [tForm, setTForm] = useState({title:'',description:'',due_date:'',priority:'medium',status:'open'})

  const load = () => {
    api.get(`/crm/contacts/${id}`).then(r=>setContact(r.data))
    api.get(`/crm/contacts/${id}/timeline`).then(r=>setTimeline(r.data))
  }
  useEffect(()=>{ load() },[id])

  const logInteraction = async e => {
    e.preventDefault()
    await api.post('/crm/interactions/', {...iForm, contact_id: parseInt(id)})
    setShowInteraction(false); load()
    setIForm({type:'call',direction:'out',subject:'',body:'',outcome:'',follow_up_date:''})
  }

  const createTask = async e => {
    e.preventDefault()
    await api.post('/crm/tasks/', {...tForm, contact_id: parseInt(id)})
    setShowTask(false); load()
    setTForm({title:'',description:'',due_date:'',priority:'medium',status:'open'})
  }

  const completeTask = async taskId => {
    await api.patch(`/crm/tasks/${taskId}/status?status=done`)
    load()
  }

  if (!contact) return <div className="spinner" />

  const TYPE_ICON = {supplier:'🌿',customer:'☕',lead:'🎯',partner:'🤝'}
  const allTimeline = [
    ...timeline.interactions.map(i=>({...i,_kind:'interaction',_date:i.interaction_date})),
    ...timeline.tasks.map(t=>({...t,_kind:'task',_date:t.created_at})),
  ].sort((a,b)=>new Date(b._date)-new Date(a._date))

  return (
    <div>
      <div className="page-header">
        <div style={{display:'flex',alignItems:'center',gap:12}}>
          <button className="btn btn-ghost btn-sm" onClick={()=>nav('/crm/contacts')}>← Contacts</button>
          <h1 className="page-title">{TYPE_ICON[contact.type]} {contact.name}</h1>
          <span className="badge badge-blue">{contact.type}</span>
          <span className={`badge ${contact.status==='active'?'badge-green':contact.status==='blocked'?'badge-red':'badge-yellow'}`}>{contact.status}</span>
        </div>
        <div style={{display:'flex',gap:8}}>
          <button className="btn btn-accent" onClick={()=>setShowInteraction(true)}>+ Log Interaction</button>
          <button className="btn btn-primary" onClick={()=>setShowTask(true)}>+ Add Task</button>
          <button className="btn btn-ghost" onClick={()=>nav(`/crm/opportunities/new?contact_id=${id}`)}>+ Opportunity</button>
        </div>
      </div>

      {/* Contact Info Card */}
      <div style={{display:'grid',gridTemplateColumns:'320px 1fr',gap:20,marginBottom:24}}>
        <div className="card">
          <div style={{marginBottom:16}}>
            <div style={{width:60,height:60,borderRadius:'50%',background:'var(--accent)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:24,marginBottom:12}}>{TYPE_ICON[contact.type]}</div>
            <div style={{fontWeight:700,fontSize:18}}>{contact.name}</div>
            {contact.company && <div style={{color:'var(--text-muted)',fontSize:13}}>{contact.company}</div>}
          </div>
          <div style={{display:'flex',flexDirection:'column',gap:8,fontSize:13}}>
            {contact.phone && <div>📞 {contact.phone}</div>}
            {contact.email && <div>✉️ {contact.email}</div>}
            {contact.region && <div>📍 {contact.region}</div>}
            {contact.address && <div style={{color:'var(--text-muted)'}}>{contact.address}</div>}
            {contact.source_type && <div>🌿 Source: <strong>{contact.source_type.replace('_',' ')}</strong></div>}
            {contact.preferred_payment && <div>💳 Payment: {contact.preferred_payment}</div>}
            {contact.avg_quality_score>0 && <div>⭐ Quality: <strong>{contact.avg_quality_score}/10</strong></div>}
            {contact.tags && (
              <div style={{marginTop:8,display:'flex',flexWrap:'wrap',gap:4}}>
                {contact.tags.split(',').map((t,i)=>(
                  <span key={i} style={{background:'var(--accent-light)',color:'var(--primary)',padding:'2px 8px',borderRadius:12,fontSize:11}}>{t.trim()}</span>
                ))}
              </div>
            )}
          </div>
          {contact.notes && <div style={{marginTop:12,padding:'10px',background:'var(--bg)',borderRadius:6,fontSize:12,color:'var(--text-muted)'}}>{contact.notes}</div>}
          <div style={{marginTop:16,display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}}>
            <div style={{background:'#d8f3dc',borderRadius:8,padding:'10px',textAlign:'center'}}>
              <div style={{fontSize:11,color:'var(--text-muted)'}}>Total Bought</div>
              <div style={{fontWeight:700,fontSize:16}}>{fmt(contact.total_purchased_kg)} kg</div>
            </div>
            <div style={{background:'#dbeafe',borderRadius:8,padding:'10px',textAlign:'center'}}>
              <div style={{fontSize:11,color:'var(--text-muted)'}}>Total Sold</div>
              <div style={{fontWeight:700,fontSize:16}}>Rs {fmt(contact.total_sold_value)}</div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div>
          <div style={{display:'flex',gap:4,marginBottom:16,borderBottom:'2px solid var(--border)'}}>
            {['timeline','tasks','opportunities','orders','procurement'].map(tab=>(
              <button key={tab} onClick={()=>setActiveTab(tab)}
                style={{padding:'8px 16px',border:'none',background:'none',fontWeight:activeTab===tab?700:400,
                  borderBottom:activeTab===tab?'2px solid var(--accent)':'2px solid transparent',
                  marginBottom:-2,cursor:'pointer',textTransform:'capitalize',fontSize:13,color:activeTab===tab?'var(--accent)':'var(--text-muted)'}}>
                {tab} {tab==='tasks'?`(${timeline.tasks.filter(t=>t.status!=='done').length})`:tab==='opportunities'?`(${timeline.opportunities.length})`:tab==='orders'?`(${timeline.orders.length})`:''}
              </button>
            ))}
          </div>

          {activeTab==='timeline' && (
            <div style={{display:'flex',flexDirection:'column',gap:10,maxHeight:500,overflowY:'auto'}}>
              {allTimeline.length===0 && <div className="empty-state"><p>No activity yet</p></div>}
              {allTimeline.map(item=>(
                <div key={`${item._kind}-${item.id}`} style={{display:'flex',gap:12,padding:12,background:'var(--bg)',borderRadius:8}}>
                  <span style={{fontSize:20}}>{item._kind==='interaction'?INTERACTION_ICONS[item.type]||'💬':'✅'}</span>
                  <div style={{flex:1}}>
                    <div style={{fontWeight:600,fontSize:13}}>{item._kind==='interaction'?item.subject||item.type:item.title}</div>
                    {item._kind==='interaction' && item.outcome && <div style={{fontSize:12,color:'var(--text-muted)'}}>{item.outcome}</div>}
                    {item._kind==='task' && <div style={{fontSize:12}}><span style={{background:PRIORITY_COLORS[item.priority]+'33',color:PRIORITY_COLORS[item.priority],padding:'1px 6px',borderRadius:4}}>{item.priority}</span> · <span className={`badge ${item.status==='done'?'badge-green':'badge-yellow'}`}>{item.status}</span></div>}
                    <div style={{fontSize:11,color:'var(--text-muted)',marginTop:4}}>{new Date(item._date).toLocaleString()}</div>
                  </div>
                  {item._kind==='task' && item.status!=='done' && (
                    <button className="btn btn-accent btn-sm" onClick={()=>completeTask(item.id)}>✓ Done</button>
                  )}
                </div>
              ))}
            </div>
          )}

          {activeTab==='tasks' && (
            <div style={{display:'flex',flexDirection:'column',gap:8}}>
              {timeline.tasks.map(t=>(
                <div key={t.id} style={{display:'flex',gap:12,padding:12,background:'var(--bg)',borderRadius:8,alignItems:'center'}}>
                  <span style={{width:10,height:10,borderRadius:'50%',background:PRIORITY_COLORS[t.priority],flexShrink:0}} />
                  <div style={{flex:1}}>
                    <div style={{fontWeight:600,fontSize:13,textDecoration:t.status==='done'?'line-through':''}}>{t.title}</div>
                    {t.due_date && <div style={{fontSize:11,color:new Date(t.due_date)<new Date()&&t.status!=='done'?'var(--danger)':'var(--text-muted)'}}>Due: {t.due_date}</div>}
                  </div>
                  <span className={`badge ${t.status==='done'?'badge-green':t.status==='open'?'badge-yellow':'badge-blue'}`}>{t.status}</span>
                  {t.status!=='done' && <button className="btn btn-accent btn-sm" onClick={()=>completeTask(t.id)}>✓</button>}
                </div>
              ))}
              {timeline.tasks.length===0 && <div className="empty-state"><p>No tasks</p></div>}
            </div>
          )}

          {activeTab==='opportunities' && (
            <div style={{display:'flex',flexDirection:'column',gap:8}}>
              {timeline.opportunities.map(o=>(
                <div key={o.id} style={{padding:12,background:'var(--bg)',borderRadius:8,display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                  <div>
                    <div style={{fontWeight:600}}>{o.title}</div>
                    <div style={{fontSize:12,color:'var(--text-muted)'}}>{o.type} · {o.product_type||''}</div>
                  </div>
                  <div style={{textAlign:'right'}}>
                    <div style={{fontWeight:700}}>Rs {fmt(o.value_rs)}</div>
                    <span className="badge badge-blue">{o.stage}</span>
                  </div>
                </div>
              ))}
              {timeline.opportunities.length===0 && <div className="empty-state"><p>No opportunities</p></div>}
            </div>
          )}

          {activeTab==='orders' && (
            <div style={{display:'flex',flexDirection:'column',gap:8}}>
              {timeline.orders.map(o=>(
                <div key={o.id} style={{padding:12,background:'var(--bg)',borderRadius:8,display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                  <div>
                    <div style={{fontWeight:600}}>{o.order_number}</div>
                    <div style={{fontSize:12,color:'var(--text-muted)'}}>{o.order_date} · {o.payment_status}</div>
                  </div>
                  <div style={{textAlign:'right'}}>
                    <div style={{fontWeight:700}}>Rs {fmt(o.total_rs)}</div>
                    <span className={`badge ${o.status==='delivered'?'badge-green':o.status==='cancelled'?'badge-red':'badge-yellow'}`}>{o.status}</span>
                  </div>
                </div>
              ))}
              {timeline.orders.length===0 && <div className="empty-state"><p>No orders</p></div>}
            </div>
          )}

          {activeTab==='procurement' && (
            <table><thead><tr><th>Date</th><th>Source</th><th>Qty (kg)</th><th>Price/kg</th><th>Total</th><th>Invoice</th></tr></thead>
            <tbody>
              {timeline.procurement.map(p=>(
                <tr key={p.id}>
                  <td>{p.purchase_date}</td>
                  <td>{p.source_type?.replace('_',' ')}</td>
                  <td>{fmt(p.quantity_kg)}</td>
                  <td>Rs {fmt(p.price_per_kg)}</td>
                  <td style={{fontWeight:600}}>Rs {fmt(parseFloat(p.quantity_kg)*parseFloat(p.price_per_kg))}</td>
                  <td>{p.invoice_ref||'—'}</td>
                </tr>
              ))}
              {timeline.procurement.length===0 && <tr><td colSpan={6} style={{textAlign:'center',padding:20,color:'var(--text-muted)'}}>No procurement history</td></tr>}
            </tbody></table>
          )}
        </div>
      </div>

      {/* Log Interaction Modal */}
      {showInteraction && (
        <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.5)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:200}}>
          <div className="card" style={{width:500}}>
            <div className="section-title">📝 Log Interaction</div>
            <form onSubmit={logInteraction}>
              <div className="form-grid">
                <div className="form-group">
                  <label>Type</label>
                  <select value={iForm.type} onChange={e=>setIForm(p=>({...p,type:e.target.value}))}>
                    {['call','visit','email','whatsapp','meeting','note'].map(t=><option key={t} value={t}>{INTERACTION_ICONS[t]} {t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Direction</label>
                  <select value={iForm.direction} onChange={e=>setIForm(p=>({...p,direction:e.target.value}))}>
                    <option value="out">Outgoing</option>
                    <option value="in">Incoming</option>
                  </select>
                </div>
                <div className="form-group" style={{gridColumn:'1/-1'}}><label>Subject</label><input value={iForm.subject} onChange={e=>setIForm(p=>({...p,subject:e.target.value}))} required /></div>
                <div className="form-group" style={{gridColumn:'1/-1'}}><label>Notes / Details</label><textarea rows={3} value={iForm.body} onChange={e=>setIForm(p=>({...p,body:e.target.value}))} style={{resize:'vertical'}} /></div>
                <div className="form-group" style={{gridColumn:'1/-1'}}><label>Outcome</label><input value={iForm.outcome} onChange={e=>setIForm(p=>({...p,outcome:e.target.value}))} placeholder="e.g. Agreed to supply 200kg next week" /></div>
                <div className="form-group"><label>Follow-up Date</label><input type="date" value={iForm.follow_up_date} onChange={e=>setIForm(p=>({...p,follow_up_date:e.target.value}))} /></div>
              </div>
              <div style={{display:'flex',gap:10,marginTop:16}}>
                <button type="submit" className="btn btn-primary">Save</button>
                <button type="button" className="btn btn-ghost" onClick={()=>setShowInteraction(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Task Modal */}
      {showTask && (
        <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.5)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:200}}>
          <div className="card" style={{width:440}}>
            <div className="section-title">✅ Add Task</div>
            <form onSubmit={createTask}>
              <div className="form-grid">
                <div className="form-group" style={{gridColumn:'1/-1'}}><label>Title *</label><input required value={tForm.title} onChange={e=>setTForm(p=>({...p,title:e.target.value}))} /></div>
                <div className="form-group" style={{gridColumn:'1/-1'}}><label>Description</label><textarea rows={2} value={tForm.description} onChange={e=>setTForm(p=>({...p,description:e.target.value}))} style={{resize:'vertical'}} /></div>
                <div className="form-group"><label>Due Date</label><input type="date" value={tForm.due_date} onChange={e=>setTForm(p=>({...p,due_date:e.target.value}))} /></div>
                <div className="form-group">
                  <label>Priority</label>
                  <select value={tForm.priority} onChange={e=>setTForm(p=>({...p,priority:e.target.value}))}>
                    <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>
              <div style={{display:'flex',gap:10,marginTop:16}}>
                <button type="submit" className="btn btn-primary">Create Task</button>
                <button type="button" className="btn btn-ghost" onClick={()=>setShowTask(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
