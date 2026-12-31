import { useState } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useApi } from "../../hooks/useApi.js";

const dateLabel = new Intl.DateTimeFormat("es-PA", {day:"numeric", month:"short", timeZone:"UTC"});
const short = date => dateLabel.format(new Date(date+"T12:00:00Z"));
const countText = n => n + (n === 1 ? " pedido" : " pedidos");

function Bars({report, onNavigate}) {
  const [chosen, choose] = useState("");
  const [currency, changeCurrency] = useState("USD");
  const total = report.sales.find(s=>s._id===currency) || report.sales[0] || {_id:"USD",count:0,revenueCents:0};
  const format = new Intl.NumberFormat("es-PA",{style:"currency",currency:total._id});
  const money = cents => format.format(cents/100);
  const days = Array.from({length:report.rangeDays},(_,i)=>{
    const date = new Date(Date.parse(report.today) - (report.rangeDays-1-i)*86400000).toISOString().slice(0,10);
    return report.daily.find(d=>d.date===date && d.currency===total._id) || {date,count:0,revenueCents:0};
  });
  const peak = Math.max(...days.map(d=>d.revenueCents),0);
  const active = days.find(d=>d.date===chosen) || (peak && days.find(d=>d.revenueCents===peak)) || days.at(-1);
  const index = days.indexOf(active);
  return <>
    <div className="sales-sum"><strong>{money(total.revenueCents)}</strong>
      <span>{countText(total.count)} · {short(days[0].date)} – {short(report.today)}</span>
      {report.sales.length>1 && <select aria-label="Moneda" value={total._id} onChange={e=>changeCurrency(e.target.value)}>{report.sales.map(s=><option key={s._id}>{s._id}</option>)}</select>}
    </div>
    {total.count ? <>
      <div className="sales-bars" role="group" aria-label="Importes diarios de pagos verificados">
        {days.map((d,i)=><button key={d.date} type="button" aria-label={short(d.date)+", "+money(d.revenueCents)+", "+countText(d.count)}
          aria-pressed={active===d} onPointerEnter={()=>choose(d.date)} onFocus={()=>choose(d.date)} onClick={()=>choose(d.date)}>
          <i style={{height:Math.max(1.5,100*d.revenueCents/(peak||1))+"%"}} data-empty={!d.revenueCents}/>
          {(days.length===7 || i%5===0 || i===29) && <span>{d.date.slice(-2)}</span>}
        </button>)}
      </div>
      <div className="sales-readout">
        <button type="button" aria-label="Día anterior" disabled={!index} onClick={()=>choose(days[index-1].date)}><ChevronLeft/></button>
        <span aria-live="polite">{short(active.date)} · <b>{money(active.revenueCents)}</b> · {countText(active.count)}</span>
        <button type="button" aria-label="Día siguiente" disabled={index===days.length-1} onClick={()=>choose(days[index+1].date)}><ChevronRight/></button>
      </div>
    </> : <p className="sales-empty">Aún no hay pagos verificados en este periodo.</p>}
    <footer><small>Fecha de verificación · Panamá</small><button onClick={()=>onNavigate("reportes",{days:report.rangeDays})}>Ver reporte <ArrowUpRight/></button></footer>
  </>;
}

export default function SalesChart({onNavigate}) {
  const [days,setDays] = useState(7);
  const report = useApi("/admin/reports?days="+days);
  return <section className="sales-chart" aria-label="Ventas diarias">
    <header><h2>Ventas verificadas</h2><div className="studio-tabs">{[7,30].map(n=>
      <button key={n} type="button" aria-pressed={days===n} onClick={()=>setDays(n)}>{n} días</button>)}</div></header>
    {report.status==="error" ? <p role="alert">{report.error} <button onClick={report.reload}>Reintentar</button></p> :
      report.status==="ready" && report.data.rangeDays===days ? <Bars report={report.data} onNavigate={onNavigate}/> : <p role="status">Cargando ventas…</p>}
  </section>;
}
