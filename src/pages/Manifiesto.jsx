import { Link } from "react-router-dom";
import { useShop } from "../components/Shop.jsx";

const notes = [
  ["Papel de archivo","Mira una estampa de lado, cerca de una ventana. La luz rasante revela la fibra y el relieve que se pierden en una fotografía."],
  ["Serigrafía","Cada pasada de tinta deposita un color. En el borde de la imagen se ve cómo encajan las capas."],
  ["Numeración","En una tirada numerada, la primera cifra identifica la copia y la segunda indica el tamaño de la edición. Guarda la documentación junto a la pieza."],
  ["Conservación","Evita el sol directo, la humedad y los adhesivos sobre el papel. Guarda las láminas en carpetas libres de ácido. Para figuras y pines, utiliza una brocha suave y seca."]
];
export default function Manifiesto() {
  const {content} = useShop();
  return <div className="essay">
    <header><img src="/assets/archivo/lain.webp" alt="Lain entre monitores encendidos"/>
      <div><span className="micro">04 / Manifiesto　 幽玄</span>
        <h1>Lo que queda al apagar la pantalla.</h1>
        <p>De Lain nos quedó el zumbido de los cables. De Mima, el rojo de un vestido. De Violet, las ganas de escribir una carta.</p>
      </div>
    </header>
    <section><h2>{content.manifestoHeading || "El archivo de Yūgen"}</h2>
      <div><p>{content.manifestoBody}</p><p>En Panamá buscamos esos recuerdos en objetos que se puedan tocar. A veces caben en la solapa de una chaqueta. Otras veces ocupan una pared entera.</p>
      <Link className="btn ivory" to="/catalogo">Explorar el catálogo ↗</Link></div>
    </section>
    <section id="proceso"><img src="/assets/archivo/cartas.webp" alt="Sobres y postales de Violet Evergarden"/>
      <div><span className="micro">Cuaderno / 01</span><h2>Cómo leer y cuidar una edición</h2>
        {notes.map(([title,copy],i)=><article key={title} id={"paso-"+i}><h3>0{i+1}　{title}</h3><p>{copy}</p></article>)}
      </div>
    </section>
  </div>;
}
