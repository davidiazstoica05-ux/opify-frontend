/**
 * Entorno de PRODUCCIÓN (ng build).
 * Angular sustituye este archivo por environment.development.ts al hacer `ng serve`
 * (ver "fileReplacements" en angular.json). Los dos deben tener las mismas claves.
 */
export const environment = {
  production: true,
  // Ruta relativa: nginx reenvía /api/... al back (ver nginx.conf), así no hay CORS
  apiUrl: '/api',
};
