# ATLAS ERP

> Un ERP inspiré d'Odoo, entièrement connecté, avec son mode d'emploi interactif en 3D intégré.
> Projet étudiant — BUT GEA (Gestion des Entreprises et des Administrations).

🚧 **Projet en cours de construction.** Phase 1 (socle) terminée : connexion par rôle, navigation, recherche Ctrl+K, mode sombre, utilisateurs et rôles, fiche société, numérotation, journal d'audit, notifications. Les modules métier arrivent aux phases suivantes ; ce README est complété à chaque phase.

## Pourquoi ce projet

En cours, nous avons utilisé l'ERP Odoo. Il est puissant mais difficile à prendre en main : il a fallu un mode d'emploi de plusieurs dizaines de pages. Atlas reprend les fonctions essentielles d'un ERP et met l'accent sur la facilité d'usage, avec le mode d'emploi **intégré au logiciel**.

## Ce qu'Atlas améliore par rapport à Odoo

| Problème constaté dans Odoo | Réponse d'Atlas |
|---|---|
| Manuel de plusieurs dizaines de pages, séparé du logiciel | **Atlas Academy** : visites guidées sur la vraie interface, carte 3D, aide sur chaque champ |
| Jargon technique (« picking », « move line »…) | Vocabulaire français simple + glossaire avec infobulles |
| On ne sait pas ce que va provoquer « Valider » | **Aperçu d'impact** avant chaque action importante |
| Liens entre documents peu lisibles | **Fil de vie** : frise et graphe cliquable des documents liés |
| Navigation profonde | Recherche universelle **Ctrl+K** + barre latérale à un niveau |
| Configuration lourde | Assistant de démarrage en 5 étapes + données de démo en un clic |
| Interface identique pour tous | Tableaux de bord par rôle |
| Erreurs peu compréhensibles | Messages clairs qui disent quoi faire |

## Modules

Tableau de bord · CRM · Ventes · Stock (avec entrepôt 3D) · Achats · Facturation · Comptabilité (PCG simplifié) · RH · Projets · Paramètres · Atlas Academy.

## Installation

Prérequis : Node.js 20.9 ou plus récent (22 LTS conseillé). Aucune base de données à installer : Atlas utilise SQLite (un simple fichier, `prisma/dev.db`).

```
npm install
npm run setup       # crée la base, applique les migrations, charge les données de démo
npm run dev         # http://localhost:3000
```

| Commande | Rôle |
|---|---|
| `npm run test` | tests unitaires des services (Vitest, base de test séparée) |
| `npm run test:e2e` | tests de bout en bout (Playwright, serveur et base dédiés). La première fois : `npx playwright install chromium` |
| `npm run check` | lint + vérification des types + tests unitaires |
| `npm run reset-demo` | efface la base et recharge les données de démonstration |

## Identifiants de démonstration

Société fictive : **Riviera Équipements SAS** (matériel de sport nautique et entretien, Côte d'Azur).
Un compte par rôle, mot de passe `demo1234` : `admin@atlas.demo`, `dirigeant@atlas.demo`, `commercial@atlas.demo`, `magasinier@atlas.demo`, `acheteur@atlas.demo`, `comptable@atlas.demo`, `rh@atlas.demo`, `projets@atlas.demo`.

## Mise en ligne (Vercel + Neon)

En local, Atlas utilise SQLite. En ligne, il bascule automatiquement sur PostgreSQL dès que la variable `DATABASE_URL` commence par `postgres://`.

1. Sur vercel.com : **Add New → Project**, importer le dépôt GitHub `atlas-erp`, puis **Deploy** (le premier déploiement échoue tant qu'il n'y a pas de base : c'est normal).
2. Dans le projet Vercel : **Storage → Create Database → Neon** (offre gratuite), le connecter au projet. Vercel ajoute `DATABASE_URL` tout seul.
3. **Deployments → ⋯ → Redeploy**. Le déploiement crée les tables et charge les données de démonstration.

Chaque envoi sur la branche `main` redéploie le site ; les données en ligne sont conservées.

## Raccourcis clavier

| Raccourci | Action |
|---|---|
| `Ctrl+K` (`⌘K` sur Mac) | recherche universelle : pages et actions |
| `Ctrl+S` | enregistrer le formulaire en cours |
| `N` | nouvel enregistrement (sur les listes) |

## Architecture (résumé)

`Interface React → Server Actions → services métier transactionnels → Prisma / SQLite`.
Chaque service publie des événements métier enregistrés en base ; ils alimentent le fil d'activité, les notifications, le Fil de vie des documents et la validation des tutoriels. Détails : [`docs/phase0/PLAN.md`](docs/phase0/PLAN.md).
