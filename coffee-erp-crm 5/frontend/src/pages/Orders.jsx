import { useState, useEffect } from 'react'
import api from '../api/client'

const fmt = n => Number(n||0).toLocaleString('en-IN',{maximumFractionDigits:2})
const STATUS_COLORS = {pending:'#ffd166',confirmed:'#74b9ff',processing:'#a29bfe',shipped:'#fd79a8',delivered:'#55efc4',cancelled:'#ff7675'}
const PAYMENT_BADGE = {unpaid:'badge-red',partial:'badge-yellow',paid:'badge-green'}

const PRODUCTS = [
  {label:'Roasted 250g Bag', price:850},
  {label:'Roasted 500g Bag', price:1600},
  {label:'Roasted 1kg Bag', price:3100},
  {label:'Café Cup', price:130},
  {label:'Green Bean 1kg', price:1900},
  {label:'Wholesale 5kg', price:14500},
]

export default function Orders() {
  const [orders, setOrders] = useState([])
  const [contacts, setContacts] = useState([])
  const [quotes, setQuotes] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [filter, setFilter] = useState('')
  const [form, setForm] = useState({contact_id:'',quotation_id:'',order_date:'',delivery_date:'',status:'pending',items:[],subtotal:0,discount_rs:0,total_rs:0,payment_status:'unpaid',payment_date:'',delivery_address:'',notes:''})
  const [newItem, setNewItem] = useState({product:'',qty:1,unit_price:0,total:0})

  const load = () => {
    const params = filter ? `?status=${filter}` : ''
    api.get(`/crm/orders/${params}`).then(r=>setOrders(r.data))
    api.get('/crm/contacts/?type=customer').then(r=>setContacts(r.data))
    api.get('/crm/quotations/').then(r=>setQuotes(r.data))
  }
  useEffect(()=>{ load() },[filter])

  const recalc = (items, disc) => {
    const sub = items.reduce((s,i)=>s+i.total,0)
    return { subtotal: sub, total_rs: sub - (parseFloat(disc)||0) }
  }

  const addItem = () => {
    if (!newItem.product || !newItem.qty) return
    const item = {...newItem, total: parseFloat(newItem.qty)*parseFloat(newItem.unit_price)}
    const items = [...form.items, item]
    const {subtotal,total_rs} = recalc(items, form.discount_rs)
    setForm(p=>({...p, items, subtotal, total_rs}))
    setNewItem({product:'',qty:1,unit_price:0,total:0})
  }

  const removeItem = idx => {
    const items = form.items.filter((_,i)=>i!==idx)
    const {subtotal,total_rs} = recalc(items, form.discount_rs)
    setForm(p=>({...p, items, subtotal, total_rs}))
  }

  const submit = async e => {
    e.preventDefault()
    const payload = {...form, contact_id:parseInt(form.contact_id)}
    if (payload.quotation_id) payload.quotation_id = parseInt(payload.quotation_id)
    else delete payload.quotation_id
    await api.post('/crm/orders/', payload)
    setShowForm(false); load()
    setForm({contact_id:'',quotation_id:'',order_date:'',delivery_date:'',status:'pending',items:[],subtotal:0,discount_rs:0,total_rs:0,payment_status:'unpaid',payment_date:'',delivery_address:'',notes:''})
  }

  const updateStatus = async (id, status) => { await api.patch(`/crm/orders/${id}/status?status=${status}`); load() }
  const del = async id => { if(confirm('Delete order?')){await api.delete(`/crm/orders/${id}`);load()} }

  const ORDER_STATUSES = ['pending','confirmed','processing','shipped','delivered','cancelled']

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">🛒 Customer Orders</h1>
        <button className="btn btn-primary" onClick={()=>setShowForm(!showForm)}>+ New Order</button>
      </div>

      {/* Status filter tabs */}
      <div style={{display:'flex',gap:6,marginBottom:16,flexWrap:'wrap'}}>
        <button className={`btn ${!filter?'btn-primary':'btn-ghost'}`} onClick={()=>setFilter('')}>All</button>
        {ORDER_STATUSES.map(s=>(
          <button key={s} className={`btn ${filter===s?'btn-primary':'btn-ghost'}`} onClick={()=>setFilter(s)}
            style={{borderLeft:`3px solid ${STATUS_COLORS[s]}`}}>
            {s}
          </button>
        ))}
      </div>

      {showForm && (
        <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.55)',display:'flex',alignItems:'flex-start',justifyContent:'center',zIndex:200,overflowY:'auto',padding:'20px 0'}}>
          <div className="card" style={{width:680,margin:'auto'}}>
            <div className="section-title">New Customer Order</div>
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
                  <label>From Quotation</label>
                  <select value={form.quotation_id} onChange={e=>setForm(p=>({...p,quotation_id:e.target.value}))}>
                    <option value="">None</option>
                    {quotes.filter(q=>q.status==='accepted').map(q=><option key={q.id} value={q.id}>{q.quote_number} — Rs {fmt(q.total_rs)}</option>)}
                  </select>
                </div>
                <div className="form-group"><label>Order Date</label><input type="date" value={form.order_date} onChange={e=>setForm(p=>({...p,order_date:e.target.value}))} /></div>
                <div className="form-group"><label>Delivery Date</label><input type="date" value={form.delivery_date} onChange={e=>setForm(p=>({...p,delivery_date:e.target.value}))} /></div>
                <div className="form-group">
                  <label>Status</label>
                  <select value={form.status} onChange={e=>setForm(p=>({...p,status:e.target.value}))}>
                    {ORDER_STATUSES.map(s=><option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Payment Status</label>
                  <select value={form.payment_status} onChange={e=>setForm(p=>({...p,payment_status:e.target.value}))}>
                    <option value="unpaid">Unpaid</option><option value="partial">Partial</option><option value="paid">Paid</option>
                  </select>
                </div>
                <div className="form-group" style={{gridColumn:'1/-1'}}><label>Delivery Address</label><textarea rows={2} value={form.delivery_address} onChange={e=>setForm(p=>({...p,delivery_address:e.target.value}))} style={{resize:'vertical'}} /></div>
              </div>

              {/* Line Items */}
              <div style={{margin:'16px 0 8px',fontWeight:700,fontSize:13,color:'var(--primary)'}}>Order Items</div>
              <div style={{background:'var(--bg)',borderRadius:8,padding:12,marginBottom:12}}>
                {form.items.length>0 && (
                  <div>
                    <div style={{display:'grid',gridTemplateColumns:'2fr 70px 100px 90px 36px',gap:8,marginBottom:6,fontSize:11,fontWeight:700,color:'var(--text-muted)',textTransform:'uppercase'}}>
                      <span>Product</span><span>Qty</span><span>Unit Price</span><span>Total</span><span></span>
                    </div>
                    {form.items.map((item,i)=>(
                      <div key={i} style={{display:'grid',gridTemplateColumns:'2fr 70px 100px 90px 36px',gap:8,marginBottom:6,alignItems:'center'}}>
                        <span style={{fontSize:13}}>{item.product}</span>
                        <span>{item.qty}</span>
                        <span>Rs {fmt(item.unit_price)}</span>
                        <span style={{fontWeight:600}}>Rs {fmt(item.total)}</span>
                        <button type="button" className="btn btn-danger btn-sm" style={{padding:'2px 6px'}} onClick={()=>removeItem(i)}>×</button>
                      </div>
                    ))}
                  </div>
                )}
                <div style={{display:'grid',gridTemplateColumns:'2fr 70px 100px 90px 80px',gap:8,marginTop:8,alignItems:'flex-end'}}>
                  <select value={newItem.product} onChange={e=>{const p=PRODUCTS.find(x=>x.label===e.target.value);setNewItem(n=>({...n,product:e.target.value,unit_price:p?p.price:0,total:p?p.price*n.qty:0}))}}>
                    <option value="">Pick product…</option>
                    {PRODUCTS.map(p=><option key={p.label} value={p.label}>{p.label}</option>)}
                  </select>
                  <input type="number" min="1" value={newItem.qty} onChange={e=>setNewItem(n=>({...n,qty:e.target.value,total:parseFloat(e.target.value)*parseFloat(n.unit_price)}))} style={{padding:'8px'}} />
                  <input type="number" value={newItem.unit_price} onChange={e=>setNewItem(n=>({...n,unit_price:e.target.value,total:parseFloat(e.target.value)*parseFloat(n.qty)}))} style={{padding:'8px'}} />
                  <span style={{fontSize:13,fontWeight:600}}>Rs {fmt(newItem.total)}</span>
                  <button type="button" className="btn btn-accent" onClick={addItem}>+ Add</button>
                </div>
              </div>

              <div style={{display:'flex',justifyContent:'flex-end',marginBottom:12}}>
                <div style={{width:260}}>
                  <div style={{display:'flex',justifyContent:'space-between',padding:'5px 0',borderBottom:'1px solid var(--border)'}}><span>Subtotal</span><span>Rs {fmt(form.subtotal)}</span></div>
                  <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'5px 0',borderBottom:'1px solid var(--border)'}}>
                    <span>Discount (Rs)</span>
                    <input type="number" value={form.discount_rs} onChange={e=>{const d=parseFloat(e.target.value)||0;const {subtotal}=recalc(form.items,0);setForm(p=>({...p,discount_rs:d,total_rs:subtotal-d}))}} style={{width:80,padding:'4px 8px',textAlign:'right'}} />
                  </div>
                  <div style={{display:'flex',justifyContent:'space-between',padding:'8px 0',fontWeight:800,fontSize:15,color:'var(--primary)'}}><span>Total</span><span>Rs {fmt(form.total_rs)}</span></div>
                </div>
              </div>

              <div className="form-group"><label>Notes</label><input value={form.notes} onChange={e=>setForm(p=>({...p,notes:e.target.value}))} /></div>
              <div style={{display:'flex',gap:10,marginTop:16}}>
                <button type="submit" className="btn btn-primary">Create Order</button>
                <button type="button" className="btn btn-ghost" onClick={()=>setShowForm(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="card" style={{padding:0,overflow:'hidden'}}>
        <table>
          <thead><tr><th>Order #</th><th>Customer</th><th>Date</th><th>Delivery</th><th>Items</th><th>Total</th><th>Status</th><th>Payment</th><th>Actions</th></tr></thead>
          <tbody>
            {orders.map(o=>(
              <tr key={o.id}>
                <td style={{fontWeight:700,color:'var(--primary-light)'}}>{o.order_number}</td>
                <td>{contacts.find(c=>c.id===o.contact_id)?.name||`#${o.contact_id}`}</td>
                <td style={{fontSize:12}}>{o.order_date}</td>
                <td style={{fontSize:12,color:o.delivery_date&&o.delivery_date<new Date().toISOString().split('T')[0]&&o.status!=='delivered'?'var(--danger)':'inherit'}}>{o.delivery_date||'—'}</td>
                <td>{Array.isArray(o.items)?o.items.length:0}</td>
                <td style={{fontWeight:700}}>Rs {fmt(o.total_rs)}</td>
                <td>
                  <select value={o.status} onChange={e=>updateStatus(o.id,e.target.value)}
                    style={{fontSize:11,padding:'3px 6px',borderRadius:10,background:STATUS_COLORS[o.status]+'33',border:`1px solid ${STATUS_COLORS[o.status]}`,color:STATUS_COLORS[o.status],fontWeight:700,cursor:'pointer'}}>
                    {ORDER_STATUSES.map(s=><option key={s} value={s}>{s}</option>)}
                  </select>
                </td>
                <td><span className={`badge ${PAYMENT_BADGE[o.payment_status]||'badge-yellow'}`}>{o.payment_status}</span></td>
                <td><button className="btn btn-danger btn-sm" onClick={()=>del(o.id)}>Del</button></td>
              </tr>
            ))}
            {orders.length===0&&<tr><td colSpan={9} style={{textAlign:'center',padding:32,color:'var(--text-muted)'}}>No orders yet</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}
