'use client';

import { useEffect, useRef, type ReactNode } from 'react';

const ALLOWED_PARENT_ORIGINS = ['https://fasttools.me', 'https://whoisalfaz.me'];
export const EMBED_HEIGHT_MESSAGE_TYPE = 'careerops-embed-height';

/**
 * Reports content height to an allowlisted parent host (e.g. fasttools.me)
 * so cross-origin iframes auto-resize cleanly without vertical scrollbars.
 */
export function EmbedHeightSync({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.parent === window) return;

    let targetOrigin = 'https://fasttools.me';
    try {
      if (document.referrer) {
        const refOrigin = new URL(document.referrer).origin;
        if (ALLOWED_PARENT_ORIGINS.includes(refOrigin)) {
          targetOrigin = refOrigin;
        }
      }
    } catch {
      // keep default origin
    }

    let lastHeight = 0;
    let rafId = 0;

    const send = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const height = Math.ceil(el.getBoundingClientRect().height);
        if (height > 0 && height !== lastHeight) {
          lastHeight = height;
          window.parent.postMessage(
            { type: EMBED_HEIGHT_MESSAGE_TYPE, height },
            targetOrigin,
          );
        }
      });
    };

    send();
    const observer = new ResizeObserver(send);
    observer.observe(el);
    window.addEventListener('resize', send);
    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('resize', send);
    };
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
