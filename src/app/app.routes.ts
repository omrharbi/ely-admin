import { Routes } from '@angular/router';
import { adminGuard, authGuard, guestGuard } from './core/auth/auth.guards';
import { NAV } from './layout/nav-items';

const soon = () => import('./features/coming-soon/coming-soon.page').then((m) => m.ComingSoonPage);

/** Menu entries not built yet: one placeholder route each (replaced step by step). */
const placeholders: Routes = NAV.flatMap((s) => s.items)
  .filter(
    (i) =>
      !['/', '/products', '/categories', '/stock', '/movements', '/locations', '/orders'].includes(
        i.path,
      ),
  )
  .map((i) => ({
    path: i.path.slice(1),
    title: `${i.label} · ELY`,
    data: { heading: i.label },
    canActivate: i.adminOnly ? [adminGuard] : [],
    loadComponent: soon,
  }));

export const routes: Routes = [
  {
    path: 'login',
    title: 'Connexion · ELY',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login/login.page').then((m) => m.LoginPage),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/shell').then((m) => m.Shell),
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Tableau de bord · ELY',
        data: { heading: 'Tableau de bord' },
        loadComponent: () =>
          import('./features/dashboard/dashboard.page').then((m) => m.DashboardPage),
      },
      {
        path: 'products',
        title: 'Articles · ELY',
        data: { heading: 'Articles' },
        loadComponent: () =>
          import('./features/catalog/product-list.page').then((m) => m.ProductListPage),
      },
      {
        path: 'products/new',
        title: 'Nouvel article · ELY',
        data: { heading: 'Articles' },
        loadComponent: () =>
          import('./features/catalog/product-form.page').then((m) => m.ProductFormPage),
      },
      {
        path: 'products/:id',
        title: 'Article · ELY',
        data: { heading: 'Articles' },
        loadComponent: () =>
          import('./features/catalog/product-form.page').then((m) => m.ProductFormPage),
      },
      {
        path: 'categories',
        title: 'Catégories · ELY',
        data: { heading: 'Catégories' },
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./features/catalog/categories.page').then((m) => m.CategoriesPage),
      },
      {
        path: 'stock',
        title: 'Stock · ELY',
        data: { heading: 'Stock' },
        loadComponent: () =>
          import('./features/stock/stock-list.page').then((m) => m.StockListPage),
      },
      {
        path: 'movements',
        title: 'Mouvements · ELY',
        data: { heading: 'Mouvements' },
        loadComponent: () => import('./features/stock/movements.page').then((m) => m.MovementsPage),
      },
      {
        path: 'locations',
        title: 'Garages · ELY',
        data: { heading: 'Garages' },
        canActivate: [adminGuard],
        loadComponent: () => import('./features/stock/locations.page').then((m) => m.LocationsPage),
      },
      {
        path: 'orders',
        title: 'Commandes · ELY',
        data: { heading: 'Commandes' },
        loadComponent: () =>
          import('./features/orders/order-list.page').then((m) => m.OrderListPage),
      },
      {
        path: 'orders/new',
        title: 'Nouvelle vente · ELY',
        data: { heading: 'Commandes' },
        loadComponent: () => import('./features/orders/new-sale.page').then((m) => m.NewSalePage),
      },
      {
        path: 'orders/:id',
        title: 'Commande · ELY',
        data: { heading: 'Commandes' },
        loadComponent: () =>
          import('./features/orders/order-detail.page').then((m) => m.OrderDetailPage),
      },
      {
        path: 'customers',
        title: 'Clients · ELY',
        data: { heading: 'Clients' },
        loadComponent: () =>
          import('./features/customers/customer-list.page').then((m) => m.CustomerListPage),
      },
      {
        path: 'customers/:id',
        title: 'Client · ELY',
        data: { heading: 'Clients' },
        loadComponent: () =>
          import('./features/customers/customer-detail.page').then((m) => m.CustomerDetailPage),
      },
      {
        path: 'credit',
        title: 'Crédit · ELY',
        data: { heading: 'Crédit clients' },
        loadComponent: () => import('./features/customers/credit.page').then((m) => m.CreditPage),
      },
      ...placeholders,
    ],
  },
  { path: '**', redirectTo: '' },
];
