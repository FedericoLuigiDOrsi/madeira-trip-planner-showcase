import type { Zone } from '../types';

export const ZONE_COLOR: Record<Zone, string> = {
  Funchal: '#2ec8cc',
  'Sud-Ovest': '#e8714a',
  'Nord-Ovest': '#3dba7a',
  'Nord-Est': '#6eb5a8',
  'Est-Penisola': '#d4965a',
  'Montagna-Centrale': '#9b8fd4',
};

export const ZONE_EMOJI: Record<Zone, string> = {
  Funchal: '🏙️',
  'Sud-Ovest': '🌅',
  'Nord-Ovest': '🌊',
  'Nord-Est': '🌿',
  'Est-Penisola': '🏜️',
  'Montagna-Centrale': '⛰️',
};

export const ZONES: Zone[] = [
  'Funchal',
  'Sud-Ovest',
  'Nord-Ovest',
  'Nord-Est',
  'Est-Penisola',
  'Montagna-Centrale',
];
