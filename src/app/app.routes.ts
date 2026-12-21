  import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth-guard';
import { invitadoGuard } from './core/guards/invitado-guard';
import { roleGuard } from './core/guards/role-guard';
import { AccesoLayout } from './layout/acceso-layout/acceso-layout';
import { MainLayout } from './layout/main-layout/main-layout';

/**
 * Mapa de rutas sacado del prototipo de Figma (U = rol USER, A = rol ADMIN).
 *
 * - Las rutas sin pantalla cargan de momento la página Pendiente con lazy loading (loadComponent).
 *   Para hacer una pantalla: cread su componente y cambiad SOLO su loadComponent.
 * - La ruta '' de 'login' y 'registro' carga AccesoLayout (panel de la marca + formulario).
 * - Las rutas 'app' y 'admin' cargan MainLayout (menú lateral) y sus hijas se pintan a la derecha,
 *   en su <router-outlet />. `data.roles` lo usa roleGuard y `data.rol` llega como input al layout.
 * - Las confirmaciones de borrado (U7, U10, A5, A9, A11, A13, A17) son diálogos,
 *   no rutas: se abren desde la pantalla del listado.
 */
const pendiente = () => import('./pages/pendiente/pendiente').then((m) => m.Pendiente);

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },

  // ---------- Públicas ----------
  // AccesoLayout pinta el panel verde de la marca y sus hijas el formulario.
  // invitadoGuard: si ya hay sesión, manda al inicio de su rol.
  {
    path: '',
    component: AccesoLayout,
    canActivate: [invitadoGuard],
    children: [
      {
        path: 'login',
        title: 'Opify · Entrar',
        loadComponent: () => import('./pages/login/login').then((m) => m.Login),
      },
      {
        path: 'registro',
        title: 'Opify · Registro',
        loadComponent: () => import('./pages/registro/registro').then((m) => m.Registro),
      },
    ],
  },

  // U4 es a pantalla completa (sin menú lateral), por eso va fuera de MainLayout.
  // Debe ir ANTES de 'app' para que no la capture su ruta con hijas.
  {
    path: 'app/tests/:id/realizar',
    canActivate: [authGuard, roleGuard],
    data: { roles: ['USER'], rol: 'USER', pantalla: 'U4 · Realizar test' },
    loadComponent: () =>
      import('./pages/user/realizar-test/realizar-test').then((m) => m.RealizarTest),
  },

  // ---------- Rol USER ----------
  {
    path: 'app',
    component: MainLayout,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['USER'], rol: 'USER' },
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'inicio' },
      {
        path: 'inicio',
        loadComponent: () => import('./pages/user/inicio/inicio').then((m) => m.Inicio),
        data: { pantalla: 'U1 · Inicio' },
      },
      {
        path: 'tests',
        loadComponent: () =>
          import('./pages/user/catalogo-tests/catalogo-tests').then((m) => m.CatalogoTests),
        data: { pantalla: 'U2 · Catálogo de tests' },
      },
      {
        path: 'tests/:id',
        loadComponent: () =>
          import('./pages/user/detalle-test/detalle-test').then((m) => m.DetalleTest),
        data: { pantalla: 'U3 · Detalle de test' },
      },
      {
        path: 'realizaciones',
        loadComponent: () =>
          import('./pages/user/mis-realizaciones/mis-realizaciones').then(
            (m) => m.MisRealizaciones,
          ),
        data: { pantalla: 'U6 · Mis realizaciones' },
      },
      {
        path: 'realizaciones/:id',
        loadComponent: () => import('./pages/user/resultado/resultado').then((m) => m.Resultado),
        data: { pantalla: 'U5 · Resultado' },
      },
      {
        path: 'estadisticas',
        loadComponent: () =>
          import('./pages/user/mis-estadisticas/mis-estadisticas').then((m) => m.MisEstadisticas),
        data: { pantalla: 'U8 · Estadísticas' },
      },
      {
        path: 'favoritos',
        loadComponent: () =>
          import('./pages/user/mis-favoritos/mis-favoritos').then((m) => m.MisFavoritos),
        data: { pantalla: 'U11 · Mis favoritos' },
      },
      {
        path: 'perfil',
        loadComponent: () => import('./pages/mi-perfil/mi-perfil').then((m) => m.MiPerfil),
        data: { pantalla: 'U9 · Mi perfil' },
      },
    ],
  },

  // ---------- Rol ADMIN ----------
  {
    path: 'admin',
    component: MainLayout,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN'], rol: 'ADMIN' },
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'panel' },
      {
        path: 'panel',
        loadComponent: () =>
          import('./pages/admin/panel-admin/panel-admin').then((m) => m.PanelAdmin),
        data: { pantalla: 'A1 · Panel de administración' },
      },

      {
        path: 'tests',
        loadComponent: () =>
          import('./pages/admin/tests-admin/tests-admin').then((m) => m.TestsAdmin),
        data: { pantalla: 'A2 · Tests' },
      },
      {
        path: 'tests/nuevo',
        loadComponent: () =>
          import('./pages/admin/formulario-test/formulario-test').then((m) => m.FormularioTest),
        data: { pantalla: 'A4 · Crear test' },
      },
      {
        path: 'tests/:id',
        loadComponent: () =>
          import('./pages/admin/detalle-test-admin/detalle-test-admin').then(
            (m) => m.DetalleTestAdmin,
          ),
        data: { pantalla: 'A3 · Detalle de test' },
      },
      {
        path: 'tests/:id/editar',
        loadComponent: () =>
          import('./pages/admin/formulario-test/formulario-test').then((m) => m.FormularioTest),
        data: { pantalla: 'A4 · Editar test' },
      },

      {
        path: 'preguntas',
        loadComponent: () =>
          import('./pages/admin/banco-preguntas/banco-preguntas').then((m) => m.BancoPreguntas),
        data: { pantalla: 'A6 · Banco de preguntas' },
      },
      {
        path: 'preguntas/nueva',
        loadComponent: () =>
          import('./pages/admin/formulario-pregunta/formulario-pregunta').then((m) => m.FormularioPregunta),
        data: { pantalla: 'A8 · Crear pregunta' },
      },
      {
        path: 'preguntas/:id',
        loadComponent: () =>
          import('./pages/admin/detalle-pregunta/detalle-pregunta').then((m) => m.DetallePregunta),
        data: { pantalla: 'A7 · Detalle de pregunta' },
      },
      {
        path: 'preguntas/:id/editar',
        loadComponent: () =>
          import('./pages/admin/formulario-pregunta/formulario-pregunta').then((m) => m.FormularioPregunta),
        data: { pantalla: 'A8 · Editar pregunta' },
      },

      {
        path: 'etiquetas',
        loadComponent: () =>
          import('./pages/admin/etiquetas/etiquetas').then((m) => m.EtiquetasAdmin),
        data: { pantalla: 'A10 · Etiquetas' },
      },
      {
        path: 'realizaciones',
        loadComponent: () =>
          import('./pages/admin/realizaciones-admin/realizaciones-admin').then(
            (m) => m.RealizacionesAdmin,
          ),
        data: { pantalla: 'A12 · Realizaciones' },
      },
      {
        // La corrección de U5, abierta por el admin desde A15
        path: 'realizaciones/:id',
        loadComponent: () => import('./pages/user/resultado/resultado').then((m) => m.Resultado),
        data: { pantalla: 'U5 · Resultado' },
      },

            {
        path: 'usuarios',
        loadComponent: () =>
          import('./pages/admin/usuarios-admin/usuarios-admin').then((m) => m.UsuariosAdmin),
        data: { pantalla: 'A14 · Usuarios' },
      },
      {
        path: 'usuarios/nuevo',
        loadComponent: () =>
          import('./pages/admin/formulario-usuario/formulario-usuario').then(
            (m) => m.FormularioUsuario,
          ),
        data: { pantalla: 'A16 · Crear usuario' },
      },
      {
        path: 'usuarios/:id',
        loadComponent: () =>
          import('./pages/admin/detalle-usuario/detalle-usuario').then((m) => m.DetalleUsuario),
        data: { pantalla: 'A15 · Detalle de usuario' },
      },
      {
        path: 'usuarios/:id/editar',
        loadComponent: () =>
          import('./pages/admin/formulario-usuario/formulario-usuario').then(
            (m) => m.FormularioUsuario,
          ),
        data: { pantalla: 'A16 · Editar usuario' },
      },

      // "Mi perfil" del admin: reutiliza U9 (el Figma no tiene pantalla A propia), sin la baja de la cuenta
      {
        path: 'perfil',
        loadComponent: () => import('./pages/mi-perfil/mi-perfil').then((m) => m.MiPerfil),
        data: { pantalla: 'Mi perfil (admin)' },
      },
    ],
  },

  { path: '**', redirectTo: 'login' },
];
