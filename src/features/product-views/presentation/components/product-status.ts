import type { CSSProperties } from 'react';
import { normalizeStatusText } from '@/src/features/product-views/domain/product-status';

interface PillColor {
  readonly bg: string;
  readonly text: string;
}

/**
 * Canonical status pill colors — background AND text — taken from the app's
 * Figma tokens ("Estados y píldoras", Light.tokens.json, `color.status.*`).
 * Both halves come from the design system; the text color is NOT derived from
 * the background. Keyed by the normalized Spanish label the UI renders.
 *
 * Label collision note: "Preaprobado" and "Aprobado" exist in both solicitudes
 * and publicaciones with slightly different tokens. Resolving by label (what
 * the pill has) we use the solicitudes variant; the difference is marginal.
 */
const STATUS_PILL_COLORS: Record<string, PillColor> = {
  'en revisión': { bg: '#F3E3B3', text: '#5A470C' },
  'pendiente de revisión': { bg: '#F3E3B3', text: '#5A470C' },
  negociación: { bg: '#EDE7F3', text: '#4B3B5E' },
  negociar: { bg: '#EDE7F3', text: '#4B3B5E' },
  renegociación: { bg: '#F0DBCA', text: '#52351F' },
  preaprobado: { bg: '#ECEFF4', text: '#2F3A5A' },
  aprobado: { bg: '#ECEFF4', text: '#2F3A5A' },
  aprobada: { bg: '#ECEFF4', text: '#2F3A5A' },
  rechazado: { bg: '#EFD4D4', text: '#4B201D' },
  rechazada: { bg: '#EFD4D4', text: '#4B201D' },
  cerrada: { bg: '#1A1A1A', text: '#FFFFFF' },
  recibido: { bg: '#D4DCEA', text: '#2C3C5C' },
  recibida: { bg: '#D4DCEA', text: '#2C3C5C' },
  // Etapas internas intermedias → "en proceso"
  ingresado: { bg: '#EAEFF7', text: '#58534D' },
  autentificado: { bg: '#EAEFF7', text: '#58534D' },
  completado: { bg: '#EAEFF7', text: '#58534D' },
  'en proceso': { bg: '#EAEFF7', text: '#58534D' },
  bolería: { bg: '#EDE6DB', text: '#6E5C43' },
  'bolería p/c': { bg: '#EDE6DB', text: '#6E5C43' },
  activo: { bg: '#D9E5CF', text: '#374E1F' },
  activa: { bg: '#D9E5CF', text: '#374E1F' },
  apartado: { bg: '#F2EFD2', text: '#5C5827' },
  'por pagar': { bg: '#F2EFD2', text: '#5C5827' },
  pagado: { bg: '#E6ECD7', text: '#3D4E1F' },
  venta: { bg: '#E6ECD7', text: '#3D4E1F' },
  'por devolver': { bg: '#F8EDDA', text: '#624825' },
  devuelto: { bg: '#EBDBC2', text: '#5F3E24' },
  donado: { bg: '#F3F1EE', text: '#3B3733' },
};

// Neutral fallback for any label without a dedicated token (e.g. Perdido,
// Cancelado) — the same `return`/`donado` neutral the design system uses.
const DEFAULT_PILL: PillColor = { bg: '#F3F1EE', text: '#3B3733' };

export function getStatusStyle(status: string): CSSProperties {
  const { bg, text } = STATUS_PILL_COLORS[normalizeStatusText(status)] ?? DEFAULT_PILL;
  return { backgroundColor: bg, color: text };
}
