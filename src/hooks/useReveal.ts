import { useEffect, useRef, useState } from 'react';

function shouldSkipReveal(): boolean {
  if (typeof IntersectionObserver === 'undefined') {
    return true;
  }
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Marca un elemento como visible la primera vez que entra en el viewport.
 * Sin IntersectionObserver o con movimiento reducido arranca visible.
 */
export function useReveal<T extends HTMLElement>(threshold = 0.15) {
  const ref = useRef<T>(null);
  const [isVisible, setIsVisible] = useState(shouldSkipReveal);

  useEffect(() => {
    const element = ref.current;
    if (isVisible || !element) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold, rootMargin: '0px 0px -6% 0px' }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [isVisible, threshold]);

  return { ref, isVisible };
}
