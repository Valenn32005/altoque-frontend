/**
 * Normaliza URLs de media para construir `src` de `<img>`/`<video>`.
 *
 * El backend devuelve URLs absolutas armadas con `MEDIA_PUBLIC_BASE_URL`
 * (por defecto `http://localhost:8080/media`). En el entorno local ese host
 * es alcanzable, pero en deployments el navegador del visitante no puede
 * resolver un host distinto del origen del front (y una URL de localhost
 * rompe la imagen). El front expone `/media/**` a través de su proxy
 * (nginx en producción, Vite en `dev`), así que la parte de la ruta que
 * comienza en `/media/` siempre funciona en el origen actual.
 *
 * Las URLs externas (CDN, picture de Google, fixtures) se devuelven tal
 * cual: no contienen la ruta `/media/` del backend.
 */
export function toMediaSrc(url: string | null | undefined): string {
  if (!url) {
    return '';
  }
  const mediaSegmentIndex = url.indexOf('/media/');
  if (mediaSegmentIndex >= 0) {
    return url.slice(mediaSegmentIndex);
  }
  return url;
}
