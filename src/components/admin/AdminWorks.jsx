// components/admin/AdminWorks.jsx
// Mantiene el Ã­ndice editorial de obras y su visibilidad/orden en la portada.
import { useEffect, useState } from "react";
import { apiDelete, apiPost, apiPut } from "../../api/client.js";
import { useApi } from "../../hooks/useApi.js";
import DataState from "../DataState.jsx";
import PieceArt from "../art/PieceArt.jsx";

const EMPTY = { title: "", slug: "", year: "", synopsis: "", cover: "", sortOrder: 0, showOnHome: true };

function WorkArtwork({ work, className = "" }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [work.cover]);
  if (work.cover && !failed) return <img className={className} src={work.cover} alt="" loading="lazy" onError={() => setFailed(true)} />;
  return <PieceArt category="otro" seed={work.title} className={className} />;
}

function toDraft(work) {
  return work ? {
    title: work.title || "", slug: work.slug || "", year: work.year || "", synopsis: work.synopsis || "",
    cover: work.cover || "", sortOrder: work.sortOrder || 0, showOnHome: work.showOnHome !== false
  } : { ...EMPTY };
}

export default function AdminWorks() {
  const works = useApi("/admin/obras");
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({ kind: "", text: "" });

  function edit(work) {
    setEditing(work ? work._id : "new");
    setDraft(toDraft(work));
    setFeedback(¶»§q«^