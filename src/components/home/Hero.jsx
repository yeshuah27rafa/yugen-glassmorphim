// components/home/Hero.jsx
// Portada: collage de papeles recortados con las piezas destacadas como protagonistas. Reacciona al cursor y al scroll.
import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import ProductImage from "../art/ProductImage.jsx";

// Piezas de muestra para cuando todavÃ­a no hay destacados cargados.
const FALLBACK = [
  { name: "Pin esmaltado", category: "pin", work: { title: "Lain" } },
  { name: "Manga ediciÃ³n especial", category: "manga", work: { title: "Evangelion" } },
  { name: "Figura de colecciÃ³n", category: "figura", work: { title: "Violet Evergarden" } }
];

const PLATES = [
  { cls: "plate--a", clip: "polygon(2% 4%,38% 0,64% 3%,98% 1%,100% 40%,97% 72%,100% 99%,60% 100%,30% 97%,0 100%,3% 60%)" },
  { cls: "plate--b", clip: "polygon(0 6%,30% 2%,70% 6%,100% 0,97% 50%,100% 100%,60% 96%,25% 100%,3% 94%,5% 50%)" },
  { cls: "plate--c", clip: "polygon(4% 0,100% 3%,96% 35%,100% 66%,95% 100%,50% 97%,0 100%,4% 55%,0 30%)" }
];

export default function Hero({ products }) {
  const ref = useRef(null);
  const frame = useRef(0);
  const list = (products && products.length > 0 ? products : FALLBACK).slice(0, 3);

  useEffect(() => {
    const node = ref.current;
    if (node === null || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const state = { mx: 0, my: 0 };
    function apply() {
      frame.current = 0;
      node.style.setProperty("--mx", state.mx.toFixed(3));
      node.style¶»§q«^