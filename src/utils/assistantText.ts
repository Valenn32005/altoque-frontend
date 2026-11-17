/**
 * US-39: normaliza el texto devuelto por el asistente para mostrarlo como texto
 * plano. El modelo puede filtrar markdown aunque el prompt lo prohíba; en lugar
 * de renderizarlo (y abrir la puerta a HTML), se limpian las marcas más comunes.
 */
export function normalizeAssistantText(text: string): string {
  if (!text) {
    return '';
  }

  return text
    // Bloques de código: se descartan las vallas y se conserva el contenido.
    .replace(/```[a-zA-Z0-9_-]*\n?/g, '')
    // Código inline: `texto` -> texto
    .replace(/`([^`]+)`/g, '$1')
    // Encabezados: "### Título" -> "Título"
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    // Negrita y cursiva
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/(^|[\s(])\*([^*\n]+)\*/g, '$1$2')
    // Viñetas markdown -> viñeta simple
    .replace(/^\s*[-*+]\s+/gm, '• ')
    // Citas: "> texto" -> "texto"
    .replace(/^\s*>\s?/gm, '')
    // No más de un renglón en blanco entre párrafos
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
