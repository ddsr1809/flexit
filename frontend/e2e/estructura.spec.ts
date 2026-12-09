import { expect, test } from '@playwright/test'
import { altaCliente, altaFrente, entrar, irA } from './apoyo'

// Demo de H2 de punta a punta: administración da de alta un contrato con 3 lotes y 5 materiales
// a mano, y encuentra un material por nombre parcial. Corre contra la app completa (CI). Desde
// I4, cada alta es su propia pantalla y lleva a la ficha del registro.

test('administración captura un contrato con 3 lotes y 5 materiales', async ({ page }) => {
  const n = String(Date.now()).slice(-7)
  const cliente = `Ruba ${n}`
  const frente = `C${n}`
  const prototipo = `P-${n}`
  const codigo = `60-E2E-${n}-C002-2026`

  await entrar(page)

  // Catálogos: cliente, frente y prototipo
  await altaCliente(page, cliente)
  await altaFrente(page, { cliente, clave: frente, nombre: `Frente ${n}` })
  await expect(page.getByText(frente.toUpperCase(), { exact: true })).toBeVisible()

  await irA(page, 'Obra', 'Catálogos de obra')
  await page.getByRole('tab', { name: 'Prototipos' }).click()
  await page.getByRole('link', { name: 'Nuevo prototipo' }).click()
  await page.getByLabel('Clave', { exact: true }).fill(prototipo)
  await page.getByLabel('Nombre', { exact: true }).fill(`Prototipo ${n}`)
  await page.getByRole('button', { name: 'Dar de alta' }).click()
  await expect(page.getByRole('heading', { name: prototipo, exact: true })).toBeVisible()

  // Contrato: el código se escribe con "/" y se guarda con "-"; al darlo de alta se llega a sus
  // lotes.
  await irA(page, 'Obra', 'Nuevo contrato')
  await page.getByLabel('Cliente').selectOption({ label: cliente })
  await page.getByLabel('Frente').selectOption({ label: `Frente ${n}` })
  await page
    .getByLabel('Código del contrato')
    .fill(codigo.toLowerCase().replace('-C002-', '/C002/'))
  await page.getByLabel('No. de obra (IMSS)').fill('C1269209')
  await page.getByRole('button', { name: 'Dar de alta' }).click()
  await expect(page.getByRole('heading', { name: codigo })).toBeVisible()
  await expect(page.getByRole('tab', { name: /Lotes/, selected: true })).toBeVisible()

  // Tres lotes de una vez
  const agregar = page.getByRole('form', { name: 'Agregar unidades' })
  await agregar.getByLabel('Manzana').fill('20')
  await agregar.getByLabel('Lotes').fill('29-31')
  await expect(page.getByText('Se agregarán 3 lotes')).toBeVisible()
  await agregar
    .getByLabel('Prototipo', { exact: true })
    .selectOption({ label: `${prototipo} · Prototipo ${n}` })
  await agregar.getByRole('button', { name: 'Agregar', exact: true }).click()
  await expect(page.getByText('Se agregaron 3 unidades.')).toBeVisible()
  for (const lote of ['M20-L29', 'M20-L30', 'M20-L31']) {
    await expect(page.getByRole('cell', { name: lote, exact: true })).toBeVisible()
  }

  // Cinco materiales y búsqueda por nombre parcial
  const materiales = [
    `Cemento gris ${n}`,
    `Adeblock ${n}`,
    `Abrazadera omega ${n}`,
    `Cable THW ${n}`,
    `Lavamanos ${n}`,
  ]
  for (const nombre of materiales) {
    await irA(page, 'Almacén', 'Alta de material')
    await page.getByLabel('Nombre', { exact: true }).fill(nombre)
    await page.getByLabel('Unidad de control').selectOption({ label: 'PZA · Pieza' })
    await page.getByRole('button', { name: 'Dar de alta' }).click()
    await expect(page.getByRole('status')).toContainText(nombre)
  }
  await irA(page, 'Almacén', 'Buscar materiales')
  await page.getByLabel('Buscar', { exact: true }).fill(`cement GRIS ${n}`)
  await expect(page.getByRole('cell', { name: `Cemento gris ${n}`, exact: true })).toBeVisible()
  await expect(page.getByRole('cell', { name: `Lavamanos ${n}` })).toHaveCount(0)
  // La búsqueda queda en la dirección: se comparte y «Atrás» regresa a ella.
  await expect(page).toHaveURL(/\/materiales\?q=cement/)
})
