import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import '@/index.css';
import PreviewApp from './PreviewApp';

// Entry for the landing previews (/preview/a, /preview/b, /preview/c). Not part of
// the site: noindex, in no sitemap, linked from nothing.
const root = document.getElementById('root')!;
const dir = (root.dataset.preview || 'a') as 'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g' | 'h' | 'i';

ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <PreviewApp dir={dir} />
  </React.StrictMode>,
);
