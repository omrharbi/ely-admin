# ELY Admin

Espace de gestion (stock, ventes, crédit, factures) du backend [`ely-ecom`](https://github.com/omrharbi/ely-ecom).
Angular 22, composants standalone, signals.

## Démarrer

```bash
npm install
npm start            # http://localhost:4200
```

Le backend doit tourner sur `http://localhost:8080` : en développement, `proxy.conf.json` lui envoie
tous les appels `/api` (pas de CORS à régler).

```bash
npm test             # tests (Vitest)
npm run build        # version de production dans dist/ely-admin/browser
```

En production, `src/environments/environment.ts` → `apiUrl` : adresse du backend
(`''` si l'admin et l'API sont servis sur le même domaine). Le nom affiché (`brand`) se change au même
endroit pour un autre client.

## Organisation

```
src/
  styles/            design tokens (clair « Atelier », sombre « Night shift »), base, composants communs
  app/
    core/auth/       session, connexion, guards (connecté, invité, admin)
    core/http/       URL de l'API, token dans les appels, messages d'erreur en français
    core/theme/      mode clair / sombre
    layout/          cadre : menu latéral (nav-items.ts), barre du haut
    shared/icon/     icônes SVG
    features/        une page par dossier (login, dashboard, ...)
```

Rôles : un **vendeur** ne voit pas Fournisseurs, Statistiques, Utilisateurs et Paramètres
(menu masqué et routes protégées) ; le backend refuse de toute façon ces appels.
