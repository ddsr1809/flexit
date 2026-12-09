import { expect, test } from '@playwright/test'
import { abrirMenu, entrar } from './apoyo'

// I3: menú por módulos. Quién ve qué módulo lo prueban menu.test.ts y Marco.test.tsx; aquí, que
// el marco funcione en el navegador real, en escritorio y en teléfono (cajón).

test('Ctrl+K lleva a una pantalla y las migas dicen dónde quedó', async ({ page }) => {
  await entrar(page)
  await page.keyboard.press('Control+k')
  const buscar = page.getByRole('combobox', { name: 'Buscar pantallas y acciones' })
  await expect(buscar).toBeFocused()
  await buscar.fill('alias')
  await page.keyboard.press('Enter')

  await expect(page).toHaveURL(/\/migracion\/alias$/)
  const migas = page.getByRole('navigation', { name: 'Migas' })
  await expect(migas).toContainText('Administración')
  await expect(migas.getByText('Alias')).toHaveAttribute('aria-current', 'page')
})

test('el módulo de la pantalla se abre solo y su panel la marca', async ({ page }) => {
  await entrar(page)
  await page.goto('/conteos')
  await abrirMenu(page)
  const panel = page.getByRole('navigation', { name: 'Pantallas de Almacén' })
  await expect(panel.getByRole('link', { name: 'Conteos', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  )
})

// I6: Inicio por rol y atajos. Qué cuenta cada rol lo prueba CriterioH6Test; aquí, que el Inicio
// lleve a la búsqueda ya filtrada.
test('cada pendiente del Inicio lleva a su búsqueda', async ({ page }) => {
  await entrar(page)
  const pendientes = page.getByRole('region', { name: 'Mis pendientes' })
  // Depende de lo que dejaron las otras pruebas: o hay pendientes o está al día.
  await expect(
    pendientes
      .getByRole('link')
      .or(pendientes.getByText(/al día/i))
      .first(),
  ).toBeVisible()
  const primero = pendientes.getByRole('link').first()
  if ((await primero.count()) > 0) {
    const destino = (await primero.getAttribute('href')) ?? ''
    await primero.click()
    await expect(page).toHaveURL((url) => url.pathname + url.search === destino)
  }
})

test('N desde una búsqueda abre su alta; / va al filtro y ? muestra los atajos', async ({
  page,
}) => {
  await entrar(page)
  await page.goto('/personas')
  await expect(page.getByRole('heading', { name: 'Empleados' })).toBeVisible()
  await page.keyboard.press('/')
  const buscar = page.getByRole('searchbox', { name: 'Buscar', exact: true })
  await expect(buscar).toBeFocused()
  // Escribiendo en el campo, N es una letra.
  await page.keyboard.type('n')
  await expect(page).toHaveURL(/\/personas\?q=n$/)
  await page.getByRole('heading', { name: 'Empleados' }).click()
  await page.keyboard.press('?')
  await expect(page.getByRole('dialog', { name: 'Atajos de teclado' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: 'Atajos de teclado' })).toBeHidden()
  await page.keyboard.press('n')
  await expect(page).toHaveURL(/\/personas\/alta$/)
})
