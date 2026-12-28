import { Platform, StyleSheet } from 'react-native';
import { DESKTOP_CONTENT_WIDTH } from '@/constants/desktop';
import { CONTENT_COLUMN, FILL, ICON_BUTTON, TOUCH_TARGET } from '@/constants/layout';
import { FontFamily, Radius, Spacing, TABULAR_NUMS } from '@/constants/theme';

export const styles = StyleSheet.create({
  container: FILL,
  safeArea: FILL,
  // Escritorio: mismo ancho y margenes que DESKTOP_CONTENT, sin tocar los verticales de cada bloque.
  wide: { maxWidth: DESKTOP_CONTENT_WIDTH, paddingHorizontal: Spacing.five },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    // El alto de sus botones: en escritorio, buscar en todo el historial quita el mes y la pantalla no debe saltar.
    minHeight: TOUCH_TARGET + Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    ...CONTENT_COLUMN,
  },
  headerActions: { flexDirection: 'row', gap: Spacing.two },
  headerButton: { borderRadius: Radius.pill },
  filters: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    ...CONTENT_COLUMN,
  },
  // En web, el boton de calendario no puede formar parte del grupo centrado junto al
  // selector de mes: al centrar [selector + boton] como un unico bloque, el mes deja de
  // coincidir con el centro real de la pantalla (se desplaza medio ancho de boton hacia
  // la izquierda), algo que se nota mucho en una ventana ancha de escritorio. En web el
  // selector de mes se centra solo, y el boton flota aparte en el borde derecho.
  monthRow: Platform.select({
    web: { width: '100%', alignItems: 'center', justifyContent: 'center', position: 'relative' },
    default: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.three },
  }),
  dayToggle: {
    ...ICON_BUTTON,
    borderRadius: Radius.medium,
    borderWidth: 1,
    ...Platform.select({ web: { position: 'absolute', right: 0 } }),
  },
  // Version para pantallas estrechas (ver monthRowStyles): el selector de mes y el boton van en una fila normal.
  monthRowNarrow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.two },
  dayToggleNarrow: {
    ...ICON_BUTTON,
    borderRadius: Radius.medium,
    borderWidth: 1,
  },
  searchRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.three },
  searchField: { flexGrow: 1, flexBasis: 280 },
  typeField: { flexGrow: 1, flexBasis: 300, maxWidth: 400 },
  scopeDesktop: { maxWidth: 400 },
  filterPanel: { gap: Spacing.two },
  dayPickerPanel: { gap: Spacing.two, alignItems: 'center' },
  // Cuatro filas y media: la que asoma cortada dice que hay mas categorias debajo.
  categoryScroll: { maxHeight: 232 },
  // Dos filas y media: con el panel abierto en una ventana justa, la lista sigue teniendo sitio.
  categoryScrollDesktop: { maxHeight: 118 },
  listFlex: FILL,
  // Sin gap: las filas de un dia se tocan para formar una sola superficie; la separacion la ponen las cabeceras.
  list: {
    padding: Spacing.four,
    paddingBottom: Spacing.six + Spacing.five,
    ...CONTENT_COLUMN,
  },
  empty: { textAlign: 'center', marginTop: Spacing.five },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.one,
    paddingBottom: Spacing.two,
    paddingTop: Spacing.four,
  },
  dayHeaderFirst: { paddingTop: 0 },
  dayTotal: { fontSize: 13, lineHeight: 18, fontFamily: FontFamily.medium, ...TABULAR_NUMS },
});

// Por debajo de este ancho de ventana no cabe el selector de mes centrado con el boton de calendario flotando a su
// derecha (en web se tapaban: la flecha de "mes siguiente" quedaba debajo del boton a 375 px). Ahi van en una fila.
export const NARROW_MONTH_ROW_WIDTH = 480;

export const monthRowStyles = (windowWidth: number) =>
  windowWidth < NARROW_MONTH_ROW_WIDTH
    ? { row: styles.monthRowNarrow, toggle: styles.dayToggleNarrow }
    : { row: styles.monthRow, toggle: styles.dayToggle };
