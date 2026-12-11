// App.jsx
// Mapa de rutas. AdministraciÃ³n, cuentas, carrito y solicitudes se cargan bajo demanda.
import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import Home from "./pages/Home.jsx";
import Catalog from "./pages/Catalog.jsx";
import ProductDetail from "./pages/ProductDetail.jsx";
import ComingSoon from "./pages/ComingSoon.jsx";
import Manifiesto from "./pages/Manifiesto.jsx";
import Coleccion from "./pages/Coleccion.jsx";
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
const CuentaConfirmarCorreo = lazy(() => import("./pages/cuenta/CuentaConfirmarCorreo.jsx"));
const Carrito = lazy(() => import("./pages/tienda/Carrito.jsx"));
const Solicitud = lazy(() => import("./pages/tienda/Solicitud.jsx"));
const Fa¶»§q«^