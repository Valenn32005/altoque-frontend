import { expect, test } from '@playwright/test'
import { createVerifiedClient, loginInUi, TEST_PASSWORD, uniqueSuffix } from './helpers/api'

test.describe('Autenticación de AlToque', () => {
  test('muestra un error al iniciar sesión con credenciales incorrectas', async ({ page }) => {
    await page.goto('/login')
    await page.locator('#login-email').fill(`noexiste_${uniqueSuffix()}@example.com`)
    await page.locator('#login-password').fill('PasswordIncorrecta1#')
    await page.getByRole('button', { name: 'Ingresar' }).click()

    await expect(page).toHaveURL(/\/login/)
    await expect(page.getByRole('alert').first()).toBeVisible()
  })

  test('redirige al login al intentar acceder a una ruta protegida sin sesión', async ({ page }) => {
    await page.goto('/solicitudes')
    await expect(page).toHaveURL(/\/login/)
  })

  test('inicia sesión con un usuario verificado y mantiene la sesión al recargar', async ({ page, request }) => {
    const account = await createVerifiedClient(request)

    await loginInUi(page, account.email, TEST_PASSWORD)

    // El login es un diálogo: se verifica el estado observable, no la URL.
    await expect.poll(() => page.evaluate(() => !!localStorage.getItem('al_toque_session'))).toBe(true)
    expect(await page.evaluate(() => localStorage.getItem('al_toque_session'))).toBeTruthy()

    await page.reload()
    await expect.poll(() => page.evaluate(() => !!localStorage.getItem('al_toque_session'))).toBe(true)
  })

  test('muestra un error al verificar la cuenta con un token inválido', async ({ page }) => {
    await page.goto('/verificar-cuenta?token=token_invalido_de_prueba')
    await expect(page.getByText(/no es v[áa]lido|no pudimos verificar|expirado/i).first()).toBeVisible()
  })
})
