import '@testing-library/jest-dom/vitest'

// jsdom no trae lo que usan los menús, diálogos y pestañas de Radix para medir y posicionar.
class ObservadorDeTamano {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= ObservadorDeTamano as unknown as typeof ResizeObserver
Element.prototype.scrollIntoView ??= () => {}
Element.prototype.hasPointerCapture ??= () => false
Element.prototype.releasePointerCapture ??= () => {}
// El enrutador restaura el scroll al navegar; jsdom no lo implementa y lo avisa en cada prueba.
window.scrollTo = () => {}
