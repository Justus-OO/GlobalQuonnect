import React from 'react';

export default function Footer() {
  return (
    <footer className="bg-[var(--color-surface)] border-t border-slate-200 py-4 px-6 text-center text-xs text-[var(--color-slate-500)] mt-auto">
      &copy; {new Date().getFullYear()} GlobalKonnect LLC. All rights reserved.
    </footer>
  );
}