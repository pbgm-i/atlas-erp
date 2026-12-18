# CLAUDE.md — Règles du projet ATLAS ERP

Projet étudiant BUT GEA : un ERP inspiré d'Odoo, plus simple à prendre en main, avec son mode d'emploi intégré (Atlas Academy, interactif et en 3D).
Spécification complète : `PROMPT_ATLAS_ERP.md` (fournie par l'utilisateur). Plan détaillé : `docs/phase0/PLAN.md`.

## Les deux règles qui passent avant tout

1. **Tout est connecté** : une action a des conséquences exactes dans tous les modules concernés ; aucune donnée saisie deux fois.
2. **Tout est fonctionnel** : aucun faux bouton, aucune page « en construction », aucune donnée codée en dur dans l'UI.
   Entre ajouter une fonctionnalité et rendre une existante réellement fonctionnelle, **choisir la seconde**.

## Stack (ne pas changer sans accord)

Next.js 16 (App Router, Server Actions) · TypeScript strict, pas de `any` · Prisma 7 + SQLite en local (adaptateur better-sqlite3) / PostgreSQL en ligne (adaptateur pg) · Zod 4 · Tailwind 4 + shadcn/ui + Lucide · react-hook-form · TanStack Table · Recharts · React Three Fiber + drei · Framer Motion · @react-pdf/renderer · Vitest + Playwright · ESLint + Prettier.

## Architecture (à respecter strictement)

- Chaîne d'appel : `composant → Server Action (src/server/actions) → service (src/server/services) → Prisma`.
  **Aucune logique métier dans les composants.** Un composant n'importe jamais `server/services` ni `server/db`.
- **Une seule source de vérité** : stock calculé depuis les mouvements, CA depuis les factures, solde client depuis les écritures 411.
- Les champs suffixés `…Cache` (et la table `StockLevel`) sont **dérivés** : écrits uniquement par le service propriétaire, dans la même transaction que l'opération source, et recontrôlés par la page Santé.
- Toute action multi-modules = **un service, une `prisma.$transaction`**. Si une étape échoue, rien n'est écrit.
- Chaque service écrit : `AuditLog`, `DocumentLink`, `DomainEvent` (types dans `src/server/events/types.ts`). Les abonnés s'exécutent dans la même transaction.
- **Aperçu d'impact** : chaque action importante a sa fonction `preview…()` qui réutilise **le même calcul** que l'action (plan d'opérations), sans écrire.
- Documents comptabilisés : **jamais supprimés**. Annulation par avoir ou écriture d'extourne. Toute écriture doit être équilibrée, sinon la transaction échoue.
- Références lisibles via `Sequence` : `DEV, CMD, BL, FAC, AVO, BCF, REC, PAI, ECR, PRJ, DRA, INV, FFO, BUL, TVA` + `-AAAA-NNNN`. Le numéro `FAC` est attribué à la comptabilisation.
- Base choisie automatiquement selon `DATABASE_URL` (`prisma/database-target.ts`) : SQLite en local (par défaut), PostgreSQL si l'URL commence par `postgres://` (déploiement Vercel + Neon). Le schéma de référence reste `prisma/schema.prisma` ; la variante PostgreSQL est générée (`prisma/postgres/`, non versionnée). En ligne, la structure est appliquée par `prisma db push` (pas de migrations) : éviter les changements destructifs de schéma sans prévenir.

## Conventions

- Montants en **centimes (Int)**, quantités en unités entières, durées en minutes, taux en points de base (2000 = 20 %).
- 100 % français dans l'UI : montants `1 234,56 €`, dates `JJ/MM/AAAA`. Vocabulaire simple (pas de « picking », « move line »…).
- Messages d'erreur en français clair, qui disent **quoi faire** (classe `BusinessError` avec `hint`).
- Code **commenté en français** sur les parties métier (comptabilité, CUMP, flux).
- Éléments ciblés par les tutoriels : attribut `data-tour="…"`.
- Contenu pédagogique uniquement dans `content/academy/` (MDX), source unique pour carte 3D, tutoriels, aide, Ctrl+K et guide PDF.
- Commits petits et clairs, **en français**.

## Commandes

```
npm install
npm run setup       # migrations + données de démo
npm run dev         # http://localhost:3000
npm run test        # Vitest
npm run test:e2e    # Playwright
npm run check       # lint + types + tests : doit passer avant chaque fin de phase
npm run reset-demo
```

## Repères techniques (phase 1)

- Écriture métier : `runInTransaction(ctx, async (uow) => …)` (`src/server/core/uow.ts`). `uow.emit` / `uow.audit` / `uow.link` / `uow.nextRef`.
- Nouvel événement : l'ajouter dans `src/server/events/types.ts` (charge utile + libellé) ; abonnés dans `src/server/events/subscribers/index.ts`.
- Server Action : `runAction((ctx) => service(ctx, input), { revalidate, message })` (`src/server/actions/run-action.ts`) → renvoie `ActionResult`.
- Permissions : matrice dans `src/lib/permissions.ts` ; vérifiée côté serveur par `assertCan` (services) et `requirePermission` (pages).
- Navigation : `src/lib/navigation.ts`. Passer `available: true` quand un module est réellement construit (jamais de page vide).
- Composants UI style shadcn écrits à la main dans `src/components/ui` (le registre shadcn n'est pas joignable depuis l'environnement cloud).
- ESLint interdit aux composants d'importer services / base / requêtes (sauf `import type`).
- Scripts hors Next.js : `node --conditions=react-server --import tsx …` (à cause de `server-only`).
- Tests : Vitest sur `tests/.tmp/test.db` (vidée avant chaque test) ; Playwright sur un serveur dédié (port 3100, `tests/.tmp/e2e.db`, dossier `.next-e2e`). Chromium : `npx playwright install chromium` ou variable `PLAYWRIGHT_CHROMIUM_EXECUTABLE`.
- Prisma refuse `migrate reset` lancé par un agent IA : ne pas contourner. `npm run reset-demo` est à lancer par l'utilisateur ; les tests suppriment seulement leurs fichiers de base jetables.

## Déploiement en ligne

Vercel (projet importé depuis GitHub `pbgm-i/atlas-erp`) + base Neon. `vercel.json` lance `npm run vercel-build` = `scripts/setup.ts` (structure + données de démo si la base est vide) puis `next build`. Chaque push sur `main` redéploie. Les données en ligne sont conservées entre deux déploiements.

## Méthode de travail

- Phase par phase (voir le tableau §11 de la spécification). En fin de phase : `npm run check`, corrections, commit, résumé court.
- Ne pas passer à la phase suivante si quelque chose est cassé.
- Consigne ambiguë ou contradictoire → **demander** à l'utilisateur. Fonctionnalité trop lourde → proposer une version réduite mais réellement fonctionnelle.
- Tenir ce fichier à jour (section « État d'avancement »).

## État d'avancement

| Phase | Statut |
|---|---|
| 0. Plan | ✅ validé (`docs/phase0/`) |
| 1. Socle | ✅ terminé : auth + rôles, layout, Ctrl+K (pages + actions), mode sombre, séquences, bus d'événements, audit, DocumentLink, notifications, paramètres (société, utilisateurs, séquences, audit), profil |
| 2. Tiers, catalogue, CRM, ventes | à faire |
| 3. Stock & achats | à faire |
| 4. Facturation & comptabilité | à faire |
| 5. RH & projets | à faire |
| 6. Tableaux de bord & recherche | à faire |
| 7. Atlas Academy | à faire |
| 8. 3D | à faire |
| 9. Données de démo & finitions | à faire |
| 10. Recette finale | à faire |
