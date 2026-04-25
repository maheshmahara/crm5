import { useState, useEffect } from 'react'
import api from '../api/client'

const fmt = n => Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })
const SOURCE_OPTS = ['fresh_cherry', 'dry_cherry', 'parchment', 'green_bean']
const SOURCE_LABELS = { fresh_cherry: 'Fresh Cherry', dry_cherry: 'Dry Cherry', parchment: 'Parchment', green_bean: 'Green Beans' }

export function Procurement() {
  const [records, setRecords] = useState([])
  const [form, setForm] = useState({ source_type: 'fresh_cherry', supplier_name: '', quantity_kg: '', price_per_kg: '', transport_cost: 0, invoice_ref: '', notes: '' })
  const [show, setShow] = useState(false)

  const load = () => api.get('/procurement/').then(r => setRecords(r.data))
  useEffect(() => { load() }, [])

  const submit = async e => {
    e.preventDefault()
    await api.post('/procurement/', form)
    setShow(false); load()
    setForm({ source_type: 'fresh_cherry', supplier_name: '', quantity_kg: '', price_per_kg: '', transport_cost: 0, invoice_ref: '', notes: '' })
  }

  const del = async id => { if (confirm('Delete?')) { await api.delete(`/procurement/${id}`); load() } }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">🌿 Procurement</h1>
        <button className="btn btn-primary" onClick={() => setShow(!show)}>+ Add Record</button>
      </div>

      {show && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="section-title">New Procurement Record</div>
          <form onSubmit={submit}>
            <div className="form-grid">
              <div className="form-group">
                <label>Source Type</label>
                <select value={form.source_type} onChange={e => setForm(p => ({ ...p, source_type: e.target.value }))}>
                  {SOURCE_OPTS.map(o => <option key={o} value={o}>{SOURCE_LABELS[o]}</option>)}
                </select>
              </div>
              <div className="form-group"><label>Supplier Name</label><input value={form.supplier_name} onChange={e => setForm(p => ({ ...p, supplier_name: e.target.value }))} /></div>
              <div className="form-group"><label>Quantity (kg)</label><input type="number" value={form.quantity_kg} onChange={e => setForm(p => ({ ...p, quantity_kg: e.target.value }))} required /></div>
              <div className="form-group"><label>Price per kg (Rs)</label><input type="number" value={form.price_per_kg} onChange={e => setForm(p => ({ ...p, price_per_kg: e.target.value }))} required /></div>
              <div className="form-group"><label>Transport Cost (Rs)</label><input type="number" value={form.transport_cost} onChange={e => setForm(p => ({ ...p, transport_cost: e.target.value }))} /></div>
              <div className="form-group"><label>Invoice Ref</label><input value={form.invoice_ref} onChange={e => setForm(p => ({ ...p, invoice_ref: e.target.value }))} /></div>
            </div>
            <div style={{ marginTop: 16, display: 'flex', gap: 10 }}>
              <button type="submit" className="btn btn-primary">Save</button>
              <button type="button" className="btn btn-ghost" onClick={() => setShow(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <table>
          <thead><tr><th>#</th><th>Source</th><th>Supplier</th><th>Qty (kg)</th><th>Price/kg</th><th>Total Cost</th><th>Transport</th><th>Date</th><th>Invoice</th><th></th></tr></thead>
          <tbody>
            {records.map(r => (
              <tr key={r.id}>
                <td>{r.id}</td>
                <td><span className={`tag tag-${r.source_type.split('_')[0]}`}>{SOURCE_LABELS[r.source_type]}</span></td>
                <td>{r.supplier_name || '—'}</td>
                <td>{fmt(r.quantity_kg)}</td>
                <td>Rs {fmt(r.price_per_kg)}</td>
                <td style={{ fontWeight: 600 }}>Rs {fmt(parseFloat(r.quantity_kg) * parseFloat(r.price_per_kg))}</td>
                <td>Rs {fmt(r.transport_cost)}</td>
                <td>{r.purchase_date}</td>
                <td>{r.invoice_ref || '—'}</td>
                <td><button className="btn btn-danger btn-sm" onClick={() => del(r.id)}>Del</button></td>
              </tr>
            ))}
            {records.length === 0 && <tr><td colSpan={10} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 32 }}>No procurement records</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function Processing() {
  const [records, setRecords] = useState([])
  const [form, setForm] = useState({ stage: 'pulping', input_qty_kg: '', output_qty_kg: '', electricity_cost: 0, labour_cost: 0, other_cost: 0, operator_name: '', notes: '' })
  const [show, setShow] = useState(false)

  const load = () => api.get('/processing/').then(r => setRecords(r.data))
  useEffect(() => { load() }, [])

  const submit = async e => {
    e.preventDefault()
    const payload = { ...form }
    if (payload.input_qty_kg && payload.output_qty_kg) {
      payload.actual_yield = parseFloat(payload.output_qty_kg) / parseFloat(payload.input_qty_kg)
    }
    await api.post('/processing/', payload)
    setShow(false); load()
  }

  const del = async id => { if (confirm('Delete?')) { await api.delete(`/processing/${id}`); load() } }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">⚙️ Processing Stages</h1>
        <button className="btn btn-primary" onClick={() => setShow(!show)}>+ Add Record</button>
      </div>

      {show && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="section-title">New Processing Record</div>
          <form onSubmit={submit}>
            <div className="form-grid">
              <div className="form-group">
                <label>Stage</label>
                <select value={form.stage} onChange={e => setForm(p => ({ ...p, stage: e.target.value }))}>
                  {['pulping','hulling','roasting','packaging'].map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
                </select>
              </div>
              <div className="form-group"><label>Input Qty (kg)</label><input type="number" value={form.input_qty_kg} onChange={e => setForm(p => ({ ...p, input_qty_kg: e.target.value }))} /></div>
              <div className="form-group"><label>Output Qty (kg)</label><input type="number" value={form.output_qty_kg} onChange={e => setForm(p => ({ ...p, output_qty_kg: e.target.value }))} /></div>
              <div className="form-group"><label>Electricity Cost (Rs)</label><input type="number" value={form.electricity_cost} onChange={e => setForm(p => ({ ...p, electricity_cost: e.target.value }))} /></div>
              <div className="form-group"><label>Labour Cost (Rs)</label><input type="number" value={form.labour_cost} onChange={e => setForm(p => ({ ...p, labour_cost: e.target.value }))} /></div>
              <div className="form-group"><label>Operator</label><input value={form.operator_name} onChange={e => setForm(p => ({ ...p, operator_name: e.target.value }))} /></div>
            </div>
            <div style={{ marginTop: 16, display: 'flex', gap: 10 }}>
              <button type="submit" className="btn btn-primary">Save</button>
              <button type="button" className="btn btn-ghost" onClick={() => setShow(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <table>
          <thead><tr><th>#</th><th>Stage</th><th>Input (kg)</th><th>Output (kg)</th><th>Yield %</th><th>Electricity</th><th>Labour</th><th>Operator</th><th>Date</th><th></th></tr></thead>
          <tbody>
            {records.map(r => (
              <tr key={r.id}>
                <td>{r.id}</td>
                <td><span className="badge badge-blue">{r.stage}</span></td>
                <td>{fmt(r.input_qty_kg)}</td>
                <td>{fmt(r.output_qty_kg)}</td>
                <td>{r.actual_yield ? `${(parseFloat(r.actual_yield)*100).toFixed(1)}%` : '—'}</td>
                <td>Rs {fmt(r.electricity_cost)}</td>
                <td>Rs {fmt(r.labour_cost)}</td>
                <td>{r.operator_name || '—'}</td>
                <td>{r.process_date}</td>
                <td><button className="btn btn-danger btn-sm" onClick={() => del(r.id)}>Del</button></td>
              </tr>
            ))}
            {records.length === 0 && <tr><td colSpan={10} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 32 }}>No processing records</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default Procurement
