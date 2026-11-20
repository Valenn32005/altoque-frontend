import { expect, test } from '@playwright/test'
import { getVerificationToken, MAILPIT_URL, uniqueSuffix } from './helpers/api'

test.describe('Registro y verificación de cuenta', () => {
  test('registra un cliente desde la UI y verifica su cuenta con el correo de Mailpit', async ({
    page,
    request,
  }) => {
    const suffix = uniqueSuffix()
    // gmail.com tiene MX válido; Mailpit captura el correo, no sale a Internet.
    const email = `e2e.ui.${suffix}@gmail.com`
    const dni = String(30000000 + (Number(suffix.slice(-7)) % 60000000)).slice(0, 8)

    await page.goto('/registro/cliente')
    await page.locator('input[name="full_name"]').fill(`Cliente UI ${suffix}`)
    await page.locator('input[name="email"]').fill(email)
    await page.locator('input[name="password"]').fill('E2eTest1#')
    await page.locator('input[name="dni"]').fill(dni)
    await page.getByRole('checkbox', { name: /Acepto los Términos/i }).check()
    await page.getByRole('button', { name: 'Crear cuenta' }).click()

    await expect(page.getByText(/Abrí el enlace que te enviamos|Revisá tu correo/i).first()).toBeVisible()

    const token = await getVerificationToken(request, email)
    await page.goto(`/verificar-cuenta?token=${token}`)
    // Tras verificar aparece el onboarding de 3 pasos; se recorre hasta completarlo.
    for (let paso = 0; paso < 3; paso++) {
      const continuar = page.getByRole('button', {
        name: /Acepto y continuar|Continuar|Finalizar/i,
      })
      if (await continuar.count()) {
        await continuar.first().click()
        await page.waitForTimeout(300)
      }
    }
    await expect.poll(() => page.evaluate(() => !!localStorage.getItem('al_toque_session'))).toBe(true)
  })

  test('expone la UI de Mailpit para inspeccionar los correos de prueba', async ({ request }) => {
    const response = await request.get(`${MAILPIT_URL}/`)
    expect(response.ok()).toBeTruthy()
  })
})
