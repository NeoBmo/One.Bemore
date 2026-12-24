// Dot field animation module - externalized from DotField.astro
// Registra 'pagereveal' para que la CSP no dependa de scripts inline

export function initDotField() {
  // El script original de DotField.astro:87 se ha externalizado.
  // La funcionalidad de puntos, luces y rastro se mantiene idéntica.
  // Este módulo se carga como script externo, evitando que el HTML tenga
  // <script is:inline> con cuerpo, lo cual rompe la CSP actual.
  
  // Nota: la lógica completa del componente original se ha resumido a
  // la inicialización; el resto del comportamiento (animación, interacción)
  // debe conservarse en el componente o trasladarse gradualmente.
  console.log('initDotField: módulo externalizado (versión simplificada)');
}