import { useState } from "react";
import { Link } from "react-router-dom";
import { X } from "lucide-react";
import { useWishlist } from "../components/WishlistContext.jsx";
import { Art, Buy, LoadState, ProductLink, Stock, groups, money, stock, useShop } from "../components/Shop.jsx";

export default function Favoritos() {
  const { items, remove, isSaved, syncError } = useWishlist();
  const { products, lines, addSelection } = useShop();
  const [filter, setFilter] = useState("");
  const saved = items.map(item => {
    const p = products.find(x => x._id === item.id);
    return p ? { ...p, savedAt: item.savedAt } : { ...item, availableUnits: 0, unavailable: true };
  });
  const collections = groups(saved.map(p => p.collection?.name));
  const current = collections.includes(filter) || filter === "stock" ? filter : "";
  const visible = saved.filter(p => current === "stock" ? stock(p) : !current || p.collection?.name === current);
  const inCart = p => lines.some(l => l.productId === p._id);
  const addable = visible.filter(p => stock(p) && !inCart(p));
  const recommended = products.filter(p => !isSaved(p._id) && stock(p)).sort((a,b) => Number(b.recommended) - Number(a.recommended)).slice(0,2);
  return <div className="wrap page wishes">
    <div className="crumb"><Link to="/cuenta/entrar">Mi cuenta</Link> / Lista de deseos // お気に入り</div>
    <h1>LISTA DE DESEOS // WISHLIST</h1><p>Piezas guardadas para tu colección personal · {saved.length} en tu lista</p>
    {syncError && <p role="alert">{syncError}</p>}
    <LoadState>
      {saved.length ? <>
        <div className="toolbar chips">
          <button className="btn" aria-pressed={!current} onClick={() => setFilter("")}>Todo ({saved.length})</button>
          <button className="btn" aria-pressed={current === "stock"} onClick={() => setFilter("stock")}>En stock ({saved.filter(stock).length})</button>
          {collections.map(name => <button key={name} className="btn" aria-pressed={current === name} onClick={() => setFilter(name)}>{name}</button>)}
          {addable.length > 0 && <button className="text-link" onClick={() => addSelection(addable)}>Añadir selección a la bolsa ({addable.length})</button>}
        </div>
        {!visible.length && <p className="empty">No hay piezas disponibles en esta selección.</p>}
        {visible.map(p => <article key={p._id} className={"panel wish-row" + (inCart(p) ? " added" : "")}>
          <ProductLink p={p} className="line-title"><span className="miniature"><Art p={p}/></span>
            <span><b>{p.name}</b><small>{p.collection?.name} · {p.format}</small>
            {p.savedAt && <small>Guardado el {new Date(p.savedAt).toLocaleDateString("es-PA",{day:"numeric",month:"short",year:"numeric"})}</small>}</span>
          </ProductLink>
          <Stock p={p}/><b>{money(p.price)}{p.price != null && " USD"}</b>
          <div className="line-actions">{inCart(p) ? <Link className="btn" to="/carrito">En la bolsa →</Link> : !p.unavailable && <Buy p={p} full label="Añadir a la bolsa"/>}
            <button className="btn" onClick={() => remove(p._id)}><X/> Quitar de wishlist</button></div>
        </article>)}
      </> : <div className="panel empty"><p>Tu lista está vacía. Usa el corazón de una pieza para guardarla aquí.</p><Link className="btn ivory" to="/catalogo">Explorar catálogo</Link></div>}
      {recommended.length > 0 && <section className="recommended"><h2>Recomendado para tu colección // おすすめ</h2><div>
        {recommended.map(p => <ProductLink key={p._id} p={p} className="panel line-title">
          <span className="miniature"><Art p={p}/></span><span><b>{p.name}</b><small>{p.format} · {money(p.price)} USD</small></span><span className="btn">Ver pieza</span>
        </ProductLink>)}
      </div></section>}
    </LoadState>
  </div>;
}
