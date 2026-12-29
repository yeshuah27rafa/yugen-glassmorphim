import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useApi } from "../hooks/useApi.js";
import ProductImage from "../components/art/ProductImage.jsx";
import WishlistToggle from "../components/WishlistToggle.jsx";
import AddToCartButton from "../components/cart/AddToCartButton.jsx";
import { formatPrice, availabilityLabel } from "../utils/format.js";

function ProductSheet({ product, index = 0, compact = false }) {
  return (
    <article className={compact ? "s003-sheet s003-sheet--compact" : "s003-sheet"}>
      <Link className="s003-sheet__mat" to={product.slug ? `/producto/${product.slug}` : "/catalogo"} aria-label={`Ver ${product.name}`}>
        <ProductImage image={product.mainImage} product={product} eager={index === 0} />
        <span className="s003-sheet__edition">{product.work?.title || "YUGEN / ARCHIVO"}</span>
      </Link>
      <div className="s003-sheet__body">
        <div className="s003-sheet__copy">
          <span className="s003-sheet__series">{product.work?.title || "Selección Yugen"}</span>
          <Link to={product.slug ? `/producto/${product.slug}` : "/catalogo"}><strong>{product.name}</strong></Link>
          <small>{availabilityLabel(product.availability)}</small>
        </div>
        <strong className="s003-sheet__price">{formatPrice(product.price)}</strong>
        <div className="s003-sheet__actions">
          <AddToCartButton productId={product._id} availability={product.availability} openDrawerOnAdd={false} />
          <WishlistToggle product={product} variant="inline" />
        </div>
      </div>
    </article>
  );
}

function CollectionTile({ work, index }) {
  const mosaics = [3, 1, 2];
  const count = mosaics[index % mosaics.length];
  return (
    <Link className={`s003-collection s003-collection--${count}`} to={work.slug ? `/colecciones/${work.slug}` : "/colecciones"}>
      {work.cover ? <img className="s003-collection__cover" src={work.cover} alt="" loading="lazy"/> : <div className="s003-collection__mosaic" aria-hidden="true">
        {Array.from({ length: count }, (_, i) => <span key={i}>{String(i + 1).padStart(2, "0")}</span>)}
      </div>}
      <div className="s003-collection__meta"><strong>{work.title}</strong><span>{work.year || "OBRA EN ARCHIVO"}</span></div>
    </Link>
  );
}

export default function Home() {
  const contentState = useApi("/content/home");
  const worksState = useApi("/works");
  const newestState = useApi("/products/new");
  const featuredState = useApi("/products/featured");
  const works = useMemo(() => (worksState.data || []).filter((work) => work.showOnHome !== false).slice(0, 6), [worksState.data]);
  const newest = newestState.data || [];
  const featured = featuredState.data || [];
  const heroWork = works[0];
  const content = contentState.data || {};
  const heroProducts = featured.length ? featured.slice(0, 3) : newest.slice(0, 3);
  const featuredProducts = featured.length ? featured.slice(0, 4) : newest.slice(0, 4);

  return (
    <div className="s003-home">
      <div className="s003-edition-strip">EDICIÓN II · SANTUARIO DE ARTE Y COLECCIONISMO · YUGEN / PANAMÁ</div>
      <div className="s003-home__container">
        <section className="s003-home__split" aria-label="Presentación y piezas seleccionadas">
          <div className="s003-hero" style={content.heroImageUrl ? { backgroundImage: `url(${JSON.stringify(content.heroImageUrl)})` } : undefined}>
            {!content.heroImageUrl ? <svg className="s003-hero__art" viewBox="0 0 960 540" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
              <defs><linearGradient id="s003-sky" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#1b1826"/><stop offset="52%" stopColor="#6a383a"/><stop offset="100%" stopColor="#c78d46" stopOpacity=".72"/></linearGradient></defs>
              <rect width="960" height="540" fill="url(#s003-sky)"/>
              <circle cx="710" cy="175" r="110" fill="#e6dfd3" fillOpacity=".14"/>
              <path d="M0 390 Q240 310 480 365 T960 330 L960 540 L0 540Z" fill="#121017"/>
              <path d="M120 540 L155 240 L215 240 L250 540Z" fill="#18151f" opacity=".88"/>
              <path d="M0 190 Q480 265 960 150" fill="none" stroke="#0b0c0f" strokeWidth="2" opacity=".55"/>
            </svg> : null}
            <div className="s003-hero__content">
              <div className="s003-hero__pills"><span>SERIES DE CULTO</span><span>EDICIONES SELECCIONADAS</span></div>
              <p className="s003-kicker">{content.heroKicker || "YŪGEN SANTUARIO / 幽玄"}</p>
              <h1>{content.heroTitle || "Un lugar para las piezas que permanecen."}</h1>
              <p className="s003-hero__description">{content.heroDescription || "Arte, objetos y ediciones vinculadas a historias que dejan algo en nosotros."}</p>
              {heroWork ? <p className="s003-hero__work">EN EL ARCHIVO · {heroWork.title}</p> : null}
              <div className="s003-hero__actions"><Link className="s003-button s003-button--light" to="/catalogo">Explorar catálogo</Link><Link className="s003-button s003-button--ghost" to="/manifiesto">Ver manifiesto</Link></div>
            </div>
            <span className="s003-hero__index">YG / 003</span>
          </div>
          <div className="s003-home__trio">
            {heroProducts.length ? heroProducts.map((product, index) => <ProductSheet key={product._id} product={product} index={index} compact/>) : <div className="s003-empty">Las próximas piezas seleccionadas aparecerán aquí.</div>}
          </div>
        </section>

        <section className="s003-featured" aria-labelledby="s003-featured-title">
          <header className="s003-section-head"><div><span>{content.featuredEyebrow || "OBRAS DESTACADAS // FEATURED WORKS"}</span><h2 id="s003-featured-title">{content.featuredTitle || "Piezas para detenerse."}</h2></div><Link to="/catalogo">Ver catálogo completo</Link></header>
          {featuredProducts.length ? <div className="s003-featured__grid">{featuredProducts.map((product, index) => <article className="s003-work-card" key={product._id}>
            <Link className="s003-work-card__image" to={product.slug ? `/producto/${product.slug}` : "/catalogo"}><ProductImage image={product.mainImage} product={product} eager={index === 0}/></Link>
            <div className="s003-work-card__body"><span>{product.work?.title || "ARCHIVO YUGEN"}</span><Link to={product.slug ? `/producto/${product.slug}` : "/catalogo"}><strong>{product.name}</strong></Link><small>{product.category || "Edición seleccionada"} · {availabilityLabel(product.availability)}</small><div><b>{formatPrice(product.price)}</b><WishlistToggle product={product} variant="floating"/></div></div>
          </article>)}</div> : <p className="s003-empty">La selección destacada se actualizará cuando haya piezas publicadas.</p>}
        </section>

        <section className="s003-author" aria-labelledby="s003-author-title">
          <header className="s003-section-head"><div><span>COLECCIONES DE AUTOR</span><h2 id="s003-author-title">Un archivo en expansión.</h2></div><Link to="/colecciones">Explorar obras</Link></header>
          {works.length ? <div className="s003-author__grid">{works.slice(0, 3).map((work, index) => <CollectionTile key={work._id} work={work} index={index}/>)}</div> : <p className="s003-empty">Las colecciones aparecerán aquí cuando se publiquen nuevas obras.</p>}
        </section>

        <section className="s003-manifesto"><div><span>LA MIRADA / YUGEN</span><h2>{content.manifestoHeading || "La conexión va antes que la categoría."}</h2></div><p>{content.manifestoBody || "No seleccionamos nuestro catálogo únicamente por lo que una obra representa, sino también por lo que nos hace sentir y por cómo consigue expresarlo."}</p><Link to="/manifiesto">Conoce nuestra mirada</Link></section>
      </div>
    </div>
  );
}
