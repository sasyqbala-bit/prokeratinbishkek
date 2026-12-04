'use client';

import { useEffect, type RefObject } from 'react';

/** Enhance offscreen content only: server-rendered and already-visible content stays readable. */
export function useScrollReveal(scope: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = scope.current;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!root || motion.matches || !('IntersectionObserver' in window)) return;

    const tracked = new Set<HTMLElement>();
    const reveal = (element: HTMLElement) => {
      element.dataset.revealState = 'visible';
      observer.unobserve(element);
    };
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) reveal(entry.target as HTMLElement);
      }
    }, { threshold: 0, rootMargin: '0px 0px -24px 0px' });

    const register = (element: HTMLElement) => {
      if (tracked.has(element)) return;
      tracked.add(element);
      // Avoid a flash of disappearing content after hydration or browser scroll restoration.
      if (element.getBoundingClientRect().top < window.innerHeight) {
        element.dataset.revealState = 'visible';
      } else {
        element.dataset.revealState = 'pending';
        observer.observe(element);
      }
    };
    const registerTree = (element: Element) => {
      if (element instanceof HTMLElement && element.matches('[data-reveal]')) register(element);
      element.querySelectorAll<HTMLElement>('[data-reveal]').forEach(register);
    };
    registerTree(root);

    // Catalog updates may add cards after the configuration request finishes.
    const mutations = new MutationObserver(records => {
      for (const record of records) {
        record.addedNodes.forEach(node => { if (node instanceof Element) registerTree(node); });
      }
    });
    mutations.observe(root, { childList: true, subtree: true });

    const onFocus = (event: FocusEvent) => {
      if (!(event.target instanceof Element)) return;
      const element = event.target.closest<HTMLElement>('[data-reveal]');
      if (element && tracked.has(element)) reveal(element);
    };
    root.addEventListener('focusin', onFocus);
    const showAll = () => {
      observer.disconnect();
      mutations.disconnect();
      tracked.forEach(element => { element.dataset.revealState = 'visible'; });
    };
    const onMotionChange = () => { if (motion.matches) showAll(); };
    motion.addEventListener('change', onMotionChange);

    return () => {
      showAll();
      root.removeEventListener('focusin', onFocus);
      motion.removeEventListener('change', onMotionChange);
    };
  }, [scope]);
}
