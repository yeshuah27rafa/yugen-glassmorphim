// Arranque React: aplica el sistema editorial y los estilos de navegación y comercio.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import "./styles/global.css";
import "./styles/edition-con-faja.css";
import "./styles/edition-pages.css";
import "./styles/edition-round-two.css";
import "./styles/yugen-navigation-commerce.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);
