import { Routes } from '@angular/router';
import { adminGuard, authGuard, guestGuard } from './core/auth/auth.guards';
import { NAV } from './layout/nav-items';

const soon = () => import('./features/coming-soon/coming-soon.page').then((m) => m.ComingSoonPage);

/** Menu entries not built yet: one placeholder route each (replaced step by step). */
const placeholders: Routes = NAV.flatMap((s) => s.items)
  .filter((i) => !['/', '/products', '/categories'].includes(i.path))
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
      ...placeholders,
    ],
  },
  { path: '**', redirectTo: '' },
];
