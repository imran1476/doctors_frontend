'use client';

import { useTheme } from '@/context/theme';

const LIGHT = {
  brand: '#1f4fe0',
  teal: '#0f9d6e',
  violet: '#7254f5',
  grid: '#e5e8ed',
  axis: '#7a8699',
  status: { Active: '#1f4fe0', 'Follow-Up': '#e8a317', Recovered: '#0f9d6e', Critical: '#d92d4a' } as Record<string, string>,
};

const DARK = {
  brand: '#6b96ff',
  teal: '#35d49a',
  violet: '#9a85ff',
  grid: '#212937',
  axis: '#6c788d',
  status: { Active: '#6b96ff', 'Follow-Up': '#f2b84b', Recovered: '#35d49a', Critical: '#ff6b86' } as Record<string, string>,
};

/** Chart libraries need concrete colors, so we mirror the CSS tokens per theme. */
export function useChartColors() {
  const { isDark } = useTheme();
  return isDark ? DARK : LIGHT;
}
