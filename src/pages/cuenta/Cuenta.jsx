// pages/cuenta/Cuenta.jsx
// Panel del cliente: datos, correo (con confirmaciÃ³n), contraseÃ±a, exportaciÃ³n de datos y acceso a solicitudes.
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { clienteDelete, clienteGet, clientePost, clientePut, setCustomerCsrfToken } from "../../api/client.js";
import { writeCart } from "../../utils/cartStorage.js";
import BackLink from "../../components/layout/BackLink.jsx";
import { useWishlist } from "../../components/WishlistContext.jsx";
import ProductImage from "../../components/art/ProductImage.jsx";
import PasswordField from "../../components/cuenta/PasswordField.jsx";
import RequestPreviewDrawer from "../../components/cuenta/RequestPreviewDrawer.jsx";

export default function Cuenta() {
  const navigate = useNavigate();
  const wishlist = useWishlist();
  const [requests, setRequests] = useState([]);
  const [previewRequest, setPreviewRequest] = useState(null);
  const [requestsLoading, setRequestsLoading] = useState(true);
  const [session, setSession] = useState({ status: "loading", name: "", email: "" });
  const [notice, setNotice] = useState({ kind: "", text: "" });
  const [sessionRetry, setSessionRetry] = useState(0);

  useEffect(() => {
    let active = true;
    clienteGet("/cuenta/me")
      .then((data) => {
        if (!active) return;
        setCustomerCsrfToken(data.csrfToken);
        setSession({ status: "in", name: data.name, email: data.email, error: "" });¶»§q«^