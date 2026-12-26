// components/product/ProductGallery.jsx
// Galería del producto: muestra la imagen seleccionada y miniaturas cuando hay más de una.
import { useEffect, useRef, useState } from "react";
import ProductImage from "../art/ProductImage.jsx";
import { Dialog } from "../ui/primitives.jsx";
import styles from "./ProductGallery.module.css";

export default function ProductGallery({ images, name, product }) {
  const list = images || [];
  const mainIndex = Math.max(0, list.findIndex((image) => image.isMain === true));
  const [selected, setSelected] = useState(mainIndex);
  const touchStartX = useRef(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => { setSelected(mainIndex); }, [product?._id, mainIndex]);

  function showPrevious() {
    setSelected((currentIndex) => (currentIndex - 1 + list.length) % list.length);
  }

  function showNext() {
    setSelected((currentIndex) => (currentIndex + 1) % list.length);
  }

  function handleTouchStart(event) {
    touchStartX.current = event.touches.length === 1 ? event.touches[0].clientX : null;
  }

  function handleTouchEnd(event) {
    if (touchStartX.current === null || event.changedTouches.length !== 1 || list.length < 2) return;
    const distance = event.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(distance) < 42) return;
    if (distance < 0) showNext();
    else showPrevious();
  }

  if (list.length === 0) {
    return <div className="gallery__main"><ProductImage image={null} product={product} /></div>;
  }

  const current = list[selected] || list[0];

  return (
    <figure className="gallery">
      <div className="gallery__main" onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
        <button type="button" className={styles.open} onClick={() => setLightboxOpen(true)} aria-label="Ampliar imagen del producto"><ProductImage image={current} product={product} eager /></button>
        {list.length > 1 ? (
          <div className="gallery__arrows">
            <button type="button" className="gallery__arrow gallery__arrow--previous" onClick={showPrevious} aria-label="Ver imagen anterior">Anterior</button>
            <button type="button" className="gallery__arrow gallery__arrow--next" onClick={showNext} aria-label="Ver imagen siguiente">Siguiente</button>
          </div>
        ) : null}
      </div>
      {list.length > 1 ? (
        <ul className="gallery__thumbs" aria-label="Imágenes del producto">
          {list.map((image, index) => (
            <li key={`${image.url}-${index}`}>
              <button
                type="button"
                aria-label={`Ver imagen ${index + 1}`}
                aria-pressed={index === selected}
                onClick={() => setSelected(index)}
              >
                <ProductImage image={Object.assign({}, image, { alt: "" })} product={product} />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <Dialog open={lightboxOpen} title={name} description={"Imagen " + (selected + 1) + " de " + list.length} onClose={() => setLightboxOpen(false)}>
        <div className={styles.lightbox}>
          <button type="button" className={styles.control} onClick={showPrevious} disabled={list.length < 2}>Anterior</button>
          <div className={styles.image}><ProductImage image={current} product={product} eager /></div>
          <button type="button" className={styles.control} onClick={showNext} disabled={list.length < 2}>Siguiente</button>
        </div>
      </Dialog>
    </figure>
  );
}
