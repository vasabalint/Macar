import { useSyncExternalStore } from 'react';

export type Theme = 'light' | 'dark';
const KEY = 'macar-theme';
const listeners = new Set<() => void>();

function systemTheme(): Theme {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}
function current(): Theme {
  const attr = document.documentElement.getAttribute('data-theme');
  return attr === 'dark' ? 'dark' : 'light';
}
export function setTheme(t: Theme) {
  document.documentElement.setAttribute('data-theme', t);
  try { localStorage.setItem(KEY, t); } catch { /* storage unavailable */ }
  listeners.forEach(l => l());
}
export function toggleTheme() { setTheme(current() === 'dark' ? 'light' : 'dark'); }
export function initTheme() {
  let saved: string | null = null;
  try { saved = localStorage.getItem(KEY); } catch { /* ignore */ }
  document.documentElement.setAttribute('data-theme', saved === 'dark' || saved === 'light' ? saved : systemTheme());
}
export function useTheme(): Theme {
  return useSyncExternalStore(
    cb => { listeners.add(cb); return () => listeners.delete(cb); },
    current,
    () => 'light' as Theme
  );
}

/** Chart colors for Recharts (SVG props cannot read CSS variables reliably). */
export function chartColors(t: Theme) {
  return t === 'dark'
    ? { accent: '#FF6A45', muted: '#4D463B', grid: '#322B22', axis: '#9C9386', tipBg: '#221D16', tipBorder: '#443C30', tipText: '#F4F0EC', surface: '#1A1611', series: ['#FF6A45', '#62CC90', '#E1A83C', '#9C9386', '#FF8096', '#6E97CC'] }
    : { accent: '#CF3A15', muted: '#D8D2C8', grid: '#E5E1DA', axis: '#63594F', tipBg: '#FFFFFF', tipBorder: '#D3CFC8', tipText: '#1C1814', surface: '#FFFFFF', series: ['#CF3A15', '#15803D', '#A16207', '#63594F', '#BE123C', '#1D5FB8'] };
}
