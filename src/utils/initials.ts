/**
 * Iniciales (máx. 2) a partir de las dos primeras palabras de un nombre.
 * Si el nombre está vacío devuelve `fallback`.
 */
export function getInitials(name: string, fallback = ''): string {
  const initials = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
  return initials || fallback;
}
