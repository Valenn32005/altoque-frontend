import { useEffect, useState } from 'react';

/**
 * US-39: devuelve la altura (en px) del footer que está visible en pantalla.
 *
 * Se usa para empujar hacia arriba los elementos fijos (botón flotante del
 * asistente y su ventana) sin superponerse al footer. No escucha el evento
 * `scroll`: usa `IntersectionObserver` para detectar cuándo el footer entra en
 * pantalla y un loop de `requestAnimationFrame` para seguir su posición solo
 * mientras es visible.
 */
export function useFooterOffset(): number {
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const footers = Array.from(document.querySelectorAll('footer'));
    if (footers.length === 0) {
      return;
    }

    let rafId: number | null = null;
    let intersecting = false;

    const computeVisibleHeight = () => {
      let maxVisible = 0;
      for (const footer of footers) {
        const rect = footer.getBoundingClientRect();
        const visible = Math.max(0, window.innerHeight - rect.top);
        if (visible > maxVisible) {
          maxVisible = visible;
        }
      }
      return maxVisible;
    };

    const tick = () => {
      if (!intersecting) {
        rafId = null;
        return;
      }
      setOffset(computeVisibleHeight());
      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (rafId !== null) {
        return;
      }
      intersecting = true;
      setOffset(computeVisibleHeight());
      rafId = requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      intersecting = false;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      setOffset(0);
    };

    const isAnyFooterVisible = () =>
      footers.some((footer) => {
        const rect = footer.getBoundingClientRect();
        return rect.top < window.innerHeight && rect.bottom > 0;
      });

    const observer = new IntersectionObserver(
      () => {
        if (isAnyFooterVisible()) {
          startLoop();
        } else {
          stopLoop();
        }
      },
      { threshold: 0 }
    );

    footers.forEach((footer) => observer.observe(footer));

    // Chequeo inicial para páginas cortas donde el footer ya está visible.
    if (isAnyFooterVisible()) {
      startLoop();
    }

    return () => {
      observer.disconnect();
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
      }
    };
  }, []);

  return offset;
}
