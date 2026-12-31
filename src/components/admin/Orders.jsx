import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowUpRight, ChevronRight, Printer, Package } from "lucide-react";
import { useApi } from "../../hooks/useApi.js";
import { apiPost } from "../../api/client.js";
import { Modal } from "../Shop.jsx";
import DataState from "../DataState.jsx";
import { dateText, label, money, NEXT_STATES, units, matchesText } from "./orderUtils.js";

const states=["awaiting_payment","payment_review","payment_rejected","confirmed","preparing","ready_for_pickup","in_transit","delivered","canceled","refunded"];

export function Snapshot({line}){
  const [failed,setFailed]=useState(false);
  return line?.imageSnapshot?.url && !failed ?
    <img src={line.imageSnapshot.url} alt={line.imageSnapshot.alt || line.nameSnapshot} onError={()=>setFailed(true)}/> : <Package/>;
}

function OrderSheet({order,onNavigate,onChange,reload,busy,setBusy,notice,notify}) {
  const [note,setNote]=useState("");
  const {payment,customerSnapshot:client,delivery}=order;
  const price=cents=>money(cents,order.currency);
  const address=delivery.addressSnapshot || {};
  const next=(NEXT_STATES[order.status] || []).filter(s=>s!==(delivery.method==="pickup"?"in_transit":"ready_for_pickup"));
  async function act(value) {
    const paymentAction=["verified","rejected"].includes(value);
    if(value==="rejected" && !note.trim()){notify("Escribe el motivo del rechazo para el cliente.");return;}
    if(value==="canceled" && !confirm("¿Cancelar el pedido y liberar sus reservas?")) return;
    setBusy(true);notify("");
    try {
      await apiPost("/admin/orders/"+order._id+(paymentAction?"/payment-decision":"/status"),
        paymentAction ? {decision:value,note} : {status:value,note});
      setNote("");notify(value==="verified"?"Pago verificado y pedido confirmado.":value==="rejected"?"Pago rechazado. El cliente puede corregir la referencia.":"Estado actualizado.");
      reload();onChange();
    } catch(err) { notify(err.message); }
    finally { setBusy(false); }
  }
  return <>
    <header className="receipt-head"><span className="micro">Pedido · {dateText(order.createdAt)}</span>
      <h2>{order.code}</h2><div><span className="order-state">{label(order.status)}</span>
      <button type="button" onClick={()=>window.print()}><Printer/>Imprimir</button></div>
    </header>
    <div className="receipt-body">
      <section className="receipt-client">
        <div><small>Cliente</small><strong>{client.name}</strong><p>{client.email}</p><p>{client.phone}</p>
          {order.customer && client.email && <button disabled={busy} onClick={()=>onNavigate("clientes",{id:order.customer})}>Ver cliente <ArrowUpRight/></button>}</div>
        <div><small>Entrega</small><strong>{label(delivery.method)}</strong>
          <p>{[address.recipient,address.line1,address.line2,address.city,address.district,address.province,address.postalCode].filter(x=>typeof x==="string" && x).join(" · ")}</p>
          <p>{delivery.instructions}</p></div>
      </section>
      <section><h3>Piezas del pedido <small>{units(order.items)} uds.</small></h3>
        {order.items.map((line,i)=><div className="receipt-line" key={i}>
          <Snapshot line={line}/><div><b>{line.nameSnapshot}</b><small>{line.skuSnapshot}</small>
            <p>{line.quantity} × {price(line.unitPriceCents)}</p></div>
          <strong>{price(line.lineTotalCents)}</strong></div>)}
        <div className="receipt-totals">
          <p>Subtotal <span>{price(order.subtotalCents)}</span></p>
          <p>Entrega <span>{price(order.shippingCents)}</span></p>
          {!!order.taxCents && <p>Impuestos <span>{price(order.taxCents)}</span></p>}
          <b>Total <span>{price(order.totalCents)}</span></b>
        </div>
      </section>
      <section>
        <h3>Pago · Yappy <span className="order-state">{label(payment.status)}</span></h3>
        {payment.customerReference && <p>Referencia · {payment.customerReference}</p>}
        {payment.submittedAt && <p>Recibido el {dateText(payment.submittedAt)}</p>}
        {payment.reviewedAt && <p>Revisado el {dateText(payment.reviewedAt)} {payment.reviewedBy?.name && "por "+payment.reviewedBy.name}</p>}
        {payment.hasProof && <a className="btn" target="_blank" rel="noreferrer" href={"/api/admin/orders/"+order._id+"/payment-proof"}>Abrir comprobante privado ↗</a>}
        {payment.rejectionReason && <p>Motivo del rechazo · {payment.rejectionReason}</p>}
        {notice && <p role="status">{notice}</p>}
        {(next.length>0 || order.status==="payment_review") && <div className="receipt-actions">
          {order.status==="payment_review" && <p>Comprueba el ingreso antes de verificar. Para rechazar, indica el motivo.</p>}
          <label className="field">Comentario para el historial del cliente
            <textarea disabled={busy} value={note} rows={2} maxLength={1000} onChange={e=>setNote(e.target.value)}/></label>
          {order.status==="payment_review" && <><button className="button" disabled={busy} onClick={()=>act("verified")}>Verificar pago</button>
            <button className="btn-ghost" disabled={busy} onClick={()=>act("rejected")}>Rechazar pago</button></>}
          {next.map(s=><button key={s} className={s==="canceled"?"btn-ghost":"button"} disabled={busy} onClick={()=>act(s)}>
            {s==="canceled"?"Cancelar pedido":"Pasar a "+label(s).toLowerCase()}</button>)}
        </div>}
      </section>
      <section><h3>Historial</h3><ol className="receipt-events">
        {order.events.slice().reverse().map((event,i)=><li key={i}>
          <b>{label(event.to) || event.type}</b><small>{dateText(event.at)} · {({customer:"Cliente",admin:"Administración",system:"Sistema"})[event.actorRole] || "Sistema"}</small>
          {event.note && <p>{event.note}</p>}</li>)}</ol></section>
    </div>
  </>;
}

export function OrderDialog({id,close,onNavigate,onChange}) {
  const detail=useApi("/admin/orders/"+encodeURIComponent(id));
  const [busy,setBusy]=useState(false);
  const [notice,notify]=useState("");
  return <Modal close={()=>{if(!busy)close();}} title="Detalle de pedido" className="receipt">
    <DataState state={detail} render={order=><OrderSheet {...{order,onNavigate,onChange,busy,setBusy,notice,notify}} reload={detail.reload}/>}/>
    {detail.status==="error" && <button className="btn" onClick={detail.reload}>Reintentar</button>}
  </Modal>;
}

export default function Orders({onNavigate}) {
  const [params,set]=useSearchParams();
  const [query,search]=useState("");
  const status=params.get("status") || "";
  const selected=params.get("id");
  const orders=useApi("/admin/orders"+(status?"?status="+encodeURIComponent(status):""));
  const rows=(orders.data||[]).filter(o=>matchesText([o.code,o.customerSnapshot.name,o.customerSnapshot.email,
    ...o.items.flatMap(i=>[i.nameSnapshot,i.skuSnapshot])].join(" "),query));
  function update(key,value) {
    const next=new URLSearchParams(params);
    if(value) next.set(key,value);else next.delete(key);
    set(next,{replace:true});
  }
  return <section className="admin-panel order-desk">
    <header className="admin-panel__head"><div><p className="micro">Atención y pago</p><h1>Pedidos</h1>
      <p>Abre una compra para revisar sus piezas, verificar el pago o actualizar la entrega.</p></div>
      <button className="btn-ghost" onClick={orders.reload}>Actualizar</button></header>
    <div className="desk-filters">
      <input type="search" aria-label="Buscar pedidos" placeholder="Pedido, cliente, pieza o SKU" value={query} onChange={e=>search(e.target.value)}/>
      <select aria-label="Filtrar por estado" value={status} onChange={e=>update("status",e.target.value)}>
        <option value="">Todos los estados</option>{states.map(k=><option value={k} key={k}>{label(k)}</option>)}</select>
      <small>{rows.length} {rows.length===1?"pedido":"pedidos"}{orders.data?.length===500?" · últimos 500":""}</small>
    </div>
    <DataState state={{...orders,data:rows}} emptyText="No hay pedidos para esta selección." render={list=><div className="order-stack">
      {list.map(o=><button className="order-row" key={o._id} onClick={()=>update("id",o._id)}>
        <div className="order-art"><Snapshot line={o.items[0]}/>{o.items.length>1 && <span>+{o.items.length-1}</span>}</div>
        <div><b>{o.code}</b><small>{dateText(o.createdAt)}</small></div>
        <div><b>{o.customerSnapshot.name}</b><small>{units(o.items)} uds. · {label(o.delivery.method)}</small></div>
        <div><span className="order-state" data-state={o.status}>{label(o.status)}</span><small>Pago · {label(o.payment.status)}</small></div>
        <strong>{money(o.totalCents,o.currency)}</strong><ChevronRight/>
      </button>)}
    </div>}/>
    {selected && <OrderDialog key={selected} id={selected} close={()=>update("id","")} onNavigate={onNavigate} onChange={orders.reload}/>}
  </section>;
}
