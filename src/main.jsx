// Arranque React: estilos compartidos, tienda y operaciones.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import "./styles/index.css";
import "./styles/shop.css";
import "./styles/operations.css";
import "./styles/layout.css";
import "@fontsource-variable/archivo/index.css";
import "@fontsource/ibm-plex-mono/400.css";
import "./styles/archivo.css";
import "./styles/studio.css";
import "./styles/commerce.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);
