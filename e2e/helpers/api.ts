import { expect, type APIRequestContext } from '@playwright/test'

export const API_URL = process.env.E2E_API_URL ?? 'http://localhost:8080'
export const MAILPIT_URL = process.env.E2E_MAILPIT_URL ?? 'http://localhost:8025'

// Credenciales ficticias: nunca usar valores reales.
export const TEST_PASSWORD = 'E2eTest1#'

export function uniqueSuffix(): string {
  return `${Date.now()}${Math.floor(Math.random() * 1000)}`
}

/** Registra un cliente de prueba directamente contra la API. */
export async function registerClient(request: APIRequestContext, suffix: string) {
  // example.com es rechazado por la validación de dominio del backend (INVALID_EMAIL).
  // Gmail tiene MX válido; Mailpit captura el correo, no sale a Internet.
  const email = `e2e.cliente.${suffix}@gmail.com`
  const dni = String(20000000 + (Number(suffix.slice(-7)) % 70000000)).slice(0, 8)
  const response = await request.post(`${API_URL}/api/v1/register`, {
    data: {
      full_name: `Cliente E2E ${suffix}`,
      email,
      password: TEST_PASSWORD,
      dni,
    },
  })
  expect(response.ok(), `registro falló para ${email}`).toBeTruthy()
  return { email, password: TEST_PASSWORD, dni }
}

/** Lee el correo de verificación de Mailpit y devuelve el token en claro. */
export async function getVerificationToken(request: APIRequestContext, email: string): Promise<string> {
  // El envío es asíncrono: se polliza la bandeja hasta que aparezca el correo.
  let id: string | undefined
  for (let intento = 0; intento < 20 && !id; intento++) {
    const list = await request.get(`${MAILPIT_URL}/api/v1/messages`)
    expect(list.ok(), 'no se pudo consultar la bandeja de Mailpit').toBeTruthy()
    const body = (await list.json()) as {
      messages?: Array<{ ID?: string; To?: Array<{ Address?: string }> }>
    }
    // Mailpit ignora el filtro ?to=: se filtra por destinatario y se toma el correo más reciente.
    id = body.messages?.filter((m) => m.To?.some((t) => t.Address === email))?.at(-1)?.ID
    if (!id) await new Promise((resolve) => setTimeout(resolve, 500))
  }
  expect(id, `no hay correo para ${email}`).toBeTruthy()

  const message = await request.get(`${MAILPIT_URL}/api/v1/message/${id}`)
  expect(message.ok()).toBeTruthy()
  const raw = await message.text()

  const fromLink = raw.match(/token=([A-Za-z0-9._~-]+)/)
  const fromText = raw.match(/verification token:\s*([A-Za-z0-9._~-]+)/i)
  const token = fromLink?.[1] ?? fromText?.[1]
  expect(token, 'no se pudo extraer el token de verificación').toBeTruthy()
  return token as string
}

/** Verifica la cuenta usando el token recibido por correo. */
export async function verifyAccount(request: APIRequestContext, token: string) {
  const response = await request.post(`${API_URL}/api/v1/verify`, { data: { token } })
  expect(response.ok(), `verificación falló: ${await response.text()}`).toBeTruthy()
  return (await response.json()) as { access_token?: string }
}

/** Crea y verifica un cliente de prueba listo para iniciar sesión. */
export async function createVerifiedClient(request: APIRequestContext) {
  const suffix = uniqueSuffix()
  const account = await registerClient(request, suffix)
  const token = await getVerificationToken(request, account.email)
  await verifyAccount(request, token)
  return account
}

/** Inicia sesión en la UI con el formulario real. */
export async function loginInUi(page: import('@playwright/test').Page, email: string, password: string) {
  await page.goto('/login')
  await page.locator('#login-email').fill(email)
  await page.locator('#login-password').fill(password)
  await page.getByRole('button', { name: 'Ingresar' }).click()
}
