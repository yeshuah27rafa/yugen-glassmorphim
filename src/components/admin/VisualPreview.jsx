import { useState } from "react";
import { coverUrl } from "../../utils/editorial.js";
import { money } from "../Shop.jsx";
import PieceArt from "../art/PieceArt.jsx";

const library = {red:"Monitor de Lain",lain:"Retrato de Lain",mima:"Perfect Blue",eva:"Pin EVA-01",figura:"Mima en escena",libro:"Cuaderno",cartas:"Postales",lamina:"Línea abierta"};

function Picture({src,alt=""}){
  const [broken,fail]=useState("");
  if(!src) return <small>Sin imagen</small>;
  if(broken===src || !/^(\/assets\/|https:\/\/)/i.test(src)) return <small role="alert">No se pudo mostrar esta imagen. Revisa la ruta.</small>;
  return <img src={src} alt={alt} onError={()=>fail(src)}/>;
}

export function ImageChoices({value,onChange}) {
  return <div className="image-choices">
    {Object.entries(library).map(([file,title])=>{
      const url="/assets/archivo/"+file+".webp";
      return <button type="button" key={file} title={title} aria-label={"Usar "+title} aria-pressed={value===url} onClick={()=>onChange(url)}><img src={url} alt=""/></button>;
    })}
    {value && <button type="button" onClick={()=>onChange("")}>Quitar</button>}
  </div>;
}

export function PiecePreview({draft,works,reserved=0,index,choose,mainImage,dirty,field}) {
  const selected=draft.images[index] || mainImage;
  const primary=selected===mainImage;
  const available=Math.max(0,Number(draft.stock)-reserved);
  return <aside className="piece-live">
    <header><span>Vista previa</span><small>{dirty?"Sin guardar":"Actual"}</small></header>
    <div className="preview-photo">
      {selected?.url ? <Picture src={selected.url} alt={selected.alt || draft.name}/> :
        draft.images.some(i=>i.url) ? <small>Añade la ruta de esta imagen</small> : <PieceArt category={draft.category} seed={draft.name} label={draft.name}/>}
    </div>
    <div className="photo-tabs">{draft.images.map((img,i)=><button key={i} type="button" aria-pressed={selected===img} onClick={()=>choose(i)}>Foto {i+1}{img===mainImage?" · Principal":""}</button>)}</div>
    <div className="piece-caption">
      <small>{works.find(w=>w._id===draft.work)?.title || "Sin obra"}　/　{draft.category}</small>
      <h3 data-lit={field==="name"}>{draft.name || "Nombre de la pieza"}</h3>
      <p data-lit={field==="format"}>{draft.format}</p>
      <div><strong data-lit={field==="price"}>{draft.price==="" ? "Consultar" : money(draft.price)}</strong>
        <span data-lit={field==="stock"}>{draft.availability==="pedido_exterior"?"Bajo pedido":available ? available+" disponibles":"Agotado"}</span></div>
      {field==="curatorNote" ? <div className="note-check"><b>Por qué está aquí</b><p>{draft.curatorNote.trim() || "Sección oculta en la tienda"}</p></div> :
      field==="description" || field==="contexto" ? <p data-lit="true">{draft[field] || "Texto de la ficha"}</p> :
        <p>{!mainImage ? "Sin foto principal. Se usará una ilustración." : primary ? "Imagen principal en catálogo, ficha y bolsa." : "Imagen secundaria en la galería de la ficha."}</p>}
      <small>{draft.status==="published"?"Publicada":"Fuera de la tienda"}{draft.featured?" · Destacada":""}{draft.recommended?" · Recomendada":""}</small>
    </div>
  </aside>;
}

export function GroupPreview({draft,works}) {
  const collection=!!works;
  const name=collection?draft.name:draft.title;
  const image=coverUrl(draft.slug,collection?draft.coverUrl:draft.cover);
  const copy=collection ? draft.summary || draft.description : draft.synopsis;
  return <aside className="group-live">
    <div className="group-picture">{image ? <Picture src={image} alt={name}/> : <small>Sin imagen propia · Portada automática</small>}</div>
    <div><small>Vista previa · {collection?"Colecciones":"Obras"} / {draft.slug}</small>
      <h3>{name || (collection?"Nueva colección":"Nueva obra")}</h3>
      <p>{copy || "Aquí aparecerá la descripción."}</p>
      {collection && draft.summary && draft.description && draft.summary!==draft.description && <p>{draft.description}</p>}
      {collection && <b>{works.filter(w=>draft.works.includes(w._id)).map(w=>w.title).join(" · ") || "Sin obras seleccionadas"}</b>}
      <small>{collection && draft.status!=="published" ? "Fuera de la tienda" : draft.showOnHome ? "En portada e índice" : "Solo en el índice"}</small>
    </div>
  </aside>;
}
