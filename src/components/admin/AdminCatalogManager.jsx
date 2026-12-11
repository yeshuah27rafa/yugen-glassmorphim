// components/admin/AdminCatalogManager.jsx
// Administra las categor√≠as, sus textos y los recursos gr√°ficos de la secci√≥n de exploraci√≥n.
import { useState } from "react";
import { apiDelete, apiPost, apiPut } from "../../api/client.js";
import { useApi } from "../../hooks/useApi.js";
import DataState from "../DataState.jsx";
import CategoryArtwork from "../home/CategoryArtwork.jsx";

const EMPTY = {
  name: "", slug: "", description: "", kanji: "", seed: "Yugen", imageUrl: "",
  sortOrder: "0", active: true, showOnHome: true
};

function toDraft(category) {
  return category ? {
    name: category.name || "", slug: category.slug || "", description: category.description || "",
    kanji: category.kanji || "", seed: category.seed || "Yugen", imageUrl: category.imageUrl || "",
    sortOrder: String(Number.isInteger(category.sortOrder) ? category.sortOrder : 0), active: category.active !== false, showOnHome: category.showOnHome !== false
  } : { ...EMPTY };
}

export default function AdminCatalogManager() {
  const categories = useApi("/admin/catalog/categories");
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({ kind: "", text: "" });

  function edit(category) {
    setEditing(category ? category._id : "new");
    setDraft(toDraft(category));
    setFeedback({ kind: "", text: "" });
  }

  function update(key, value) {
    setDraft((current) =∂ªßq´^