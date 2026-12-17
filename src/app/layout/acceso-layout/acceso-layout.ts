import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import {
  LucideChartColumn,
  LucideClock,
  LucideDynamicIcon,
  LucideFileText,
  LucideIcon,
} from '@lucide/angular';

/**
 * Marco de las pantallas públicas (Figma: "Login" y "Registro"): panel verde de la
 * marca a la izquierda y, a la derecha, el formulario de la ruta hija (<router-outlet />).
 *
 * Se usa en app.routes.ts como componente de la ruta padre '' de 'login' y 'registro',
 * igual que MainLayout hace con 'app' y 'admin'.
 */
@Component({
  selector: 'app-acceso-layout',
  imports: [RouterOutlet, LucideDynamicIcon],
  templateUrl: './acceso-layout.html',
  styleUrl: './acceso-layout.scss',
})
export class AccesoLayout {
  /** Lo que ofrece la app, con su icono (los mismos que en el menú lateral). */
  protected readonly ventajas: { texto: string; icono: LucideIcon }[] = [
    { texto: 'Tests por temas y simulacros completos', icono: LucideFileText },
    { texto: 'Historial de todas tus realizaciones', icono: LucideClock },
    { texto: 'Gráficas de evolución de tu nota', icono: LucideChartColumn },
  ];
}
