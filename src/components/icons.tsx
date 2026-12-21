import React from 'react';

/* ------------------------------------------------------------------ icons */

export const Chevron = ({ dir }: { dir: 'left' | 'right' | 'down' }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden style={{ transform: dir === 'left' ? 'rotate(180deg)' : dir === 'down' ? 'rotate(90deg)' : undefined }}>
    <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
export const DownloadIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
    <path d="M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5M5 19h14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
export const Gear = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
    <path
      d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zm7.4-2.1l1.6 1.2-1.6 2.8-1.9-.6a7 7 0 0 1-1.6.9L15.5 20h-3.2l-.4-2.3a7 7 0 0 1-1.6-.9l-1.9.6-1.6-2.8 1.6-1.2a7 7 0 0 1 0-1.8L6.8 10.4l1.6-2.8 1.9.6a7 7 0 0 1 1.6-.9l.4-2.3h3.2l.4 2.3a7 7 0 0 1 1.6.9l1.9-.6 1.6 2.8-1.6 1.2a7 7 0 0 1 0 1.8z"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
    />
  </svg>
);
