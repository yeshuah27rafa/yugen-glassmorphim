// main.jsx
// Arranque de React: monta la app y activa el enrutado del lado del cliente.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import Anime80sMotion from "./components/Anime80sMotion.jsx";
import "./styles/anime80s.css";
import "./styles/global.css";
import "./styles/neo-tokyo-system.css";
import "./styles/night-transmission.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <Anime80sMotion />
      <App />
    </BrowserRouter>
  </StrictMode>
);
