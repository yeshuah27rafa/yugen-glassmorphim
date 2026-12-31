// La primera carga demo precede al rediseño. Editor y tienda leen los mismos textos.
const legacy = {
  heroKicker: ["EDICIÓN II · SANTUARIO DE ARTE Y COLECCIONISMO","Selección  /  01"],
  heroTitle: ["YŪGEN SANTUARIO / 幽玄","Objetos de culto."],
  heroDescription: ["Edición de coleccionista — Piezas de culto, arte y santuario.","Anime, manga y cultura material desde Panamá."],
  featuredTitle: ["Piezas para detenerse.","Piezas seleccionadas"],
  featuredEyebrow: ["OBRAS DESTACADAS // FEATURED WORKS",""]
};

export function editorialContent(raw = {}) {
  const values = {...raw};
  for (const [key,[old,current]] of Object.entries(legacy)) {
    if (values[key] == null || (!values.archiveVersion && values[key] === old)) values[key] = current;
  }
  return {
    catalogIntro:"Hay escenas que vuelven en forma de una figura, una página o una carta. Encuentra la tuya por tipo de pieza, obra o colección.", catalogProductId:"",
    heroImageUrl:"", portraitUrl:"", leadProductId:"", manifestoImageUrl:"",
    manifestoTitle:"Lo que queda al apagar la pantalla.",
    manifestoIntro:"De Lain nos quedó el zumbido de los cables. De Mima, el rojo de un vestido. De Violet, las ganas de escribir una carta.",
    manifestoHeading:"El archivo de Yūgen", manifestoBody:"", ...values, archiveVersion:1
  };
}

export function coverUrl(slug, url) {
  if (url && !url.startsWith("/assets/yugen-samples/works/")) return url;
  const art = {lain:"lain","perfect-blue":"mima",evangelion:"eva","violet-evergarden":"cartas","archivo-nocturno":"red","memoria-y-vinculos":"cartas","identidades-en-conflicto":"mima"}[slug];
  return art ? "/assets/archivo/"+art+".webp" : url || "";
}
