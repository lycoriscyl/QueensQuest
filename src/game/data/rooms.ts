import type { RoomNode } from '../types';

export const roomNodes: RoomNode[] = [
  { id: 'entry', name: 'Front Desk', x: 120, y: 360, type: 'lounge', locationTier: 1, links: ['soak-1', 'steam-1'] },
  { id: 'soak-1', name: 'Mineral Pool A', x: 260, y: 240, type: 'encounter', locationTier: 2, links: ['entry', 'tea-1', 'shop-west'] },
  { id: 'steam-1', name: 'Steam Hall I', x: 270, y: 470, type: 'encounter', locationTier: 2, links: ['entry', 'lounge-south', 'shop-west'] },
  { id: 'shop-west', name: 'Relaxation Spa', x: 430, y: 355, type: 'shop', locationTier: 3, links: ['soak-1', 'steam-1', 'tea-1', 'steam-2', 'atrium'] },
  { id: 'tea-1', name: 'Tea Atrium West', x: 470, y: 190, type: 'encounter', locationTier: 3, links: ['soak-1', 'shop-west', 'sky-1'] },
  { id: 'lounge-south', name: 'Quiet Lounge', x: 500, y: 560, type: 'lounge', locationTier: 2, links: ['steam-1', 'shop-west', 'steam-2'] },
  { id: 'steam-2', name: 'Steam Hall II', x: 630, y: 430, type: 'encounter', locationTier: 3, links: ['shop-west', 'lounge-south', 'atrium', 'soak-2'] },
  { id: 'atrium', name: 'Glass Atrium', x: 690, y: 290, type: 'encounter', locationTier: 4, links: ['shop-west', 'steam-2', 'tea-2', 'sky-1', 'shop-east'] },
  { id: 'sky-1', name: 'Sky Garden', x: 680, y: 120, type: 'encounter', locationTier: 4, links: ['tea-1', 'atrium', 'tea-2'] },
  { id: 'tea-2', name: 'Tea Atrium East', x: 860, y: 180, type: 'encounter', locationTier: 4, links: ['sky-1', 'atrium', 'shop-east'] },
  { id: 'soak-2', name: 'Mineral Pool B', x: 860, y: 430, type: 'encounter', locationTier: 5, links: ['steam-2', 'shop-east', 'sunset-suite'] },
  { id: 'shop-east', name: 'Spa Annex', x: 980, y: 300, type: 'shop', locationTier: 4, links: ['atrium', 'tea-2', 'soak-2', 'sunset-suite'] },
  { id: 'sunset-suite', name: 'Sunset Suite', x: 1080, y: 470, type: 'encounter', locationTier: 5, links: ['soak-2', 'shop-east', 'checkout'] },
  { id: 'checkout', name: 'Checkout Desk', x: 1170, y: 340, type: 'checkout', locationTier: 5, links: ['sunset-suite', 'shop-east'] },
];

export const roomById = new Map(roomNodes.map((node) => [node.id, node]));