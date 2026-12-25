// Home: nueva arquitectura editorial y comercial. Conserva los datos y las rutas del backend.
import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useApi } from "../hooks/useApi.js";
import { useReveal } from "../hooks/useReveal.js";
import Hero from "../components/home/Hero.jsx";
import EditorialSection from "../components/home/EditorialSection.jsx";
import FeaturedSection from "../components/home/FeaturedSection.jsx";
import CategoriesSection from "../components/home/CategoriesSection.jsx";
import WorksSection from "../components/home/WorksSection.jsx";
import NewSection from "../components/home/NewSection.jsx";
import ContactSection from "../components/home/ContactSection.jsx";

export default function Home() {
  const featured = useApi("/products/featured");
  const recommended = useApi("/products/recommended");
  const categories = useApi("/catalog/categories");
  const newest = useApi("/products/new");
  const works = useApi("/works");
  const location = useLocation();
  useReveal();

  useEffect(() => {
    if (!location.hash) return;
    const target = document.getElementById(location.hash.slice(1));
    if (target) {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    }
  }, [location.hash]);

  const heroProduct = featured.data?.[0] || recommended.data?.[0] || null;
  return (
    <div className="neo-home neo-home--reframed">
      <Hero products={heroProduct ? [heroProduct] : null} />
      <CategoriesSection state={categories} />
      <NewSection state={newest} />
      <EditorialSection />
      <FeaturedSection state={recommended} />
      <WorksSection state={works} />
      <ContactSection />
    </div>
  );
}
