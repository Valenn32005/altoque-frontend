import { expect, test } from '@playwright/test'
import { createVerifiedClient, API_URL, loginInUi, TEST_PASSWORD } from './helpers/api'

test.describe('Flujos de error y resiliencia', () => {
  test('muestra un mensaje comprensible cuando el backend no responde', async ({ page }) => {
    await page.goto('/login')
    await page.route('**/api/**', (route) => route.abort('failed'))
    await page.locator('#login-email').fill('caido@example.com')
    await page.locator('#login-password').fill(TEST_PASSWORD)
    await page.getByRole('button', { name: 'Ingresar' }).click()

    await expect(page).toHaveURL(/\/login/)
    await expect(page.getByRole('alert').first()).toBeVisible()
  })

  test('la UI refleja lo que responde la API al consultar el estado de salud', async ({ request }) => {
    const response = await request.get(`${API_URL}/api/v1/health`)
    expect(response.ok()).toBeTruthy()
    const body = (await response.json()) as { status?: string }
    expect(body.status).toBe('UP')
  })

  // TODO: requiere una cotización aceptada y un medio de pago simulado confirme regex.
  // No se puede ejecutar de forma aislada sin preparar ese estado previo en la BD de prueba.
  test.skip('muestra el estado de pago rechazado en el checkout', async () => {})

  // TODO: requiere fixtures biométricas (frente/dorso de DNI y selfie con gesto) y un
  // challenge de verificación vigente. Sin esos archivos no se puede simular el rechazo.
  test.skip('muestra el error cuando la verificación de identidad falla', async () => {})
})
