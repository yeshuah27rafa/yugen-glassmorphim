import { useState } from "react";
import { ArrowUpRight, ChevronDown, Download } from "lucide-react";
import { useApi } from "../../hooks/useApi.js";
import { OrderDialog, Snapshot } from "./Orders.jsx";
import { dateText, label, matchesText, money, units } from "./orderUtils.js";

const tabs=["Piezas","Clientes","Pedidos","Reposición"];
const fields=[
  ["Pieza","SKU","Unidades","Pedidos","Importe de las piezas"],
  ["Cliente","Pedidos","Unidades","Total pagado"],
  ["Pedido","Fecha de creación","Cliente","Unidades","Estado","Pago","Total del pedido"],
  ["Pieza","SKU","Disponible","Nivel de reposición"]
];
function exportTable(rows,columns,title) {
  const quote=value=>{
    const raw=String(value??"");
    const safe=/^\s*[=+@-]/.test(raw)?"'"+raw:raw;
    return '"'+safe.replaceAll('"','""')+'"';
  };
  const csv=[columns,...rows].map(row=>row.map(quote).join(",")).join("\r\n");
  const url=URL.createObjectURL(new Blob(["\uFEFF",csv],{type:"text/csv;charset=utf-8"}));
  const link=document.createElement("a");
  link.href=url;link.download=title+".csv";link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

// Una fila conserva las compras que justifican sus cifras, aunque la pieza cambie después.
function summarize(orders,byCustomer) {
  const index=new Map();
  for(const order of orders){
    for(const line of order.items){
      const id=byCustomer ? order.customer : line.product;
      if(!index.has(id)) index.set(id,{id,name:byCustomer?order.customerSnapshot.name:line.nameSnapshot,
        line,orders:new Map(),count:0,amount:0});
      const row=index.get(id);
      row.count+=line.quantity;
      if(!byCustomer) row.amount+=line.lineTotalCents;
      else if(!row.orders.has(order._id)) row.amount+=order.totalCents;
      row.orders.set(order._id,order);
    }
  }
  return [...index.values()].sort((a,b)=>byCustomer ? b.amount-a.amount : b.count-a.count || b.amount-a.amount);
}

function Ledger({data,onNavigate,selectOrder}) {
  const [tab,switchTab]=useState(0);
  const [q,search]=useState("");
  const [expanded,expand]=useState(null);
  const [status,filter]=useState("");
  const [currency,change]=useState(data.sales[0]?._id || data.entries[0]?.currency || "USD");
  const currencies=[...new Set(data.entries.map(o=>o.currency))];
  const price=cents=>money(cents,currency);
  const within=value=>value && value>=data.since && value<=data.until;
  const entries=data.entries.filter(o=>o.currency===currency);
  const paid=entries.filter(o=>o.payment.status==="verified" && within(o.payment.reviewedAt));
  const recent=entries.filter(o=>within(o.createdAt));
  const total=paid.reduce((n,o)=>n+o.totalCents,0);
  const buyers=summarize(paid,true);
  const pieces=summarize(paid,false);
  const volume=pieces.reduce((n,p)=>n+p.count,0);
  const selected=[pieces,buyers,recent,data.stock][tab].filter(row=>{
    if(tab===2) return (!status || row.status===status) && matchesText([row.code,row.customerSnapshot.name,...row.items.map(i=>i.nameSnapshot)].join(" "),q);
    return matchesText([row.name,row.sku,row.line?.skuSnapshot,...(row.orders ? [...row.orders.values()].flatMap(o=>[o.code,o.customerSnapshot.name,...o.items.map(i=>i.nameSnapshot)]) : [])].join(" "),q);
  });
  const columns=fields[tab];
  function cells(row) {
    if(tab===0) return [row.name,row.line.skuSnapshot,row.count,row.orders.size,(row.amount/100).toFixed(2)];
    if(tab===1) return [row.name,row.orders.size,row.count,(row.amount/100).toFixed(2)];
    if(tab===2) return [row.code,dateText(row.createdAt),row.customerSnapshot.name,units(row.items),label(row.status),label(row.payment.status),(row.totalCents/100).toFixed(2)];
    return [row.name,row.sku,row.availableUnits,row.reorderPoint];
  }
  function choose(index){switchTab(index);expand(null);search("");filter("");}
  return <>
    <div className="report-summary">
      <div><small>Pagos verificados</small><strong>{price(total)}</strong><span>{paid.length} pedidos · Entrega e impuestos incluidos</span></div>
      <div><small>Promedio por pedido</small><strong>{paid.length?price(Math.round(total/paid.length)):"—"}</strong><span>{buyers.length} clientes con pagos verificados</span></div>
      <div><small>Unidades vendidas</small><strong>{volume}</strong><span>{pieces.length} piezas distintas</span></div>
    </div>
    <div className="ledger-tabs"><div className="studio-tabs">{tabs.map((t,i)=>
      <button key={t} aria-pressed={tab===i} onClick={()=>choose(i)}>{t}</button>)}</div>
      {currencies.length>1 && tab!==3 && <select aria-label="Moneda" value={currency} onChange={e=>{change(e.target.value);choose(tab);}}>{currencies.map(c=><option key={c}>{c}</option>)}</select>}
    </div>
    <section className="ledger">
      <h2>{["Piezas vendidas","Compras por cliente","Pedidos del periodo","Inventario para reponer"][tab]}</h2>
      <p>{[
        "Abre una pieza para ver quién la compró y en qué pedido. Los importes excluyen entrega e impuestos.",
        "Abre un cliente para ver las piezas, unidades y pedidos que pagó durante el periodo.",
        "Pedidos creados en el periodo, incluidos los pendientes y cancelados. Las ventas de arriba se cuentan por fecha de verificación.",
        "Hasta 20 piezas con menos existencias disponibles en este momento. El periodo del reporte no afecta al inventario."
      ][tab]}</p>
      <div className="desk-filters">
        <input type="search" aria-label="Buscar en el reporte" value={q} onChange={e=>search(e.target.value)} placeholder={tab===3?"Buscar por pieza o SKU":"Buscar por pieza, cliente o pedido"}/>
        {tab===2 && <select aria-label="Estado del pedido" value={status} onChange={e=>filter(e.target.value)}><option value="">Todos los estados</option>
          {[...new Set(recent.map(o=>o.status))].map(s=><option key={s} value={s}>{label(s)} ({recent.filter(o=>o.status===s).length})</option>)}</select>}
        <small>{selected.length} filas</small>
        <button className="btn-ghost" disabled={!selected.length} onClick={()=>exportTable(selected.map(cells),columns.map((c,i)=>tab!==3 && i===columns.length-1?c+" ("+currency+")":c),"Yugen-"+tabs[tab]+"-"+data.today+"-"+data.rangeDays+"d")}><Download/>Exportar CSV</button>
      </div>
      {selected.map(row=>{
        if(tab===3)return <button key={row._id} className="ledger-row" onClick={()=>onNavigate("inventario",{stock:"low"})}>
          <div><b>{row.name}</b><small>{row.sku}</small></div><span>{row.availableUnits} disponibles · mínimo {row.reorderPoint}</span><ArrowUpRight/></button>;
        if(tab===2)return <button className="ledger-row" key={row._id} onClick={()=>selectOrder(row._id)}>
          <div><b>{row.code} · {row.customerSnapshot.name}</b><small>{dateText(row.createdAt)} · {units(row.items)} uds.</small></div>
          <span>{label(row.status)}</span><strong>{price(row.totalCents)}</strong><ArrowUpRight/></button>;
        const open=expanded===row.id;
        return <article key={row.id}>
          <button className="ledger-row" aria-expanded={open} onClick={()=>expand(open?null:row.id)}>
            {!tab && <Snapshot line={row.line}/>}
            <div><b>{row.name}</b><small>{!tab && row.line.skuSnapshot+" · "}{row.orders.size} {row.orders.size===1?"pedido":"pedidos"} · {row.count} uds.</small></div>
            <strong>{price(row.amount)}</strong><ChevronDown/></button>
          {open && <div className="ledger-lines">
            {tab===1 && row.id && <button className="text-link" onClick={()=>onNavigate("clientes",{id:row.id})}>Ver ficha del cliente <ArrowUpRight/></button>}
            {[...row.orders.values()].map(o=>{
              const lines=tab ? o.items : o.items.filter(i=>i.product===row.id);
              return <button key={o._id} onClick={()=>selectOrder(o._id)}>
                <div><b>{o.code} · {tab?label(o.status):o.customerSnapshot.name}</b><small>{dateText(o.payment.reviewedAt)}</small>
                  {lines.map((l,i)=><p key={i}>{l.quantity} × {l.nameSnapshot} · {price(l.lineTotalCents)}</p>)}</div>
                <span>Ver pedido ↗</span></button>;
            })}
          </div>}
        </article>;
      })}
      {!selected.length && <p className="empty">No hay resultados con esta selección.</p>}
      {tab===3 && <button className="btn" onClick={()=>onNavigate("proveedores")}>Proveedores activos ({data.activeSuppliers}) ↗</button>}
    </section>
  </>;
}

export default function Reports({onNavigate}) {
  const [days,setDays]=useState(()=>new URLSearchParams(location.search).get("days")==="7"?"7":"30");
  const [selected,selectOrder]=useState("");
  const report=useApi("/admin/reports?detail=1&days="+days);
  return <section className="admin-panel report-desk">
    <header className="admin-panel__head"><div><p className="micro">Actividad comercial · Panamá</p><h1 id="admin-reports-title">Reportes</h1>
      <p>Totales del periodo y detalle de cada compra.</p></div>
      <label className="field">Periodo<select value={days} onChange={e=>setDays(e.target.value)}><option value="7">Últimos 7 días</option><option value="30">Últimos 30 días</option></select></label></header>
    {report.status==="error"?<p role="alert">{report.error} <button onClick={report.reload}>Reintentar</button></p>:
      report.status==="ready" && report.data.rangeDays===Number(days)?<Ledger data={report.data} onNavigate={onNavigate} selectOrder={selectOrder}/>:<p role="status">Preparando el reporte…</p>}
    {selected && <OrderDialog key={selected} id={selected} close={()=>selectOrder("")} onChange={report.reload} onNavigate={onNavigate}/>}
  </section>;
}
