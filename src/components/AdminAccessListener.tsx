'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Secret shortcut listener to access the Admin Panel without public UI buttons.
 * Triggered by:
 * 1. Pressing Ctrl+Shift+A (or Cmd+Shift+A on Mac)
 * 2. Typing the sequence "admin" on keyboard
 */
export function AdminAccessListener() {
  const router = useRouter();

  useEffect(() => {
    let keyBuffer: string[] = [];
    const secretWord = 'admin';

    const handleKeyDown = (e: KeyboardEvent) => {
      // 1. Hotkey: Ctrl+Shift+A or Cmd+Shift+A
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'a' || e.key === 'A')) {
        e.preventDefault();
        router.push('/admin');
        return;
      }

      // 2. Typing "admin" outside of input fields
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
        return;
      }

      keyBuffer.push(e.key.toLowerCase());
      if (keyBuffer.length > secretWord.length) {
        keyBuffer.shift();
      }

      if (keyBuffer.join('') === secretWord) {
        router.push('/admin');
        keyBuffer = [];
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [router]);

  return null;
}
