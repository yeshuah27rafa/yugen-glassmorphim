import Catalog from "../../pages/Catalog.jsx";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Monitor, Smartphone, Tablet, ArrowUpRight } from "lucide-react";
import { useApi } from "../../hooks/useApi.js";
import { apiPut } from "../../api/client.js";
import { editorialContent } from "../../utils/editorial.js";
import { ShopProvider } from "../Shop.jsx";
import Home from "../../pages/Home.jsx";
import Manifiesto from "../../pages/Manifiesto.jsx";
import { ImageChoices } from "./VisualPreview.jsx";

const groups = [
  ["Portada", [
    ["heroTitle","Título principal",".opening h1",180,true],
    ["heroKicker","Etiqueta de edición",".issue",120],
    ["heroDescription","Descripción",".opening-note p",1000],
    ["heroImageUrl","Imagen de Lain",".terminal","image"],
    ["portraitUrl","Imagen de Perfect Blue",".portrait","image"],
    ["leadProductId","Primera pieza del carrusel",".lead-object","piece"]
  ]],
  ["Selección", [
    ["featuredTitle","Título de la selección","#seleccion h2",180,true],
    ["featuredEyebrow","Nota debajo del título","#seleccion > p",160]
  ]],
  ["Manifiesto", [
    ["manifestoTitle","Título de apertura",".essay h1",180,true],
    ["manifestoIntro","Introducción",".essay header p",1000],
    ["manifestoImageUrl","Imagen de apertura",".essay header img","image"],
    ["manifestoHeading","Título del segundo bloque",".essay section h2",180,true],
    ["manifestoBody","Texto del segundo bloque",".essay section p",2000]
  ]],
  ["Catálogo", [
    ["catalogIntro","Introducción del catálogo",".catalog-intro p",300],
    ["catalogProductId","Pieza de apertura",".catalog-story","piece"]
  ]]
];
const devices = [["Escritorio",1280,800,Monitor],["Tableta",820,1080,Tablet],["Móvil",390,810,Smartphone]];
const all = groups.flatMap(g=>g[1]);
const pick = raw => {
  const data = editorialContent(raw);
  return Object.fromEntries(all.map(([key])=>[key,data[key] ?? ""]));
};

// El portal conserva el contexto React pero evalúa las reglas adaptables al tamaño de cada dispositivo.
function Scene({draft,field,focusField,group}) {
  const [device,setDevice] = useState(0);
  const [doc,setDoc] = useState(null);
  const [available,resize] = useState(0);
  const [failed,setFailed] = useState("");
  const holder = useRef(null);
  const [,width,height] = devices[device];
  const scale = Math.min(available/width,Math.min(530,window.innerHeight*(window.innerWidth <= 760 ? .24 : .56))/height);
  useEffect(()=>{
    const observer = new ResizeObserver(([entry])=>resize(entry.contentRect.width));
    observer.observe(holder.current);
    return ()=>observer.disconnect();
  },[]);
  useEffect(()=>{
    if(!doc) return;
    function checkImage(e){
      const key=e.target.closest?.("[data-editable]")?.dataset.editable;
      if(key===field[0]) setFailed(e.type==="error"?key:"");
    }
    doc.addEventListener("error",checkImage,true);
    doc.addEventListener("load",checkImage,true);
    return ()=>{doc.removeEventListener("error",checkImage,true);doc.removeEventListener("load",checkImage,true);};
  },[doc,field]);
  function mount(e) {
    const page = e.currentTarget.contentDocument;
    page.documentElement.lang="es";
    for(const style of document.querySelectorAll('link[rel="stylesheet"],style')) page.head.append(style.cloneNode(true));
    const style = page.createElement("style");
    style.textContent = "html {scrollbar-width:none;scroll-padding:0} *{animation:none!important;transition:none!important} [data-outline]{outline:4px solid #ff806a!important;outline-offset:-3px;background-color:#ff806a21} .lead-object[data-outline]::after,.still[data-outline]::before{content:'';position:absolute;inset:0;border:5px solid #ff806a;pointer-events:none;z-index:5} [data-editable]{cursor:crosshair!important;min-height:18px} [data-editable]:hover{box-shadow:inset 0 0 0 3px #ff806a}";
    page.head.append(style);
    setDoc(page);
  }
  useEffect(()=>{
    if (!doc) return;
    function mark(){
      doc.querySelectorAll("[data-outline]").forEach(el=>el.removeAttribute("data-outline"));
      for(const [key,,selector] of all){
        const el=doc.querySelector(selector);
        if(el) el.dataset.editable=key;
      }
      const target=doc.querySelector(field[2]) || doc.querySelector("#seleccion");
      if(!target) return;
      target.setAttribute("data-outline","");
      const img=target.matches("img") ? target : target.querySelector("img");
      if(field[3]==="image" && img?.complete) setFailed(img.naturalWidth ? "" : field[0]);
      const box=target.getBoundingClientRect();
      const top=target.closest(".opening") && !device ? 0 : box.top + doc.defaultView.scrollY - (height-box.height)/2;
      doc.defaultView.scrollTo(0,Math.max(0,top));
    }
    mark();
    const timer=setTimeout(mark,220);
    return ()=>clearTimeout(timer);
  },[doc,field,device,height,draft]);
  function select(e) {
    e.preventDefault();
    e.stopPropagation();
    const key=e.target.closest("[data-editable]")?.dataset.editable;
    if(key) focusField(key);
  }
  return <aside className="scene-preview">
    <header><b>Vista previa</b><div className="studio-tabs">{devices.map(([name,,,Icon],i)=>
      <button key={name} type="button" aria-label={name} title={name} aria-pressed={device===i} onClick={()=>setDevice(i)}><Icon/></button>)}</div></header>
    <div className="screen" ref={holder}>
      <div style={{width:width*scale,height:height*scale}}>
        <iframe srcDoc="<!doctype html><html lang=es><head></head><body></body></html>" title="Vista previa de la tienda" onLoad={mount} style={{width,height,transform:"scale("+scale+")"}}/>
      </div>
    </div>
    {doc && createPortal(<div onClickCapture={select} onAuxClickCapture={select}>
      <ShopProvider previewContent={draft}>{group===3 ? <Catalog preview/> : group===2 ? <Manifiesto/> : <Home/>}</ShopProvider>
    </div>,doc.body)}
    <p><i/> {field[1]} <span>· {devices[device][0]}</span></p>
    {failed===field[0] && <small role="alert">La imagen no cargó. Revisa la dirección antes de publicar.</small>}
    <small>Pulsa una imagen o un texto resaltable para editarlo. La vista no permite compras.</small>
  </aside>;
}

function Editor({data}) {
  const products=useApi("/products");
  const [initial,setInitial]=useState(()=>pick(data));
  const [draft,setDraft]=useState(initial);
  const [field,setField]=useState(all[0]);
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const form=useRef(null);
  const group=groups.findIndex(([,fields])=>fields.includes(field));
  const changed=all.filter(([key])=>initial[key]!==draft[key]);
  const featured=(products.data || []).filter(p=>p.featured);
  const items=group===3 ? (products.data || []).filter(p=>p.mainImage?.url) : featured.length ? featured : products.data || [];
  const active=items.find(p=>p._id===draft[group===3?"catalogProductId":"leadProductId"]);
  useEffect(()=>{
    if(!changed.length) return;
    function warn(e){e.preventDefault();e.returnValue="";}
    window.addEventListener("beforeunload",warn);
    return ()=>window.removeEventListener("beforeunload",warn);
  },[changed.length]);
  function update(f,value) {
    setField(f);setDraft(old=>({...old,[f[0]]:value}));setMessage("");setError("");
  }
  function focusField(key){
    setField(all.find(f=>f[0]===key));
    requestAnimationFrame(()=>form.current?.elements.namedItem(key)?.focus());
  }
  async function save(e) {
    e.preventDefault();
    const invalid=all.find(([key,,,type,required])=>(required && !draft[key].trim()) ||
      (type==="image" && draft[key] && !/^(\/assets\/|https:\/\/)/i.test(draft[key].trim())));
    if(invalid){focusField(invalid[0]);setError("Revisa el campo «"+invalid[1]+"».");return;}
    setBusy(true);setError("");
    try{
      const result=await apiPut("/admin/content",{...draft,archiveVersion:1});
      const saved=pick(result);
      setInitial(saved);setDraft(saved);setMessage("Cambios publicados en la tienda.");
      window.dispatchEvent(new Event("yugen:catalog-updated"));
    }catch(err){setError(err.message);}finally{setBusy(false);}
  }
  return <form className="studio" ref={form} onSubmit={save} data-unsaved={changed.length>0}>
    <div className="studio-bar">
      <div className="studio-tabs">{groups.map(([title,fields],i)=><button key={title} type="button" aria-pressed={group===i}
        onClick={()=>setField(fields[0])}>{title}{fields.some(f=>changed.includes(f))?" •":""}</button>)}</div>
      <a href={group===3?"/catalogo":group===2?"/manifiesto":group===1?"/#seleccion":"/"} target="_blank" rel="noreferrer">Ver publicación <ArrowUpRight/></a>
    </div>
    <div className="studio-body">
      <fieldset disabled={busy} className="studio-fields">
        {groups[group][1].map(f=>{
          const [key,title,,type,required]=f;
          const props={name:key,id:key,value:draft[key],onFocus:()=>setField(f),onChange:e=>update(f,e.target.value),required};
          return <div key={key} className="studio-field" data-selected={field===f}>
            <div><label htmlFor={key}>{title}</label>{initial[key]!==draft[key] && <button type="button" onClick={()=>update(f,initial[key])}>Restaurar</button>}</div>
            {type==="image" ? <><input {...props} maxLength={2000} placeholder="Automática · /assets/… o https://…"/>
              <ImageChoices value={draft[key]} onChange={url=>update(f,url)}/>
              <small>{key==="heroImageUrl"?"Sin imagen propia, la tableta usa el retrato de Lain. El enlace lleva a su obra.":key==="portraitUrl"?"El enlace lleva a la obra Perfect Blue.":"Portada de la página Manifiesto."}</small></> :
            type==="piece" ? <><select {...props}><option value="">Automática según selección</option>
              {draft[key] && !active && <option value={draft[key]}>Pieza no disponible · Se usará la selección</option>}
              {items.map(p=><option key={p._id} value={p._id}>{p.name}</option>)}</select>
              <small>{group===3?"La imagen enlaza a la ficha. Elige una pieza publicada con foto.":"La foto y el precio se editan en Piezas. Solo se muestran piezas publicadas de la selección."}</small></> :
            type>200 ? <textarea {...props} rows="3" maxLength={type}/> : <input {...props} maxLength={type}/>}
          </div>;
        })}
        {group===1 && <p>La selección reúne piezas publicadas marcadas como destacadas. Edita su imagen y disponibilidad desde Piezas.</p>}
      </fieldset>
      <Scene draft={draft} field={field} focusField={focusField} group={group}/>
    </div>
    <footer><span role="status">{message || (changed.length ? changed.length+" sin guardar" : "Al día")}</span>
      {error && <span role="alert">{error}</span>}
      <button type="button" className="btn-ghost" disabled={!changed.length || busy} onClick={()=>{if(confirm("¿Descartar los cambios de todas las secciones?")){setDraft(initial);setError("");}}}>Descartar</button>
      <button className="button" disabled={!changed.length || busy}>{busy?"Guardando…":"Guardar contenido"}</button>
    </footer>
  </form>;
}

export default function ContentStudio(){
  const state=useApi("/admin/content");
  return <section className="admin-panel">
    <header className="admin-panel__head"><div><p className="micro">Sitio público / Edición</p><h1>Contenido y apariencia</h1>
      <p>El borde coral indica qué parte de la tienda estás editando. Solo se publica al guardar.</p></div></header>
    {state.status==="ready" ? <Editor data={state.data}/> : state.status==="error" ? <p role="alert">{state.error} <button onClick={state.reload}>Reintentar</button></p> : <p>Cargando contenido…</p>}
  </section>;
}
