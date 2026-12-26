'use client';

import './globals.css';
import PageCrashed from './error';

/** The same when the frame around the pages (header, footer) crashed. */
export default function SiteCrashed() {
  return (
    <html lang="en">
      <body><PageCrashed /></body>
    </html>
  );
}
