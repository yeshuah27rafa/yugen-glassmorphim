// Presentación compacta y compartida de precio y disponibilidad.
import { availabilityLabel, formatPrice } from "../../utils/format.js";
export default function PriceBlock({ price, availability, className = "" }) {
  return <div className={`price-block${className ? ` ${className}` : ""}`}><strong>{formatPrice(price)}</strong><span className={`avail avail--${availability || "en_stock"}`}>{availabilityLabel(availability)}</span></div>;
}
