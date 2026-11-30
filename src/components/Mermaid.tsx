'use client';

import { useEffect } from 'react';

/**
 * Renders any <pre class="mermaid"> blocks on the page client-side.
 * If mermaid fails to load, the original diagram source stays visible as a code block.
 */
export default function Mermaid() {
  useEffect(() => {
    const blocks = Array.from(document.querySelectorAll<HTMLElement>('pre.mermaid'));
    if (blocks.length === 0) return;
    blocks.forEach((b) => {
      if (!b.dataset.source) b.dataset.source = b.textContent ?? '';
    });

    let cancelled = false;
    const render = async () => {
      try {
        const { default: mermaid } = await import('mermaid');
        if (cancelled) return;
        const dark = document.documentElement.classList.contains('dark');
        mermaid.initialize({ startOnLoad: false, theme: dark ? 'dark' : 'neutral', securityLevel: 'strict' });
        blocks.forEach((b) => {
          b.removeAttribute('data-processed');
          b.textContent = b.dataset.source ?? '';
        });
        await mermaid.run({ nodes: blocks });
      } catch {
        blocks.forEach((b) => {
          b.textContent = b.dataset.source ?? '';
        });
      }
    };
    render();
    window.addEventListener('themechange', render);
    return () => {
      cancelled = true;
      window.removeEventListener('themechange', render);
    };
  }, []);
  return null;
}
