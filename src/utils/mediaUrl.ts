/**
 * Normaliza URLs de media para construir `src` de `<img>`/`<video>`.
 *
 * El backend devuelve URLs absolutas armadas con `MEDIA_PUBLIC_BASE_URL`
 * (por defecto `http://localhost:8080/media`).
 *
 * Solo se reescriben URLs que apuntan a `localhost`/`127.0.0.1` a la ruta
 * relativa `/media/...`: en el entorno local el frontend se sirve por su
 * proxy (nginx en producción local, Vite en `dev`) y esa parte de la ruta
 * siempre funciona en el origen actual. En deployments con URL pública del
 * backend (MEDIA_PUBLIC_BASE_URL configurado) la URL absoluta es alcanzable
 * por el navegador y se conserva tal cual, porque el deploy puede NO tener
 * un proxy de `/media` (por ejemplo el static site de Render, donde un
 * `/media/...` relativo responde 404).
 *
 * Las URLs externas (CDN, picture de Google, fixtures) se devuelven tal
 * cual: no contienen la ruta `/media/` del backend.
 */
export function toMediaSrc(url: string | null | undefined): string {
  if (!url) {
    return '';
  }
  const mediaSegmentIndex = url.indexOf('/media/');
  if (mediaSegmentIndex < 0) {
    return url;
  }
  const hostStart = url.indexOf('//');
  const host = hostStart >= 0 ? url.slice(hostStart + 2, mediaSegmentIndex) : '';
  const hostName = host.split(':')[0] ?? host;
  if (hostName === 'localhost' || hostName === '127.0.0.1') {
    return url.slice(mediaSegmentIndex);
  }
  return url;
}
