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
