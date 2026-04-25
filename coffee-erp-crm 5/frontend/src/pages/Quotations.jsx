import { useState, useEffect } from 'react'
import api from '../api/client'

const fmt = n => Number(n||0).toLocaleString('en-IN',{maximumFractionDigits:2})
const STATUS_BADGE = {draft:'badge-yellow',sent:'badge-blue',accepted:'badge-green',rejected:'badge-red',expired:'badge-yellow'}

const PRODUCTS = [
  {label:'Roasted 250g Bag', price:850},
  {label:'Roasted 500g Bag', price:1600},
  {label:'Roasted 1kg Bag', price:3100},
  {label:'Green Bean 1kg', price:1900},
  {label:'Café Cup', price:130},
  {label:'Wholesale 5kg', price:14500},
]

export default function Quotations() {
  const [quotes, setQuotes] = useState([])
  const [contacts, setContacts] = useState([])
  const [opps, setOpps] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [viewing, setViewing] = useState(null)
  const [form, setForm] = useState({opportunity_id:'',contact_id:'',valid_until:'',status:'draft',items:[],subtotal:0,discount_pct:0,tax_pct:0,total_rs:0,terms:'Payment within 30 days of delivery.',notes:''})
  const [newItem, setNewItem] = useState({product:'',qty:1,unit_price:0,total:0})

  const load = () => {
    api.get('/crm/quotations/').then(r=>setQuotes(r.data))
    api.get('/crm/contacts/?type=customer').then(r=>setContacts(r.data))
    api.get('/crm/opportunities/').then(r=>setOpps(r.data))
  }
  useEffect(()=>{ load() },[])

  const recalc = (items, disc, tax) => {
    const sub = items.reduce((s,i)=>s+i.total,0)
    const discAmt = sub * (parseFloat(disc)||0) / 100
    const taxAmt = (sub - discAmt) * (parseFloat(tax)||0) / 100
    return { subtotal: sub, total_rs: sub - discAmt + taxAmt }
  }

  const addItem = () => {
    if (!newItem.product || !newItem.qty) return
    const item = {...newItem, total: parseFloat(newItem.qty)*parseFloat(newItem.unit_price)}
    const items = [...form.items, item]
    const {subtotal,total_rs} = recalc(items, form.discount_pct, form.tax_pct)
    setForm(p=>({...p, items, subtotal, total_rs}))
    setNewItem({product:'',qty:1,unit_price:0,total:0})
  }

  const removeItem = idx => {
    const items = form.items.filter((_,i)=>i!==idx)
    const {subtotal,total_rs} = recalc(items, form.discount_pct, form.tax_pct)
    setForm(p=>({...p, items, subtotal, total_rs}))
  }

  const onDiscTax = (field, val) => {
    const upd = {...form, [field]: val}
    const {subtotal,total_rs} = recalc(upd.items, upd.discount_pct, upd.tax_pct)
    setForm({...upd, subtotal, total_rs})
  }

  const submit = async e => {
    e.preventDefault()
    const payload = {...form, contact_id:parseInt(form.contact_id), opportunity_id:parseInt(form.opportunity_id)}
    await api.post('/crm/quotations/', payload)
    setShowForm(false); load()
    setForm({opportunity_id:'',contact_id:'',valid_until:'',status:'draft',items:[],subtotal:0,discount_pct:0,tax_pct:0,total_rs:0,terms:'Payment within 30 days of delivery.',notes:''})
  }

  const updateStatus = async (id, status) => {
    await api.patch(`/crm/quotations/${id}/status?status=${status}`)
    load()
  }

  const del = async id => { if(confirm('Delete quotation?')){await api.delete(`/crm/quotations/${id}`);load()} }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">📋 Quotations</h1>
        <button className="btn btn-primary" onClick={()=>setShowForm(!showForm)}>+ New Quotation</button>
      </div>

      {showForm && (
        <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.55)',display:'flex',alignItems:'flex-start',justifyContent:'center',zIndex:200,overflowY:'auto',padding:'20px 0'}}>
          <div className="card" style={{width:700,margin:'auto'}}>
            <div className="section-title">New Quotation</div>
            <form onSubmit={submit}>
              <div className="form-grid">
                <div className="form-group">
                  <label>Customer *</label>
                  <select required value={form.contact_id} onChange={e=>setForm(p=>({...p,contact_id:e.target.value}))}>
                    <option value="">Select customer…</option>
                    {contacts.map(c=><option key={c.id} value={c.id}>{c.name} {c.company?`(${c.company})`:''}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Linked Opportunity *</label>
                  <select required value={form.opportunity_id} onChange={e=>setForm(p=>({...p,opportunity_id:e.target.value}))}>
                    <option value="">Select opportunity…</option>
                    {opps.map(o=><option key={o.id} value={o.id}>{o.title}</option>)}
                  </select>
                </div>
                <div className="form-group"><label>Valid Until</label><input type="date" value={form.valid_until} onChange={e=>setForm(p=>({...p,valid_until:e.target.value}))} /></div>
                <div className="form-group">
                  <label>Status</label>
                  <select value={form.status} onChange={e=>setForm(p=>({...p,status:e.target.value}))}>
                    <option value="draft">Draft</option><option value="sent">Sent</option><option value="accepted">Accepted</option><option value="rejected">Rejected</option>
                  </select>
                </div>
              </div>

              {/* Line Items */}
              <div style={{margin:'20px 0 10px',fontWeight:700,fontSize:13,color:'var(--primary)'}}>Line Items</div>
              <div style={{background:'var(--bg)',borderRadius:8,padding:12,marginBottom:12}}>
                <div style={{display:'grid',gridTemplateColumns:'2fr 80px 100px 80px 36px',gap:8,marginBottom:8,fontSize:11,fontWeight:700,color:'var(--text-muted)',textTransform:'uppercase'}}>
                  <span>Product</span><span>Qty</span><span>Unit Price</span><span>Total</span><span></span>
                </div>
                {form.items.map((item,i)=>(
                  <div key={i} style={{display:'grid',gridTemplateColumns:'2fr 80px 100px 80px 36px',gap:8,marginBottom:6,alignItems:'center'}}>
                    <span style={{fontSize:13}}>{item.product}</span>
                    <span style={{fontSize:13}}>{item.qty}</span>
                    <span style={{fontSize:13}}>Rs {fmt(item.unit_price)}</span>
                    <span style={{fontSize:13,fontWeight:600}}>Rs {fmt(item.total)}</span>
                    <button type="button" className="btn btn-danger btn-sm" style={{padding:'2px 6px'}} onClick={()=>removeItem(i)}>×</button>
                  </div>
                ))}
                {/* Add item row */}
                <div style={{display:'grid',gridTemplateColumns:'2fr 80px 100px 80px 80px',gap:8,marginTop:10,alignItems:'flex-end'}}>
                  <div className="form-group" style={{margin:0}}>
                    <select value={newItem.product} onChange={e=>{const p=PRODUCTS.find(x=>x.label===e.target.value);setNewItem(n=>({...n,product:e.target.value,unit_price:p?p.price:0,total:p?p.price*n.qty:0}))}}>
                      <option value="">Pick product…</option>
                      {PRODUCTS.map(p=><option key={p.label} value={p.label}>{p.label}</option>)}
                    </select>
                  </div>
                  <input type="number" min="1" value={newItem.qty} onChange={e=>setNewItem(n=>({...n,qty:e.target.value,total:parseFloat(e.target.value)*parseFloat(n.unit_price)}))} style={{padding:'8px'}} />
                  <input type="number" value={newItem.unit_price} onChange={e=>setNewItem(n=>({...n,unit_price:e.target.value,total:parseFloat(e.target.value)*parseFloat(n.qty)}))} style={{padding:'8px'}} />
                  <span style={{fontSize:13,fontWeight:600,paddingBottom:4}}>Rs {fmt(newItem.total)}</span>
                  <button type="button" className="btn btn-accent" onClick={addItem}>+ Add</button>
                </div>
              </div>

              {/* Totals */}
              <div style={{display:'flex',justifyContent:'flex-end'}}>
                <div style={{width:280}}>
                  <div style={{display:'flex',justifyContent:'space-between',padding:'6px 0',borderBottom:'1px solid var(--border)'}}>
                    <span style={{fontSize:13}}>Subtotal</span>
                    <span style={{fontWeight:600}}>Rs {fmt(form.subtotal)}</span>
                  </div>
                  <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'6px 0',borderBottom:'1px solid var(--border)'}}>
                    <span style={{fontSize:13}}>Discount (%)</span>
                    <input type="number" min="0" max="100" value={form.discount_pct} onChange={e=>onDiscTax('discount_pct',e.target.value)} style={{width:70,padding:'4px 8px',textAlign:'right'}} />
                  </div>
                  <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'6px 0',borderBottom:'1px solid var(--border)'}}>
                    <span style={{fontSize:13}}>Tax (%)</span>
                    <input type="number" min="0" max="30" value={form.tax_pct} onChange={e=>onDiscTax('tax_pct',e.target.value)} style={{width:70,padding:'4px 8px',textAlign:'right'}} />
                  </div>
                  <div style={{display:'flex',justifyContent:'space-between',padding:'10px 0',fontWeight:800,fontSize:16,color:'var(--primary)'}}>
                    <span>Total</span>
                    <span>Rs {fmt(form.total_rs)}</span>
                  </div>
                </div>
              </div>

              <div className="form-grid" style={{marginTop:12}}>
                <div className="form-group" style={{gridColumn:'1/-1'}}><label>Terms & Conditions</label><textarea rows={2} value={form.terms} onChange={e=>setForm(p=>({...p,terms:e.target.value}))} style={{resize:'vertical'}} /></div>
                <div className="form-group" style={{gridColumn:'1/-1'}}><label>Notes</label><input value={form.notes} onChange={e=>setForm(p=>({...p,notes:e.target.value}))} /></div>
              </div>

              <div style={{display:'flex',gap:10,marginTop:16}}>
                <button type="submit" className="btn btn-primary">Create Quotation</button>
                <button type="button" className="btn btn-ghost" onClick={()=>setShowForm(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quotations Table */}
      <div className="card" style={{padding:0,overflow:'hidden'}}>
        <table>
          <thead><tr><th>Quote #</th><th>Contact</th><th>Issue Date</th><th>Valid Until</th><th>Items</th><th>Total</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {quotes.map(q=>(
              <tr key={q.id}>
                <td style={{fontWeight:700,color:'var(--primary-light)'}}>{q.quote_number}</td>
                <td>{contacts.find(c=>c.id===q.contact_id)?.name||`#${q.contact_id}`}</td>
                <td>{q.issue_date}</td>
                <td style={{color:q.valid_until&&q.valid_until<new Date().toISOString().split('T')[0]?'var(--danger)':'inherit'}}>{q.valid_until||'—'}</td>
                <td>{Array.isArray(q.items)?q.items.length:0} items</td>
                <td style={{fontWeight:700}}>Rs {fmt(q.total_rs)}</td>
                <td><span className={`badge ${STATUS_BADGE[q.status]||'badge-blue'}`}>{q.status}</span></td>
                <td>
                  <div style={{display:'flex',gap:4}}>
                    <button className="btn btn-ghost btn-sm" onClick={()=>setViewing(q)}>View</button>
                    {q.status==='draft'&&<button className="btn btn-accent btn-sm" onClick={()=>updateStatus(q.id,'sent')}>Send</button>}
                    {q.status==='sent'&&<button className="btn btn-primary btn-sm" onClick={()=>updateStatus(q.id,'accepted')}>Accept</button>}
                    <button className="btn btn-danger btn-sm" onClick={()=>del(q.id)}>Del</button>
                  </div>
                </td>
              </tr>
            ))}
            {quotes.length===0&&<tr><td colSpan={8} style={{textAlign:'center',padding:32,color:'var(--text-muted)'}}>No quotations yet</td></tr>}
          </tbody>
        </table>
      </div>

      {/* View Modal */}
      {viewing && (
        <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.55)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:200}}>
          <div className="card" style={{width:600,maxHeight:'90vh',overflowY:'auto'}}>
            <div style={{display:'flex',justifyContent:'space-between',marginBottom:20}}>
              <div><div style={{fontWeight:800,fontSize:18}}>{viewing.quote_number}</div><div style={{color:'var(--text-muted)',fontSize:13}}>Issued: {viewing.issue_date} · Valid until: {viewing.valid_until||'—'}</div></div>
              <span className={`badge ${STATUS_BADGE[viewing.status]||'badge-blue'}`} style={{height:'fit-content'}}>{viewing.status}</span>
            </div>
            <div style={{marginBottom:16}}>
              <div className="section-title">Items</div>
              <table style={{width:'100%'}}>
                <thead><tr><th>Product</th><th>Qty</th><th>Unit Price</th><th>Total</th></tr></thead>
                <tbody>
                  {(Array.isArray(viewing.items)?viewing.items:[]).map((item,i)=>(
                    <tr key={i}><td>{item.product}</td><td>{item.qty}</td><td>Rs {fmt(item.unit_price)}</td><td style={{fontWeight:600}}>Rs {fmt(item.total)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{display:'flex',justifyContent:'flex-end',gap:0}}>
              <div style={{width:240}}>
                <div style={{display:'flex',justifyContent:'space-between',padding:'4px 0'}}><span>Subtotal</span><span>Rs {fmt(viewing.subtotal)}</span></div>
                <div style={{display:'flex',justifyContent:'space-between',padding:'4px 0'}}><span>Discount ({viewing.discount_pct}%)</span><span>-Rs {fmt(viewing.subtotal*viewing.discount_pct/100)}</span></div>
                <div style={{display:'flex',justifyContent:'space-between',padding:'4px 0'}}><span>Tax ({viewing.tax_pct}%)</span><span>Rs {fmt((viewing.subtotal-viewing.subtotal*viewing.discount_pct/100)*viewing.tax_pct/100)}</span></div>
                <div style={{display:'flex',justifyContent:'space-between',padding:'8px 0',fontWeight:800,fontSize:16,borderTop:'2px solid var(--border)'}}><span>TOTAL</span><span>Rs {fmt(viewing.total_rs)}</span></div>
              </div>
            </div>
            {viewing.terms && <div style={{marginTop:12,padding:10,background:'var(--bg)',borderRadius:6,fontSize:12}}><strong>Terms:</strong> {viewing.terms}</div>}
            <div style={{marginTop:16}}><button className="btn btn-ghost" onClick={()=>setViewing(null)}>Close</button></div>
          </div>
        </div>
      )}
    </div>
  )
}
