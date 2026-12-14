/**
 * Entorno de PRODUCCIÓN (ng build).
 * Angular sustituye este archivo por environment.development.ts al hacer `ng serve`
 * (ver "fileReplacements" en angular.json). Los dos deben tener las mismas claves.
 */
export const environment = {
  production: true,
  // TODO: poner la URL real cuando despleguemos la API.
  apiUrl: 'https://api.opify.example.com',
};
