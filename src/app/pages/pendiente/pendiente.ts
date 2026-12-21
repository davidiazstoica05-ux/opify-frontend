import { Component, input } from '@angular/core';

/**
 * Página "de relleno" que usan todas las rutas mientras no exista su pantalla real.
 * Cuando alguien haga, por ejemplo, el catálogo de tests (U2), crea su componente
 * en pages/ y cambia en app.routes.ts el `loadComponent` de esa ruta.
 *
 * El texto llega por la propiedad `data.pantalla` de la ruta gracias a
 * withComponentInputBinding() (ver app.config.ts).
 */
@Component({
  selector: 'app-pendiente',
  template: `
    <section class="pendiente">
      <h1>{{ pantalla() }}</h1>
      <p>Pantalla pendiente de implementar.</p>
    </section>
  `,
  styles: `
    .pendiente {
      padding: var(--space-6);
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }
  `,
})
export class Pendiente {
  readonly pantalla = input('Pantalla');
}
