import { expect, test } from '@playwright/test'
import { abrirMenu, entrar, irA } from './apoyo'

// H6 con administración: los reportes de la junta y su descarga en Excel, y la lista de pedidos.
// El ciclo requisición → pedido → recepción → vale con residente, coordinación, compras y almacén
// lo prueba CriterioH6Test por HTTP real.
const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

test('los reportes se ven y se descargan en Excel', async ({ page }) => {
  await entrar(page)
  await irA(page, 'Reportes', 'Por contrato')
  await expect(page.getByRole('heading', { level: 1, name: 'Reportes' })).toBeVisible()

  const excel = page.getByRole('link', { name: 'Descargar Excel' })
  const ruta = await excel.getAttribute('href')
  expect(ruta).toContain('formato=xlsx')
  const descarga = await page.request.get(ruta!)
  expect(descarga.status()).toBe(200)
  expect(descarga.headers()['content-type']).toContain(XLSX)

  // Las pestañas van en la dirección (?vista=): se comparten y se recargan en la misma.
  await page.getByRole('tab', { name: 'Costo agrupado' }).click()
  await expect(page).toHaveURL(/vista=agrupado/)
  await page.getByLabel('Agrupar por').selectOption({ label: 'Mes' })
  await expect(page.getByRole('columnheader', { name: 'Mes' })).toBeVisible()

  await page.getByRole('tab', { name: 'Valor del inventario' }).click()
  await expect(page.getByText(/Valor al costo promedio/)).toBeVisible()

  await page.getByRole('tab', { name: 'Avisos de presupuesto' }).click()
  await expect(page.getByRole('columnheader', { name: 'Restante' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('tab', { name: 'Avisos de presupuesto' })).toHaveAttribute(
    'aria-selected',
    'true',
  )
})

test('administración ve los pedidos pero no arma pedidos', async ({ page }) => {
  await entrar(page)
  await irA(page, 'Compras', 'Buscar pedidos')
  await expect(page.getByRole('heading', { name: 'Pedidos a proveedor' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Armar pedido' })).toHaveCount(0)
  // I6: «Falta comprar» es otra pantalla, solo de compras.
  await page.goto('/pedidos/faltantes')
  await expect(page.getByRole('heading', { name: 'Falta comprar' })).toHaveCount(0)
  // Con los permisos de hoy, administración no ve requisiciones.
  await abrirMenu(page)
  await expect(page.getByRole('navigation', { name: 'Pantallas de Compras' })).not.toContainText(
    'Requisiciones',
  )
  await expect(page.getByRole('navigation', { name: 'Pantallas de Compras' })).not.toContainText(
    'Falta comprar',
  )
})
