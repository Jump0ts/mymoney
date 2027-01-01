// Titulo de la pestana del navegador (y de la ventana del PWA instalado) segun la pantalla abierta.
// Expo Router no lo pone solo (su documentTitle viene desactivado), asi que sin esto la pestana sale vacia.
export const DEFAULT_APP_NAME = 'MyMoney';

// Nombre de cada pantalla (el mismo que sus cabeceras y pestanas). Las rutas con parametro se reconocen por prefijo.
// `whenParam`: con ese parametro en la ruta la pantalla se llama de otra forma (la hoja de pago de un sobre no
// "marca como pagada" nada: apunta un gasto; la de un reembolso cobra un ingreso).
const SECTIONS: { path: string; prefix?: boolean; title: string; whenParam?: { name: string; title: string }[] }[] = [
  { path: '/', title: 'Resumen' },
  { path: '/transactions', title: 'Movimientos' },
  { path: '/budgets', title: 'Presupuesto' },
  { path: '/categories', title: 'Categorías' },
  { path: '/analysis', title: 'Análisis' },
  { path: '/recurring', title: 'Recurrentes' },
  { path: '/recurring-form', title: 'Recurrente' },
  { path: '/accounts', title: 'Cuentas' },
  { path: '/account-form', title: 'Cuenta' },
  { path: '/transfer-form', title: 'Traspaso' },
  { path: '/month-start', title: 'Inicio del mes' },
  { path: '/settings', title: 'Ajustes' },
  { path: '/login', title: 'Iniciar sesión' },
  { path: '/register', title: 'Crear cuenta' },
  { path: '/add-transaction', title: 'Nuevo movimiento' },
  {
    path: '/pay-entry',
    title: 'Marcar como pagada',
    whenParam: [
      { name: 'envelope', title: 'Añadir gasto' },
      { name: 'refund', title: 'Marcar como cobrada' },
      { name: 'transfer', title: 'Apuntar traspaso' },
    ],
  },
  { path: '/edit-transaction', prefix: true, title: 'Editar movimiento' },
];

type Params = Record<string, string | string[] | undefined>;

export const sectionTitle = (pathname: string, params: Params = {}): string | undefined => {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  const section = SECTIONS.find((item) => (item.prefix ? path === item.path || path.startsWith(`${item.path}/`) : path === item.path));
  const variant = section?.whenParam?.find((option) => params[option.name]);
  return variant?.title ?? section?.title;
};

// "Presupuesto · MyMoney"; si la ruta no se conoce, solo el nombre de la app.
export const pageTitle = (
  pathname: string,
  appName: string = DEFAULT_APP_NAME,
  params: Params = {},
): string => {
  const title = sectionTitle(pathname, params);
  return title ? `${title} · ${appName}` : appName;
};
