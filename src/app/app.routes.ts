import { Routes } from '@angular/router';
import { adminGuard, authGuard, guestGuard } from './core/auth/auth.guards';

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
      {
        path: 'suppliers',
        title: 'Fournisseurs · ELY',
        data: { heading: 'Fournisseurs' },
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./features/suppliers/suppliers.page').then((m) => m.SuppliersPage),
      },
      {
        path: 'users',
        title: 'Utilisateurs · ELY',
        data: { heading: 'Utilisateurs' },
        canActivate: [adminGuard],
        loadComponent: () => import('./features/users/users.page').then((m) => m.UsersPage),
      },
      {
        path: 'settings',
        title: 'Paramètres · ELY',
        data: { heading: 'Paramètres' },
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./features/settings/settings.page').then((m) => m.SettingsPage),
      },
      {
        path: 'account',
        title: 'Mon compte · ELY',
        data: { heading: 'Mon compte' },
        loadComponent: () => import('./features/account/account.page').then((m) => m.AccountPage),
      },
      {
        path: 'archive',
        title: 'Archive · ELY',
        data: { heading: 'Archive' },
        canActivate: [adminGuard],
        loadComponent: () => import('./features/archive/archive.page').then((m) => m.ArchivePage),
      },
      {
        path: 'stats',
        title: 'Statistiques · ELY',
        data: { heading: 'Statistiques' },
        canActivate: [adminGuard],
        loadComponent: () => import('./features/stats/stats.page').then((m) => m.StatsPage),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
