import { Link, useLocation } from "react-router-dom";
import { useShop } from "../components/Shop.jsx";

const principles = [
  ["La filosofía del vacío // 余白の美","Yūgen evoca aquello que queda en la sombra. Una mirada, un silencio o el espacio en blanco pueden devolvernos a una escena.",4],
  ["El oficio de la serigrafía // 職人の技","En la serigrafía, cada color atraviesa una malla. La presión, el registro y el secado entre capas dan carácter a la estampa.",5],
  ["El compromiso numerado // 継承","El número de una estampa la sitúa dentro de su tirada. La ficha de cada edición identifica su formato y su procedencia.",6]
];
const process = [
  ["Papel de archivo","La fibra, la textura y el gramaje cambian el modo en que la tinta se asienta sobre el papel. Observa los tonos claros con luz lateral para ver el relieve."],
  ["Serigrafía","Una plantilla delimita qué zonas de la malla dejan pasar la tinta. Cada capa se alinea sobre la anterior para construir el color final."],
  ["Numeración","En una edición numerada, la primera cifra identifica la copia y la segunda indica el tamaño de la tirada. Guarda la documentación de la obra junto a tu registro de compra."],
  ["Conservación","Sujeta la estampa por los bordes con las manos limpias y secas. Evita el sol directo, la humedad y el contacto con adhesivos. Para guardarla, utiliza una carpeta libre de ácido."]
];
export default function Manifiesto() {
  const { content } = useShop();
  const { hash } = useLocation();
  return <div className="wrap page manifesto">
    <header className="panel statement"><div className="atlas art-3"/><div>
      <h1>EL MANIFIESTO YŪGEN // 幽玄の美学</h1>
      <p>La profundidad de lo invisible, la permanencia de la obra de culto.</p>
      <p>Edición II · Santuario de arte, archivo y coleccionismo</p>
      <p>{content.manifestoBody} La memoria de Lain, la melancolía de Violet y el vértigo de Mima encuentran otra vida en el papel.</p>
    </div><b lang="ja">幽玄｜深奥なる美</b></header>
    <div className="principles">{principles.map(([title,copy,i],n) => <article key={title} className="panel">
      <h2><span className="amber">{["I","II","III"][n]} / </span>{title}</h2>
      <div><p>{copy}</p><div className={"atlas art-" + i}/></div>
    </article>)}</div>
    <div className="panel manifesto-links"><h2>Explora la selección activa — 003</h2>
      <div className="actions"><Link className="btn ivory" to="/catalogo">Ver catálogo de ediciones</Link>
      <Link className="btn" to={hash ? "/manifiesto" : "#proceso"}>{hash ? "Cerrar crónica" : "Leer crónica de preservación"}</Link></div></div>
    {hash && <section id="proceso" className="process"><h2>Crónica de preservación</h2>
      {process.map(([title,copy],i) => <article id={"paso-" + i} key={title} className="panel"><div className={"atlas art-" + (i+4)}/><div><h2>{title}</h2><p>{copy}</p></div></article>)}
    </section>}
  </div>;
}
