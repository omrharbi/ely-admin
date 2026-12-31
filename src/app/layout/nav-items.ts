import { IconName } from '../shared/icon/icons';

export interface NavItem {
  label: string;
  path: string;
  icon: IconName;
  adminOnly?: boolean;
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

/** The side menu. adminOnly items are hidden for a SELLER (and their routes are guarded). */
export const NAV: NavSection[] = [
  {
    title: 'Ventes',
    items: [
      { label: 'Tableau de bord', path: '/', icon: 'home' },
      { label: 'Commandes', path: '/orders', icon: 'receipt' },
      { label: 'Clients', path: '/customers', icon: 'users' },
      { label: 'Crédit', path: '/credit', icon: 'wallet' },
    ],
  },
  {
    title: 'Stock',
    items: [
      { label: 'Articles', path: '/products', icon: 'package' },
      { label: 'Catégories', path: '/categories', icon: 'tag', adminOnly: true },
      { label: 'Stock', path: '/stock', icon: 'boxes' },
      { label: 'Mouvements', path: '/movements', icon: 'arrows' },
      { label: 'Garages', path: '/locations', icon: 'home', adminOnly: true },
      { label: 'Fournisseurs', path: '/suppliers', icon: 'truck', adminOnly: true },
    ],
  },
  {
    title: 'Administration',
    items: [
      { label: 'Statistiques', path: '/stats', icon: 'chart', adminOnly: true },
      { label: 'Utilisateurs', path: '/users', icon: 'userCog', adminOnly: true },
      { label: 'Paramètres', path: '/settings', icon: 'settings', adminOnly: true },
      { label: 'Archive', path: '/archive', icon: 'archive', adminOnly: true },
    ],
  },
];
