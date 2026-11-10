/**
 * Dispara la descarga de un archivo generado en memoria (por ejemplo el comprobante PDF
 * recibido con una petición autenticada). Libera la URL temporal al terminar para no
 * dejar el archivo retenido en memoria.
 */
export function triggerBrowserDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  } finally {
    URL.revokeObjectURL(url);
  }
}
