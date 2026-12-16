import { createRoot } from 'react-dom/client';
import TicTacToe from './TicTacToe';
import './style.css';

// Same theme as the rest of the site, set before the first paint so a dark-mode visitor never sees a light flash
try {
  const saved = localStorage.getItem('toolspace-theme');
  const dark = saved === 'dark' || (saved !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
} catch {
  // Storage blocked: useTheme in the page still applies the OS setting
}

createRoot(document.getElementById('root')!).render(<TicTacToe />);
