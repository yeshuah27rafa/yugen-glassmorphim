// components/art/PieceArt.jsx
// IlustraciÃ³n provisional de una pieza (SVG). Mientras no haya fotografÃ­as reales, cada categorÃ­a tiene su silueta
// y cada obra su atmÃ³sfera de color. No simula datos: solo ocupa el lugar de la imagen.
import { hashText, toneFor } from "../../utils/artwork.js";

const SHAPES = {
  pin: (t, id) => (
    <g>
      <circle cx="206" cy="266" r="118" fill="#000" opacity=".4" />
      <circle cx="200" cy="258" r="118" fill={t.o} />
      <circle cx="200" cy="258" r="100" fill={`url(#g-${id})`} />
      <circle cx="200" cy="258" r="84" fill="none" stroke={t.k} strokeWidth="2" opacity=".7" strokeDasharray="3 6" />
      <circle cx="162" cy="214" r="20" fill="#fff" opacity=".28" />
    </g>
  ),
  manga: (t, id) => (
    <g>
      <rect x="116" y="96" width="184" height="278" rx="4" fill="#000" opacity=".4" transform="translate(10 10)" />
      <rect x="116" y="96" width="184" height="278" rx="4" fill={t.o} />
      <rect x="116" y="96" width="22" height="278" fill="#000" opacity=".28" />
      <rect x="152" y="120" width="132" height="168" fill={`url(#g-${id})`} />
      <rect x="152" y="304" width="132" height="10" fill={t.k} opacity=".85" />
      <rect x="152" y="324" width="84" height="6" fill={t.k} opacity=".5" />
    </g>
  ),
  figura: (t, id) => (
    <g>
      <ellipse cx="212" cy="404" rx="108" ry="22" fill="#000" opacity=".45" />
      <ellipse cx="200" cy="396" rx="104" ry="22" fill={t.k} opacity=".9" />
      <path d="M150 390 C148 3¶»§q«^