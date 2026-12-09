import { expect, test } from '@playwright/test'
import { altaCliente, altaFrente, entrar, irA, pestana } from './apoyo'

// H8: administración abre un almacén nuevo para el corte y llega a su apertura (conteo a ciegas,
// préstamos y materiales). El flujo completo, con almacén, coordinación y las dos firmas, lo
// prueba CriterioH8Test por HTTP real.

test('administración abre la apertura de un almacén nuevo', async ({ page }) => {
  const n = String(Date.now()).slice(-7)
  await entrar(page)

  await altaCliente(page, `Cliente H8 ${n}`)
  await altaFrente(page, { cliente: `Cliente H8 ${n}`, clave: `P${n}`, nombre: `Frente H8 ${n}` })

  await irA(page, 'Almacén', 'Existencias')
  const alta = page.getByRole('form', { name: 'Alta de almacén' })
  await alta.getByLabel('Frente').selectOption({ label: `Frente H8 ${n}` })
  await alta.getByRole('button', { name: 'Dar de alta' }).click()
  await expect(alta.getByText(`Frente H8 ${n}`)).toBeVisible()

  await irA(page, 'Almacén', 'Apertura')
  await expect(page.getByRole('heading', { name: 'Apertura de almacén' })).toBeVisible()
  const abrir = page.getByRole('form', { name: 'Abrir almacén' })
  await abrir.getByLabel('Almacén').selectOption({ label: `P${n} · Almacén Frente H8 ${n}` })
  await abrir.getByRole('button', { name: 'Abrir' }).click()

  // I5: la apertura va en pasos (Conteo, Revisión, Firmas) con una sola acción principal.
  await expect(page.getByRole('heading', { name: /Apertura APE-/ })).toBeVisible()
  await expect(page.getByText('Contando')).toBeVisible()
  await pestana(page, /Conteo/)
  await expect(page.getByRole('link', { name: /Abrir el conteo CON-/ })).toBeVisible()
  await pestana(page, 'Revisión')
  await expect(page.getByRole('heading', { name: 'Préstamos abiertos al corte' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Materiales' })).toBeVisible()
  await page.getByRole('button', { name: /Más acciones/ }).click()
  await expect(page.getByRole('menuitem', { name: 'Cancelar apertura' })).toBeVisible()
  await page.keyboard.press('Escape')

  await irA(page, 'Almacén', 'Apertura')
  await expect(page.getByRole('cell', { name: `P${n}` })).toBeVisible()
})
