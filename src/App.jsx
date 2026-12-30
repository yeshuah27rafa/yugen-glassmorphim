// App.jsx
// Mapa de rutas. Administración, cuentas, carrito y solicitudes se cargan bajo demanda.
import { preview } from "./api/client.js";
import { lazy, Suspense } from "react";
import { Route, Routes, Link, Navigate } from "react-router-dom";
import StoreLayout from "./components/layout/StoreLayout.jsx";
import AdminLayout from "./components/layout/AdminLayout.jsx";
import Home from "./pages/Home.jsx";
import Catalog from "./pages/Catalog.jsx";
import ProductDetail from "./pages/ProductDetail.jsx";
import Manifiesto from "./pages/Manifiesto.jsx";
import Contacto from "./pages/Contacto.jsx";
import Colecciones from "./pages/Colecciones.jsx";

const Admin = lazy(() => import("./pages/Admin.jsx"));
const Cuenta = lazy(() => import("./pages/cuenta/Cuenta.jsx"));
const CuentaRegistro = lazy(() => import("./pages/cuenta/CuentaRegistro.jsx"));
const CuentaEntrar = lazy(() => import("./pages/cuenta/CuentaEntrar.jsx"));
const CuentaVerificar = lazy(() => import("./pages/cuenta/CuentaVerificar.jsx"));
const CuentaRecuperar = lazy(() => import("./pages/cuenta/CuentaRecuperar.jsx"));
const CuentaRestablecer = lazy(() => import("./pages/cuenta/CuentaRestablecer.jsx"));
const CuentaSolicitudes = lazy(() => import("./pages/cuenta/CuentaSolicitudes.jsx"));
const CuentaSolicitud = lazy(() => import("./pages/cuenta/CuentaSolicitud.jsx"));
const CuentaPedidos = lazy(() => import("./pages/cuenta/CuentaPedidos.jsx"));
const CuentaConfirmarCorreo = lazy(() => import("./pages/cuenta/CuentaConfirmarCorreo.jsx"));
const Carrito = lazy(() => import("./pages/tienda/Carrito.jsx"));
const Solicitud = lazy(() => import("./pages/tienda/Solicitud.jsx"));
const Favoritos = lazy(() => import("./pages/Favoritos.jsx"));

const LOADING = <section className="admin-page"><p className="status">Cargando…</p></section>;

// Envuelve una página diferida con su estado de carga.
function lazyPage(element) {
  return <Suspense fallback={LOADING}>{element}</Suspense>;
}

export default function App() {
  return (
    <Routes>
      <Route element={<StoreLayout />}>
        <Route index element={<Home />} />
        <Route path="manifiesto" element={<Manifiesto />} />
        <Route path="obras" element={<Colecciones seriesMode />} />
        <Route path="obras/:slug" element={<Colecciones seriesMode />} />
        <Route path="colecciones" element={<Colecciones />} />
        <Route path="colecciones/:slug" element={<Colecciones />} />
        <Route path="contacto" element={<Contacto />} />
        <Route path="catalogo" element={<Catalog />} />
        <Route path="producto/:slug" element={<ProductDetail />} />
        <Route path="carrito" element={lazyPage(<Carrito />)} />
        <Route path="favoritos" element={lazyPage(<Favoritos />)} />
        <Route path="solicitud" element={lazyPage(<Solicitud />)} />
        {preview ? <Route path="cuenta/*" element={lazyPage(<CuentaEntrar />)} /> : <>
        <Route path="cuenta" element={lazyPage(<Cuenta />)} />
        <Route path="cuenta/registro" element={lazyPage(<CuentaRegistro />)} />
        <Route path="cuenta/entrar" element={lazyPage(<CuentaEntrar />)} />
        <Route path="cuenta/verificar" element={lazyPage(<CuentaVerificar />)} />
        <Route path="cuenta/recuperar" element={lazyPage(<CuentaRecuperar />)} />
        <Route path="cuenta/restablecer" element={lazyPage(<CuentaRestablecer />)} />
        <Route path="cuenta/solicitudes" element={lazyPage(<CuentaSolicitudes />)} />
        <Route path="cuenta/solicitudes/:code" element={lazyPage(<CuentaSolicitud />)} />
        <Route path="cuenta/pedidos" element={lazyPage(<CuentaPedidos />)} />
        <Route path="cuenta/pedidos/:id" element={lazyPage(<CuentaPedidos />)} />
        <Route path="cuenta/correo/confirmar" element={lazyPage(<CuentaConfirmarCorreo />)} />
        </>}
        <Route path="*" element={<div className="wrap empty"><h1>Página no encontrada</h1><Link className="btn" to="/catalogo">Explorar catálogo</Link></div>} />
      </Route>
      <Route element={<AdminLayout />}>
        <Route path="admin" element={preview ? <Navigate replace to="/cuenta/entrar"/> : lazyPage(<Admin />)} />
      </Route>
    </Routes>
  );
}
