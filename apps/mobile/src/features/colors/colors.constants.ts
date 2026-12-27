// Cuantos colores propios se pueden guardar (el mismo limite que aplica el servidor: MAX_SAVED_COLORS).
export const MAX_SAVED_COLORS = 24;

// La paleta fija de colores de categorias y de grupos del presupuesto (el usuario puede ademas elegir otro cualquiera).
export const ColorPalette = [
  '#4F5DFF',
  '#1FA971',
  '#E5484D',
  '#F5A623',
  '#9B59B6',
  '#17A2B8',
  '#EA738D',
  '#6C5CE7',
  '#2ECC71',
  '#7F8C8D',
] as const;

// Con el que se abre el selector si el color guardado no es valido (el que pone el servidor por defecto).
export const FALLBACK_COLOR = '#6C5CE7';
