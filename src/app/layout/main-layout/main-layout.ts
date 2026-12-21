import { DatePipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { LucideDynamicIcon, LucideLogOut, LucidePlay } from '@lucide/angular';
import { AuthService } from '../../core/auth/auth-service';
import { Rol } from '../../core/models';
import { Realizaciones } from '../../core/services/realizaciones';
import { ItemMenu, MENU_ADMIN, MENU_USER } from '../menu';

/**
 * Marco de la app para USER y ADMIN: menú lateral a la izquierda y, a la derecha,
 * la pantalla de la ruta hija (<router-outlet />).
 *
 * Se usa en app.routes.ts como componente de las rutas padre 'app' y 'admin':
 *   { path: 'app', component: MainLayout, data: { roles: ['USER'], rol: 'USER' }, children: [...] }
 * El `rol` de `data` llega al input `rol` gracias a withComponentInputBinding() (app.config.ts).
 */
@Component({
  selector: 'app-main-layout',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    DatePipe,
    LucideDynamicIcon,
    LucideLogOut,
    LucidePlay,
  ],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.scss',
})
export class MainLayout {
  private readonly auth = inject(AuthService);

  private readonly realizaciones = inject(Realizaciones);

  /** Test a medias: si hay uno, se muestra el botón flotante para volver. */
  readonly enCurso = this.realizaciones.enCurso;

  /** Rol de la sección, viene de `data.rol` de la ruta. */
  readonly rol = input<Rol>('USER');

  /** true en /admin: etiqueta ADMIN junto al logo y título GESTIÓN en vez de MENÚ. */
  readonly esAdmin = computed(() => this.rol() === 'ADMIN');

  /** Enlaces del menú lateral según el rol (ver ../menu.ts). */
  readonly items = computed<ItemMenu[]>(() => (this.esAdmin() ? MENU_ADMIN : MENU_USER));

  /** Datos de la tarjeta de abajo: el usuario de la sesión. */
  readonly usuario = computed(() => {
    const u = this.auth.usuario();
    return {
      nombre: [u?.nombre, u?.apellidos].filter(Boolean).join(' '),
      email: u?.email ?? '',
    };
  });

  /** Iniciales para el avatar: "Lucía Martín" -> "LM". */
  readonly iniciales = computed(() =>
    this.usuario()
      .nombre.split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0])
      .join('')
      .toUpperCase(),
  );

  /** Botón "Cerrar sesión" (USER y ADMIN comparten este componente). */
  cerrarSesion(): void {
    this.realizaciones.guardarEnCurso(null); // que no lo vea el siguiente usuario
    this.auth.logout();
  }
}
