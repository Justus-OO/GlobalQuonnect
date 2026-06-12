import React from 'react';

export default function Footer() {
  return (
    <footer className="bg-white border-t border-gray-200 py-4 px-6 text-center text-xs text-gray-500 mt-auto">
      &copy; {new Date().getFullYear()} GlobalKonnect LLC. All rights reserved.
    </footer>
  );
}