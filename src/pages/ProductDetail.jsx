// pages/ProductDetail.jsx
// Detalle de producto: lee el slug de la URL y pide el producto y sus relacionados a la API.
import { Link, useParams } from "react-router-dom";
import { useApi } from "../hooks/useApi.js";
import { availabilityLabel, categoryLabel, formatPrice } from "../utils/format.js";
import ProductGallery from "../components/product/ProductGallery.jsx";
import ProductInquiry from "../components/product/ProductInquiry.jsx";
import AddToCartButton from "../components/cart/AddToCartButton.jsx";
import WishlistToggle from "../components/WishlistToggle.jsx";
import ProductCard from "../components/ProductCard.jsx";
import DataState from "../components/DataState.jsx";
import BackLink from "../components/layout/BackLink.jsx";
import { useIsAdmin } from "../components/AdminContext.jsx";
import { useCatalogCategories } from "../components/CatalogContext.jsx";

export default function ProductDetail() {
  const { slug } = useParams();
  const isAdmin = useIsAdmin();
  const categories = useCatalogCategories();
  const product = useApi(`/products/${encodeURIComponent(slug)}`);
  const related = useApi(`/products/${encodeURIComponent(slug)}/related`);

  if (product.status === "loading") {
    return <section className="detail-status"><p className="status">Cargando productoâ€¦</p></section>;
  }

  if (product.status === "error") {
    return product.httpStatus === 404 ? <NotFound /> : <LoadError message={product.error} />;
  }

  const item = product.data;
  const categor¶»§q«^