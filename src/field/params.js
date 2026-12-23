// Lo que cada sección le cuenta a la nube de datos. Los componentes escriben aquí
// (interruptor, módulo activo, contrato, crecimiento…) y la figura responde en el siguiente fotograma.
export const field = {
  merge: 0,      // problema: 0 = cuatro copias, 1 = un solo dato
  module: 0,     // plataforma: módulo activo (0-4)
  layer: 0,      // data warehouse: bronze, silver, gold
  lease: [1, 0.82, 0.63, 0.43, 0.22], // IFRS: pasivo vivo al empezar cada año (0-1)
  conso: 0,      // consolidación: convertir, sumar, eliminar, atribuir
  growth: 9,     // FP&A: crecimiento de ventas en %
  level: 0,      // reporting: grupo, sociedad, cuenta
}
