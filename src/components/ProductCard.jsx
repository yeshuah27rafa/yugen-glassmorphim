// Tarjeta editorial con acceso permanente a Favoritos y compra.
import { Link, useLocation } from "react-router-dom";
import { availabilityLabel, categoryLabel, formatPrice } from "../utils/format.js";
import ProductImage from "./art/ProductImage.jsx";
import WishlistToggle from "./WishlistToggle.jsx";
import AddToCartButton from "./cart/AddToCartButton.jsx";
import { useCatalogCategories } from "./CatalogContext.jsx";

export default function ProductCard({ product, showReason }) {
  const reason = showReason && product.contexto ? product.contexto : "";
  const location = useLocation();
  const categories = useCatalogCategories();
  const categoryName = categories.find((category) => category.slug === product.category)?.name || categoryLabel(product.category);
  const returnTo = `${location.pathname}${location.search}${location.hash}`;
  return <article className="product-card">
    <div className="product-card__media">
      <Link className="product-card__image-link" to={product.slug ? `/producto/${product.slug}` : "/favoritos"} state={{ returnTo }} aria-label={`Ver ${product.name}`}><ProductImage image={product.mainImage} product={product}/></Link>
      <span className="product-card__tag">{categoryName}</span>
      {product.availability === "agotado" ? <span className="product-card__sold">Agotado</span> : null}
      <WishlistToggle product={product} variant="floating" className="product-card__wishlist"/>
    </div>
    <div className="product-card__body">
      <Link className="product-card__copy-link" to={product.slug ? `/producto/${product.slug}` : "/favoritos"} state={{ returnTo }}>
        {product.work ? <p className="product-card__work">{product.work.title}</p> : null}
        <h3>{product.name}</h3>
        {reason !== "" ? <p className="product-card__reason">{reason}</p> : null}
        <p className="product-card__meta"><span className="product-card__price">{formatPrice(product.price)}</span><span className={`avail avail--${product.availability}`}>{availabilityLabel(product.availability)}</span></p>
      </Link>
      <AddToCartButton productId={product._id || product.id} availability={product.availability}/>
    </div>
  </article>;
}
