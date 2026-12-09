import { expect, test, type Page } from '@playwright/test'
import { altaCliente, entrar, irA, pestana } from './apoyo'

// I4: en cada catálogo, buscar, dar de alta, ver la ficha y editar son pantallas distintas, con
// su dirección. La ficha tiene pestañas (Datos, las relacionadas e Historial) y la acción
// principal arriba; lo demás va en «Más acciones».

const n = () => String(Date.now()).slice(-7)

/** «Editar» en la ficha, cambia un campo, guarda y regresa a la ficha con el aviso. */
async function editar(page: Page, etiqueta: string, valor: string) {
  await page.getByRole('link', { name: 'Editar' }).click()
  await page.getByLabel(etiqueta, { exact: true }).fill(valor)
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(page.getByRole('status')).toHaveText('Cambios guardados.')
}

/** En la pestaña Historial están el alta y el cambio, con quién lo hizo. */
async function historialConAltaYCambio(page: Page) {
  await pestana(page, 'Historial')
  const historial = page.getByRole('list', { name: 'Historial' })
  await expect(historial.getByText('Alta', { exact: true })).toBeVisible()
  await expect(historial.getByText('Cambio', { exact: true })).toBeVisible()
}

test('empleados: alta sin migración, ficha, edición e historial', async ({ page }) => {
  const nombre = `Empleado E2E ${n()}`
  await entrar(page)

  await irA(page, 'Personal', 'Dar de alta')
  await expect(page).toHaveURL(/\/personas\/alta$/)
  await page.getByLabel('Nombre completo').fill(nombre)
  await page.getByLabel('Nota (opcional)').fill('Alta de prueba')
  await page.getByRole('button', { name: 'Dar de alta' }).click()

  await expect(page.getByRole('heading', { name: nombre })).toBeVisible()
  await expect(page.getByRole('status')).toContainText(`Se dio de alta a ${nombre}`)
  await expect(page).toHaveURL(/\/personas\/\d+$/)

  await editar(page, 'Nota (opcional)', 'Nota corregida')
  await expect(page.getByRole('main').getByText('Nota corregida')).toBeVisible()
  await historialConAltaYCambio(page)
  await expect(page).toHaveURL(/pestana=historial/)

  // Para revisar, desde «Más acciones»; la búsqueda la encuentra con el filtro del menú.
  await page.getByRole('button', { name: /Más acciones/ }).click()
  await page.getByRole('menuitem', { name: 'Marcar para revisar' }).click()
  await expect(page.getByRole('main').getByText('Para revisar', { exact: true })).toBeVisible()
  await irA(page, 'Personal', 'Para revisar')
  await page.getByLabel('Buscar', { exact: true }).fill(nombre)
  await expect(page.getByRole('link', { name: nombre })).toBeVisible()
})

test('proveedores: buscar, alta, ficha y edición', async ({ page }) => {
  const nombre = `Proveedor E2E ${n()}`
  await entrar(page)

  await irA(page, 'Compras', 'Buscar proveedores')
  await expect(page.getByRole('heading', { name: 'Proveedores' })).toBeVisible()
  // La búsqueda no tiene formularios: el alta es otra pantalla.
  await expect(page.getByRole('button', { name: 'Dar de alta' })).toHaveCount(0)
  // El enlace también está en el panel del menú: se usa la acción de la pantalla.
  await page.getByRole('main').getByRole('link', { name: 'Alta de proveedor' }).click()
  await page.getByLabel('Nombre o razón social').fill(nombre)
  await page.getByRole('button', { name: 'Dar de alta' }).click()
  await expect(page.getByRole('heading', { name: nombre })).toBeVisible()

  await editar(page, 'Contacto (opcional)', 'Laura Gómez')
  await expect(page.getByText('Laura Gómez')).toBeVisible()
  await historialConAltaYCambio(page)

  // Las migas regresan a la búsqueda.
  await page
    .getByRole('navigation', { name: 'Migas' })
    .getByRole('link', { name: 'Buscar proveedores' })
    .click()
  await page.getByLabel('Buscar', { exact: true }).fill(nombre)
  await expect(page.getByRole('cell', { name: nombre })).toBeVisible()
})

test('catálogos de obra y paquetes: alta, ficha y edición', async ({ page }) => {
  const m = n()
  const cliente = `Cliente I4 ${m}`
  await entrar(page)

  await altaCliente(page, cliente)
  // El RFC no se repite en la empresa: cada corrida (y cada navegador) usa el suyo.
  await editar(page, 'RFC (opcional)', `CIE${m.slice(-6)}AB1`)
  await historialConAltaYCambio(page)

  await irA(page, 'Obra', 'Alta de paquete')
  await page.getByLabel('Clave', { exact: true }).fill(`9.${m}`)
  await page.getByLabel('Nombre', { exact: true }).fill(`Paquete I4 ${m}`)
  await page.getByRole('button', { name: 'Dar de alta' }).click()
  await expect(page.getByRole('heading', { name: `9.${m} Paquete I4 ${m}` })).toBeVisible()
  await pestana(page, 'Forma parte de')
  await expect(page.getByText('Ninguno todavía.')).toBeVisible()
  await editar(page, 'Unidad (opcional)', 'Lote')
  await historialConAltaYCambio(page)
})

test('contratos y materiales: la ficha tiene sus pestañas y la edición es aparte', async ({
  page,
}) => {
  const m = n()
  await entrar(page)
  await altaCliente(page, `Cliente C ${m}`)

  await irA(page, 'Obra', 'Nuevo contrato')
  await page.getByLabel('Cliente').selectOption({ label: `Cliente C ${m}` })
  await page.getByLabel('Código del contrato').fill(`61-I4-${m}-C001-2027`)
  await page.getByRole('button', { name: 'Dar de alta' }).click()
  await expect(page.getByRole('heading', { name: `61-I4-${m}-C001-2027` })).toBeVisible()
  await pestana(page, 'Datos')
  await editar(page, 'No. de obra (IMSS)', 'C9990001')
  await expect(page.getByRole('main').getByText('C9990001')).toBeVisible()
  for (const nombre of ['Residentes', 'Precios']) {
    await expect(page.getByRole('tab', { name: nombre })).toBeVisible()
  }
  await historialConAltaYCambio(page)

  await irA(page, 'Almacén', 'Alta de material')
  await page.getByLabel('Nombre', { exact: true }).fill(`Material I4 ${m}`)
  await page.getByLabel('Unidad de control').selectOption({ label: 'PZA · Pieza' })
  await page.getByRole('button', { name: 'Dar de alta' }).click()
  await expect(page.getByRole('heading', { name: `Material I4 ${m}` })).toBeVisible()
  await pestana(page, 'Conversiones')
  await expect(page.getByRole('form', { name: 'Agregar conversión' })).toBeVisible()
  await editar(page, 'Nombre', `Material I4 ${m} gris`)
  await expect(page.getByRole('heading', { name: `Material I4 ${m} gris` })).toBeVisible()
  await historialConAltaYCambio(page)
})
