import {
  LucideChartColumn,
  LucideCircleQuestionMark,
  LucideClock,
  LucideFileText,
  LucideHeart,
  LucideHouse,
  LucideIcon,
  LucideTag,
  LucideUser,
  LucideUsers,
} from '@lucide/angular';

/**
 * Un enlace del menú lateral.
 * - ruta: absoluta (empieza por /app o /admin), igual que en app.routes.ts.
 * - icono: el componente de Lucide (https://lucide.dev/icons). En el HTML se pinta con
 *   <svg [lucideIcon]="item.icono"></svg>.
 */
export interface ItemMenu {
  texto: string;
  ruta: string;
  icono: LucideIcon;
}

/** Menú del rol USER (Figma: "Sidebar / Usuario"). */
export const MENU_USER: ItemMenu[] = [
  { texto: 'Inicio', ruta: '/app/inicio', icono: LucideHouse },
  { texto: 'Catálogo de tests', ruta: '/app/tests', icono: LucideFileText },
  { texto: 'Favoritos', ruta: '/app/favoritos', icono: LucideHeart },
  { texto: 'Mis realizaciones', ruta: '/app/realizaciones', icono: LucideClock },
  { texto: 'Estadísticas', ruta: '/app/estadisticas', icono: LucideChartColumn },
  { texto: 'Mi perfil', ruta: '/app/perfil', icono: LucideUser },
];

/**
 * Menú del rol ADMIN (Figma: "Sidebar / Admin").
 * OJO: "Mi perfil" del admin necesita la ruta 'perfil' dentro de 'admin' en app.routes.ts
 * (hoy no existe y te mandaría a /login). Se añade en la pieza 2 con loadComponent: pendiente.
 */
export const MENU_ADMIN: ItemMenu[] = [
  { texto: 'Panel', ruta: '/admin/panel', icono: LucideHouse },
  { texto: 'Tests', ruta: '/admin/tests', icono: LucideFileText },
  { texto: 'Preguntas', ruta: '/admin/preguntas', icono: LucideCircleQuestionMark },
  { texto: 'Etiquetas', ruta: '/admin/etiquetas', icono: LucideTag },
  { texto: 'Usuarios', ruta: '/admin/usuarios', icono: LucideUsers },
  { texto: 'Realizaciones', ruta: '/admin/realizaciones', icono: LucideClock },
  { texto: 'Mi perfil', ruta: '/admin/perfil', icono: LucideUser },
];
