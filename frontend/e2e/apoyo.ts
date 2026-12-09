import { expect, type Page } from '@playwright/test'

// Lo que comparten las pruebas e2e: entrar y moverse por el menú de módulos (I3). Si el menú
// cambia, se ajusta aquí y no en cada prueba.

/** Administrador inicial de compose.e2e.yml (solo existe en CI). */
export const ADMIN = { usuario: 'admin', contrasena: 'admin-e2e-2026' }

/** Inicia sesión y espera el inicio. */
export async function entrar(page: Page, { usuario, contrasena } = ADMIN) {
  await page.goto('/')
  await page.getByLabel('Usuario').fill(usuario)
  await page.getByLabel('Contraseña').fill(contrasena)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByRole('heading', { name: /Hola/ })).toBeVisible()
}

/** Menos de 1024 px (el proyecto «telefono», la tablet): el menú vive en un cajón. */
const enCajon = (page: Page) => (page.viewportSize()?.width ?? 1280) < 1024
const cajon = (page: Page) => page.getByRole('dialog', { name: 'Menú' })

/** En pantallas angostas abre el cajón del menú (si no está abierto ya). */
export async function abrirMenu(page: Page) {
  if (!enCajon(page)) return
  // Con el cajón abierto, el resto de la página queda oculto para los lectores (y para getByRole).
  const abrir = page.getByRole('button', { name: 'Abrir menú' })
  await expect(abrir.or(cajon(page))).toBeVisible()
  if (await abrir.isVisible()) await abrir.click()
  await expect(cajon(page)).toBeVisible()
}

/**
 * Va a una pantalla como lo haría una persona: elige el módulo en la columna y la pantalla en su
 * panel. Abre las secciones plegadas si la pantalla está dentro de una.
 */
export async function irA(page: Page, modulo: string, pantalla: string) {
  await abrirMenu(page)
  await page
    .getByRole('navigation', { name: 'Módulos' })
    .getByRole('button', { name: modulo, exact: true })
    .click()
  const panel = page.getByRole('navigation', { name: `Pantallas de ${modulo}` })
  const enlace = panel.getByRole('link', { name: pantalla, exact: true })
  // Si está en una sección plegada, se abre esa sección (su botón controla la lista).
  const oculto = page.getByRole('link', { name: pantalla, exact: true, includeHidden: true })
  const plegada = panel.locator('ul[hidden]', { has: oculto })
  if ((await plegada.count()) > 0) {
    const id = await plegada.getAttribute('id')
    await panel.locator(`button[aria-controls="${id}"]`).click()
  }
  await enlace.click()
  if (enCajon(page)) await expect(cajon(page)).toBeHidden()
}

/** Elige algo de «Mi cuenta», al pie de la columna: reportar un problema, cerrar sesión… */
export async function miCuenta(page: Page, opcion: string) {
  await abrirMenu(page)
  await page.getByRole('button', { name: 'Mi cuenta' }).click()
  await page.getByRole('menuitem', { name: opcion }).click()
  if (enCajon(page)) await expect(cajon(page)).toBeHidden()
}

// ------------------------------------------------------------------------- Catálogos (I4)
// Cada catálogo tiene su búsqueda, su alta y su ficha en pantallas distintas: el alta lleva a la
// ficha del registro nuevo.

/** Da de alta un cliente en Catálogos de obra y espera su ficha. */
export async function altaCliente(page: Page, nombre: string) {
  await irA(page, 'Obra', 'Catálogos de obra')
  await page.getByRole('link', { name: 'Nuevo cliente' }).click()
  await page.getByLabel('Nombre', { exact: true }).fill(nombre)
  await page.getByRole('button', { name: 'Dar de alta' }).click()
  await expect(page.getByRole('heading', { name: nombre, exact: true })).toBeVisible()
  await expect(page.getByRole('status')).toHaveText('Alta guardada.')
}

/** Da de alta un frente de `cliente` en Catálogos de obra y espera su ficha. */
export async function altaFrente(
  page: Page,
  { cliente, clave, nombre }: { cliente: string; clave: string; nombre: string },
) {
  await irA(page, 'Obra', 'Catálogos de obra')
  await page.getByRole('tab', { name: 'Frentes' }).click()
  await page.getByRole('link', { name: 'Nuevo frente' }).click()
  await page.getByLabel('Cliente').selectOption({ label: cliente })
  await page.getByLabel('Clave corta').fill(clave)
  await page.getByLabel('Nombre', { exact: true }).fill(nombre)
  await page.getByRole('button', { name: 'Dar de alta' }).click()
  await expect(page.getByRole('heading', { name: nombre, exact: true })).toBeVisible()
}

/** Abre una pestaña de la ficha abierta («Historial», «Lotes (3)»…). */
export async function pestana(page: Page, nombre: string | RegExp) {
  await page.getByRole('tab', { name: nombre }).click()
}
