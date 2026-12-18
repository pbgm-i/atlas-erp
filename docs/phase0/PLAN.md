# ATLAS ERP — Plan de la phase 0

> Statut : **proposition, en attente de validation**. Aucun code applicatif n'est écrit avant ton accord.
> Schéma Prisma proposé : [`schema.prisma`](./schema.prisma) (validé avec Prisma 7.10.1 et matérialisé dans une base SQLite de test : 65 modèles et 28 énumérations, aucune erreur).

## Sommaire

1. Versions retenues
2. Arborescence
3. Modèle de données : les choix structurants
4. Services métier et ce qu'ils font en transaction
5. Événements métier et abonnés
6. Schémas comptables générés automatiquement
7. Moteur de tutoriels (TourEngine)
8. Points à arbitrer avant la phase 1
9. Risques et versions réduites proposées

---

## 1. Versions retenues (vérifiées sur npm le 18/12/2026)

| Brique | Version | Remarque |
|---|---|---|
| Next.js | 16.5.x | App Router, Server Actions |
| React | 19.3.x | |
| TypeScript | 5.x, `strict: true` | aucun `any` (règle ESLint `no-explicit-any` en erreur) |
| Prisma | **7.10.1** (stable) | le tag npm `latest` pointe sur une 8.0 *release candidate* : je l'écarte. Prisma 7 n'a plus de moteur binaire Rust à télécharger, donc l'installation marche sur une machine vierge Windows/macOS sans accès réseau particulier |
| Pilote SQLite | `@prisma/adapter-better-sqlite3` | binaires précompilés Windows / macOS / Linux |
| Zod | 4.x | mêmes schémas client et serveur |
| Tailwind CSS | 4.x + shadcn/ui | |
| TanStack Table | dernière stable | |
| Recharts | 3.x | |
| three / R3F / drei | 0.187 / 9.x / 10.x | |
| Framer Motion | dernière stable | |
| @react-pdf/renderer | 4.x | |
| Vitest / Playwright | 5.x / 1.66 | |
| Police Inter | `@fontsource-variable/inter` | servie localement : pas d'appel à Google Fonts, l'appli marche hors ligne |

## 2. Arborescence

```
atlas-erp/
├── CLAUDE.md                     # règles du projet + état d'avancement
├── README.md
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed/                     # données de démo, créées EN APPELANT LES SERVICES
│       ├── index.ts
│       ├── 01-socle.ts           # société, utilisateurs, plan comptable, journaux, taxes
│       ├── 02-referentiels.ts    # tiers, articles, entrepôts, emplacements, employés
│       └── 03-historique.ts      # 6 mois de flux A→E joués via les services
├── prisma.config.ts
├── content/academy/              # SOURCE UNIQUE du contenu pédagogique (MDX)
│   ├── modules/                  # 1 fichier par module (crm.mdx, ventes.mdx…)
│   ├── tutorials/                # 1 fichier par tutoriel (métadonnées + étapes)
│   ├── quizzes/
│   └── glossary.mdx
├── scripts/
│   ├── setup.ts                  # migrate + seed
│   ├── reset-demo.ts
│   └── build-guide-pdf.ts        # guide imprimable depuis le même MDX
├── src/
│   ├── app/
│   │   ├── (auth)/login/
│   │   ├── (app)/                # layout : barre latérale, en-tête, Ctrl+K
│   │   │   ├── tableau-de-bord/
│   │   │   ├── crm/  ventes/  stock/  achats/  facturation/
│   │   │   ├── comptabilite/  rh/  projets/  parametres/
│   │   │   └── academy/
│   │   └── api/                  # uniquement : PDF, export CSV, flux d'événements (SSE) des tutoriels
│   ├── server/                   # ⚠ code serveur uniquement (`import "server-only"`)
│   │   ├── db.ts                 # client Prisma + adaptateur (seul endroit à changer pour PostgreSQL)
│   │   ├── auth/                 # session, hash bcrypt, matrice de permissions par rôle
│   │   ├── core/                 # sequence, audit, documentLink, money (TVA, arrondis), errors
│   │   ├── events/
│   │   │   ├── types.ts          # union typée de tous les événements
│   │   │   ├── bus.ts            # publish() dans la transaction + dispatch aux abonnés
│   │   │   └── subscribers/      # réappro auto, notifications, projet auto…
│   │   ├── services/             # TOUTE la logique métier (voir §4)
│   │   ├── queries/              # lectures pour les écrans (listes, KPI), sans effet de bord
│   │   └── actions/              # Server Actions : auth + validation Zod → service
│   ├── components/
│   │   ├── ui/                   # shadcn/ui
│   │   ├── layout/               # Sidebar, Header, CommandPalette
│   │   ├── data-table/           # TanStack Table générique (tri, filtres, vues, CSV)
│   │   ├── documents/            # FilDeVie, GrapheDocuments, ImpactPreviewDialog, Commentaires
│   │   ├── help/                 # HelpTip "?", GlossaryTerm, HelpPanel (F1)
│   │   └── three/                # scènes R3F (chargées en différé) + versions 2D de secours
│   ├── academy/                  # TourEngine, chargement MDX, quiz
│   ├── lib/                      # format FR (montants, dates), utilitaires purs
│   └── schemas/                  # schémas Zod partagés
└── tests/
    ├── unit/                     # Vitest : un fichier par service
    └── e2e/                      # Playwright : flux A→E + 2 tutoriels
```

**Règle de dépendance** (vérifiée par ESLint `no-restricted-imports`) :
`components → actions → services → db`. Un composant n'importe jamais `server/services` ni `server/db`.

## 3. Modèle de données : les choix structurants

- **Stock en partie double.** Chaque `StockMove` va d'un emplacement source vers un emplacement destination. Des emplacements virtuels (Fournisseurs, Clients, Ajustements) servent de contrepartie. Stock d'un bac = Σ entrées − Σ sorties. Analogie directe avec la comptabilité, facile à expliquer à l'oral.
- **`StockLevel` est un cache**, écrit seulement par `stockService` dans la transaction du mouvement ; la page Santé vérifie qu'il est égal à la somme des mouvements. Disponible = physique − réservations actives (`StockReservation`).
- **CUMP** : à chaque entrée, `nouveau CUMP = (stock × ancien CUMP + qté reçue × prix d'achat) / (stock + qté reçue)`. Les sorties sont valorisées au CUMP du moment, figé dans `StockMove.unitCostCents`.
- **Champs dérivés** suffixés `…Cache` (totaux des documents, quantités livrées / facturées, montant payé) : même règle que `StockLevel`, ils sont tous recontrôlés par la page Santé.
- **Comptes auxiliaires** : chaque client reçoit un compte `411…` et chaque fournisseur un `401…` à sa création (`Account.parentNumber = "411"`). Balance et bilan les regroupent sous le collectif.
- **Numérotation des factures** : la référence `FAC-…` est attribuée **à la comptabilisation**, pas à la création du brouillon, pour garantir une numérotation continue sans trou (obligation légale).
- **Lettrage** : table `Reconciliation` (code A, B, C…) qui regroupe des lignes d'écriture équilibrées sur un compte lettrable.
- **Paiements partiels** : `PaymentAllocation` relie un paiement à une ou plusieurs factures, factures fournisseur ou bulletins.
- **Rôles en base** (`UserRole`, plusieurs rôles possibles par utilisateur). La **matrice des permissions** est dans le code (`server/auth/permissions.ts`), lisible et testée.
- **Contenu Academy hors base** (MDX versionné) ; la base ne stocke que la progression, les quiz et les badges.
- Quantités en **unités entières**, durées en **minutes**, taux en **points de base** (2000 = 20 %).

## 4. Services métier

Chaque méthode d'écriture : vérifie la permission, valide (Zod), s'exécute dans **une seule `prisma.$transaction`**, écrit l'audit, crée les `DocumentLink`, publie les `DomainEvent`. Chaque action importante a sa jumelle `preview…()` qui exécute **la même fonction de calcul** en mode « plan » sans écrire (le service construit d'abord un plan d'opérations, puis l'aperçu l'affiche et l'action l'applique).

| Service | Méthodes principales |
|---|---|
| `authService` | login, logout, getSession, changePassword |
| `companyService` | updateCompany, completeOnboarding (assistant 5 étapes), resetDemo |
| `sequenceService` | next(code, date) — dans la transaction appelante |
| `partnerService` | create (+ compte 411/401 auto), update, archive |
| `crmService` | createLead, convertLeadToOpportunity, moveOpportunity (Kanban), markWon/markLost, createQuoteFromOpportunity, scheduleActivity, completeActivity |
| `productService` | create, update, archive, categories, taxes |
| `salesService` | createQuote, updateQuoteLines, sendQuote, **confirmQuote** (→ commande + réservation + BL + opportunité gagnée + projet si service), **cancelOrder** |
| `stockService` | reserve, releaseReservation, **validateDelivery** (totale/partielle + reliquat), **validateReceipt**, transfer, startInventory, **validateInventory**, recomputeAvgCost, getStock |
| `purchaseService` | createReplenishmentRequest, convertToPurchaseOrder (regroupe par fournisseur), confirmPO, cancelPO |
| `invoicingService` | createInvoiceFromOrder (qtés livrées − facturées), createInvoiceFromTimesheets, **postInvoice**, createCreditNote, **postCreditNote**, createSupplierInvoice (contrôle commandé/reçu/facturé), postSupplierInvoice, sendReminder |
| `paymentService` | **registerPayment** (allocation + écriture + lettrage auto), registerSalaryPayment |
| `accountingService` | postEntry (refuse tout déséquilibre), createManualEntry (OD), reverseEntry (extourne), reconcile / unreconcile, ledger, trialBalance, incomeStatement, balanceSheet |
| `vatService` | computeVat(période), postVatDeclaration |
| `hrService` | createEmployee, hourlyCost, requestLeave, **approveLeave** / refuseLeave, leaveBalance, isAbsent(date) |
| `payrollService` | generatePayslip, **postPayslip** (écriture de paie), postPayrun (tout le mois) |
| `projectService` | createFromOrder, createTask, moveTask, **logTime**, projectFinancials (budget / coût / facturé / marge) |
| `dashboardService` | KPI par rôle (lecture seule, calculés depuis les tables sources) |
| `searchService` | recherche Ctrl+K : enregistrements + pages + actions + articles d'aide |
| `notificationService` | notify, markRead |
| `collaborationService` | addComment (@mentions → notifications), attachments |
| `academyService` | startTutorial, checkStep (lit les DomainEvent de l'utilisateur), completeTutorial, submitQuiz, awardBadge |
| `healthService` | les 5 contrôles d'intégrité de la page Santé (+ contrôles des caches) |

## 5. Événements métier et abonnés

Liste typée (union TypeScript) : `partner.created`, `lead.created`, `lead.converted`, `opportunity.stage_changed`, `opportunity.won`, `quote.created`, `quote.sent`, `order.confirmed`, `order.cancelled`, `stock.reserved`, `stock.released`, `delivery.validated`, `receipt.validated`, `stock.below_threshold`, `inventory.validated`, `replenishment.created`, `purchase.confirmed`, `purchase.received`, `invoice.posted`, `invoice.reminded`, `credit_note.posted`, `supplier_invoice.posted`, `payment.registered`, `entry.posted`, `entry.reversed`, `vat.declared`, `leave.requested`, `leave.approved`, `leave.refused`, `payslip.posted`, `project.created`, `task.moved`, `timesheet.logged`, `comment.mentioned`, `tutorial.completed`.

Abonnés (exécutés **dans la même transaction** que l'émetteur, donc tout ou rien) :
- `stock.below_threshold` → demande de réappro automatique (sauf si une demande ouverte existe déjà) + notification aux acheteurs
- `order.confirmed` contenant un service → projet + tâches de base
- `leave.requested` → notification au manager ; `leave.approved` → notification à l'employé
- `invoice.posted`, `payment.registered`… → notifications et fil d'activité
- `comment.mentioned` → notification à la personne mentionnée

## 6. Écritures comptables automatiques

| Fait générateur | Journal | Débit | Crédit |
|---|---|---|---|
| Facture client (marchandises) | VE | 411 client (TTC) | 707 (HT), 44571 (TVA) |
| Facture client (services / heures) | VE | 411 client (TTC) | 706 (HT), 44571 (TVA) |
| Avoir client | VE | 707/706 (HT), 44571 (TVA) | 411 client (TTC) |
| Encaissement | BQ | 512 | 411 client — lettrage avec la facture |
| Facture fournisseur | AC | 607 (HT), 44566 (TVA) | 401 fournisseur (TTC) |
| Paiement fournisseur | BQ | 401 fournisseur | 512 |
| Réception (entrée en stock, au coût d'achat) | OD | 37 | 6037 |
| Livraison (sortie de stock, au CUMP) | OD | 6037 | 37 |
| Écart d'inventaire | OD | 37 ou 6037 | 6037 ou 37 |
| Bulletin de paie | OD | 641 (brut), 645 (patronales) | 421 (net), 431 (salariales + patronales) |
| Paiement des salaires | BQ | 421 | 512 |
| Déclaration de TVA | OD | 44571 | 44566, 44551 (TVA à décaisser) — ou 44567 si crédit |
| Annulation d'une écriture | même journal | écriture d'extourne (inverse exacte) | |

Comptes créés en plus de la liste du §4 du prompt : `37` (stocks de marchandises), `6037` (variation des stocks de marchandises), `44551` (TVA à décaisser), `44567` (crédit de TVA), `120`/`129` (résultat), utiles au bilan et à la TVA.

## 7. Moteur de tutoriels (TourEngine)

- Une étape = `{ id, route, target (data-tour), content, completeOn }`, définie dans les métadonnées MDX du tutoriel.
- `completeOn` : `{ event: "order.confirmed", where?: { … } }` **ou** `{ field: "data-tour", condition }`.
- Validation réelle : au démarrage d'une étape, le serveur mémorise `stepStartedAt`. Le client écoute un flux SSE (`/api/academy/events`) qui ne transmet que les `DomainEvent` de l'utilisateur connecté postérieurs à cette date. Le **serveur** confirme l'étape (`academyService.checkStep`) : impossible de la valider en trichant côté navigateur.
- « Me montrer » : anime un curseur fictif jusqu'à la cible puis appelle **la même Server Action** que le bouton réel. L'étape est donc validée par le vrai événement.

## 8. Points à arbitrer avant la phase 1

Voir la fin du message de phase 0. Mes recommandations par défaut sont indiquées.

## 9. Risques et versions réduites proposées (règle 5 du prompt)

| Fonctionnalité | Risque | Version que je propose si besoin |
|---|---|---|
| « Me montrer » (curseur animé) | fragile sur des formulaires longs | complet sur les étapes « clic » ; pour les étapes de saisie, pré-remplit le champ et surligne le bouton |
| Responsive téléphone | 3D et Kanban peu adaptés | tablette complète ; téléphone en consultation (listes, fiches, tableau de bord) |
| Entrepôt 3D | volume de bacs | instanciation (`InstancedMesh`), un seul draw call par type de bac |
| Recherche Ctrl+K | pas de moteur plein texte en SQLite via Prisma | recherche par `contains` sur les champs utiles + index du contenu MDX en mémoire |
| Bilan / compte de résultat | « simplifiés » | regroupement par classe et sous-classe PCG, sans liasse fiscale |
| Paie | cotisations réelles très complexes | 2 taux forfaitaires paramétrables (salarial, patronal), comme demandé |
