import React, { useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'

const roles = {patient:'Bệnh nhân',doctor:'Bác sĩ',admin:'Quản trị viên'}
const states = {pending:'Chờ xác nhận',confirmed:'Đã xác nhận',cancelled:'Đã hủy',rejected:'Đã từ chối',completed:'Đã khám'}
const active = a => !['cancelled','rejected'].includes(a.status)
const day = '28/12/2026'
function App() {
  const [{slots,appointments},setData]=useState({slots:[],appointments:[]})
  const [online,setOnline]=useState(null)
  const [time,setTime]=useState('09:00')
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  const [role,setRole]=useState('patient')
  const [selected,select]=useState(null)
  const [tab,setTab]=useState('slots')
  const seq=useRef(0)
  async function read() {
    const ticket=++seq.current
    try {
      const res=await fetch('/data')
      if (!res.ok) throw Error()
      const data=await res.json()
      if (seq.current===ticket) { setData(data); setOnline(true) }
    } catch { if (seq.current===ticket) setOnline(false) }
  }
  useEffect(()=>{
    read()
    const timer=setInterval(()=>{ if(!document.hidden) read() },1000)
    window.addEventListener('focus', read)
    return ()=>{ clearInterval(timer); window.removeEventListener('focus',read) }
  },[])
  async function write(path,body) {
    setBusy(true)
    try {
      const res=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,role})})
      const reply=await res.json()
      if (!res.ok) setMessage(reply.error)
      else if(path==='/slots') {
        setTab('slots'); select(reply.id)
        setMessage('Đã thêm '+body.time+' vào bảng slots.')
      } else {
        setTab('appointments'); select(null)
        setMessage('Lịch MC-'+reply.id+' · '+states[body.status || 'pending'])
      }
    } catch { setMessage('Chưa ghi được. Vui lòng kiểm tra kết nối.') }
    finally { await read(); setBusy(false) }
  }
  const patient=role==='patient'
  const free=slots.filter(s=>!appointments.some(a=>a.slot_id===s.id && active(a)))
  const choice=free.find(s=>s.id===selected)
  const rows=tab==='slots'?slots:appointments
  const pending=appointments.filter(a=>a.status==='pending').length
  return <main>
    <header>
      <strong><span className="logo">+</span> MediCare+</strong>
      <span className={online?'ok':'off'} role="status">{online===null?'Đang kết nối':online?'Đã kết nối SQLite':'Mất kết nối · đang thử lại'}</span>
    </header>
    <div className="layout">
      <section className="editor">
        <p className="eyebrow">MÔ PHỎNG · {day} · DỮ LIỆU MẪU</p>
        <h1>Một lịch khám,<br/>ba vai trò.</h1>
        <p>Thêm khung giờ vào SQLite, sau đó chọn <strong>Đặt lịch</strong> trên màn hình bệnh nhân. Chuyển sang bác sĩ hoặc quản trị viên để duyệt lịch.</p>
        <form onSubmit={e=>{ e.preventDefault(); write('/slots',{time}) }}>
          <label htmlFor="time">Thêm giờ khám cho BS. Nguyễn Văn Minh</label>
          <div className="entry">
            <select id="time" disabled={busy} value={time} onChange={e=>setTime(e.target.value)}>
              {Array.from({length:18},(_,i)=>String(8+Math.floor(i/2)).padStart(2,'0')+':'+(i%2?'30':'00')).map(t=>
              <option key={t} value={t}>{t}{slots.some(s=>s.time===t)?' · Đã có':''}</option>)}
            </select>
            <button disabled={busy || !online || slots.some(s=>s.time===time)}>＋ Thêm giờ</button>
          </div>
        </form>
        <div className="panel">
          <div className="bar"><code>medicare.sqlite</code><span>{rows.length} dòng</span></div>
          <nav>{['slots','appointments'].map(s=><button key={s} aria-pressed={tab===s} onClick={()=>setTab(s)}>{s}</button>)}</nav>
          <div className="scroll" key={tab+rows.length}>
            <table><thead><tr><th>id</th>{tab==='appointments'&&<th>slot_id</th>}<th>time</th><th>{tab==='slots'?'Tình trạng':'status'}</th></tr></thead>
            <tbody>{rows.map(p=><tr className={tab==='slots'&&choice?.id===p.id?'highlight':''} key={p.id}><td>{p.id}</td>{tab==='appointments'&&<td>{p.slot_id}</td>}<td>{p.time}</td><td>{p.status || (free.includes(p)?'Còn trống':'Đã đặt')}</td></tr>)}</tbody></table>
            {!rows.length&&<small>Chưa có dữ liệu.</small>}
          </div>
        </div>
        <small role="status">{message || 'Bảng tự cập nhật mỗi giây. Chỉ dùng dữ liệu mẫu.'}</small>
      </section>
      <aside aria-label="Màn hình mô phỏng">
        <nav className="roles">{Object.entries(roles).map(([k,v])=><button key={k} aria-pressed={role===k} onClick={()=>{setRole(k);setTab(k==='patient'?'slots':'appointments')}}>{v}</button>)}</nav>
        <div className="phone">
          <div className="head">
            <div className="notch"></div>
            <div>{patient?'Xin chào, Nguyễn Thảo Ly':role==='admin'?'Quản trị viên':'BS. Nguyễn Văn Minh'}</div>
            <h2>{patient?'Chọn lịch khám':role==='doctor'?'Lịch hẹn khám':'Quản lý lịch hẹn'}</h2>
          </div>
          <div className="feed" key={role}>
            <div className="identity">
              <span className="avatar">{patient?'NM':pending}</span>
              <div><strong>{patient?'BS. Nguyễn Văn Minh':'Lịch chờ xác nhận'}</strong><div>{patient?'Nội khoa · Bệnh viện Đà Nẵng':day+' · Nội khoa'}</div></div>
            </div>
            {patient&&<>
              <h3>Khung giờ trống · {day}</h3>
              <div className="slots">{free.map(s=><button key={s.id} aria-pressed={choice?.id===s.id} onClick={()=>select(s.id)}>{s.time}</button>)}</div>
              <button className="book" disabled={busy||!choice||!online} onClick={()=>write('/book',{slot_id:choice.id})}>{choice?'Đặt lịch · '+choice.time:free.length?'Chọn giờ khám':'Đã hết giờ trống'}</button>
            </>}
            <h3>{patient?'Lịch hẹn của tôi':'Danh sách lịch hẹn'}</h3>
            {!appointments.length&&<p>Chưa có lịch hẹn.</p>}
            {appointments.map(a=>{
              const action=(status,label,style='')=><button className={style} disabled={busy||!online} onClick={()=>write('/decide',{id:a.id,status})}>{label}</button>
              return <article key={a.id}>
                <div className="line"><strong>{a.time} · MC-{a.id}</strong><span className={a.status}>{states[a.status]}</span></div>
                <div>{patient?'BS. Nguyễn Văn Minh':'Nguyễn Thảo Ly'} · {day}</div>
                <div className="actions">
                  {patient && ['pending','confirmed'].includes(a.status) && action('cancelled','Hủy lịch','decline')}
                  {!patient && a.status==='pending'&&<>{action('rejected','Từ chối','decline')}{action('confirmed','Xác nhận')}</>}
                  {role==='doctor'&&a.status==='confirmed'&&action('completed','Hoàn tất khám')}
                </div>
              </article>
            })}
          </div>
        </div>
        <small>React web · Giả lập vai trò, chưa đăng nhập</small>
      </aside>
    </div>
  </main>
}
createRoot(document.getElementById('root')).render(<App/>)
