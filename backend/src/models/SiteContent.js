const mongoose = require("mongoose");

const siteContentSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true, default: "main" },
  heroKicker: { type: String, default: "YŪGEN SANTUARIO / 幽玄", maxlength: 120 },
  heroTitle: { type: String, default: "Un lugar para las piezas que permanecen.", maxlength: 180 },
  heroDescription: { type: String, default: "Arte, objetos y ediciones vinculadas a historias que dejan algo en nosotros.", maxlength: 1000 },
  archiveVersion: Number,
  catalogIntro: { type:String, maxlength:300 },
  catalogProductId: { type:String, maxlength:24 },
  portraitUrl: { type: String, maxlength: 2000 },
  leadProductId: { type: String, maxlength: 24 },
  manifestoTitle: { type: String, maxlength: 180 },
  manifestoIntro: { type: String, maxlength: 1000 },
  manifestoImageUrl: { type: String, maxlength: 2000 },
  heroImageUrl: { type: String, default: "", maxlength: 2000 },
  featuredEyebrow: { type: String, default: "OBRAS DESTACADAS // FEATURED WORKS", maxlength: 160 },
  featuredTitle: { type: String, default: "Piezas para detenerse.", maxlength: 180 },
  manifestoHeading: { type: String, default: "La conexión va antes que la categoría.", maxlength: 180 },
  manifestoBody: { type: String, default: "No seleccionamos nuestro catálogo únicamente por lo que una obra representa, sino también por lo que nos hace sentir y por cómo consigue expresarlo.", maxlength: 2000 }
}, { timestamps: true });

module.exports = mongoose.model("SiteContent", siteContentSchema);
