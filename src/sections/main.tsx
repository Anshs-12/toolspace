import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import SectionLanding from './SectionLanding';
import { readPage } from '@/variant';
import '@/index.css';

// Entry for the section landing pages (/pdf-tools/, /image-tools/ ...)
const root = document.getElementById('root')!;

ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <SectionLanding page={readPage(root)} />
  </React.StrictMode>,
);
