# PROMPT CLAUDE CODE — ATLAS ERP
### Un ERP inspiré d'Odoo, entièrement connecté, avec un mode d'emploi interactif en 3D intégré

> **Comment utiliser ce fichier :** place-le à la racine d'un dossier vide, ouvre Claude Code dans ce dossier, et écris :
> *« Lis PROMPT_ATLAS_ERP.md en entier, puis exécute-le phase par phase. Commence par me montrer ton plan. »*

---

## 0. TON RÔLE

Tu es une équipe complète à toi seul : architecte logiciel senior, développeur full-stack TypeScript, designer produit spécialisé en logiciels de gestion, et expert métier en gestion d'entreprise (comptabilité française, gestion commerciale, logistique, RH).

Tu vas construire **ATLAS ERP**, un projet étudiant de BUT GEA (Gestion des Entreprises et des Administrations). Le projet part d'un constat : en cours, nous avons utilisé l'ERP **Odoo**. Il est puissant, mais **très difficile à prendre en main** : il a fallu un mode d'emploi de plusieurs dizaines de pages pour s'en servir. Notre mission : **refaire un ERP en l'améliorant nettement**, surtout sur la facilité d'usage, et **intégrer le mode d'emploi directement dans le logiciel**, sous forme interactive, professionnelle et avec de la 3D.

**Les deux exigences les plus importantes, qui passent avant tout le reste :**
1. **Tout est connecté.** Une action dans un module a des conséquences visibles et exactes dans tous les autres modules concernés. Aucune donnée n'est saisie deux fois.
2. **Tout est fonctionnel.** Aucun faux bouton, aucune page « en construction », aucune donnée codée en dur dans l'interface. Chaque bouton visible fait réellement quelque chose et écrit en base de données.

Si tu dois choisir entre ajouter une fonctionnalité et rendre une fonctionnalité existante réellement fonctionnelle et connectée, **choisis toujours la seconde**.

---

## 1. LES PROBLÈMES D'ODOO QU'ATLAS DOIT RÉGLER

Chaque amélioration ci-dessous doit être visible dans le produit final (on la présentera à l'oral).

| Problème constaté dans Odoo | Réponse d'Atlas |
|---|---|
| Manuel de plusieurs dizaines de pages, séparé du logiciel | **Atlas Academy** : le mode d'emploi est *dans* le logiciel (visites guidées, tutoriels qui se déroulent sur la vraie interface, carte 3D, aide sur chaque champ) |
| Jargon technique (« picking », « move line », « journal items »…) | Vocabulaire français simple partout + **glossaire** intégré, avec infobulle au survol des termes métier |
| On ne sait pas ce que va provoquer un clic sur « Valider » | **Aperçu d'impact** : avant chaque action importante, une fenêtre liste les conséquences exactes (« Va réserver 12 unités, créer le bon de livraison BL-0042, mettre à jour le prévisionnel ») |
| Liens entre documents peu lisibles (petits boutons en haut des fiches) | **Fil de vie** : sur chaque document, une frise chronologique et un **graphe des documents liés** (devis → commande → livraison → facture → paiement → écriture comptable), tous cliquables |
| Navigation profonde, menus imbriqués | **Recherche universelle Ctrl+K** (enregistrements, pages, actions, articles d'aide) + barre latérale à un seul niveau |
| Configuration lourde avant de pouvoir travailler | **Assistant de démarrage** en 5 étapes + données de démonstration chargeables en un clic |
| Interface identique pour tout le monde | **Tableaux de bord par rôle** (dirigeant, commercial, magasinier, comptable, RH) |
| Erreurs peu compréhensibles | Messages d'erreur en français clair, qui disent **quoi faire** pour corriger |

---

## 2. STACK TECHNIQUE IMPOSÉE

Ne change pas de stack sans me demander.

- **Framework :** Next.js (App Router, dernière version stable) + **TypeScript strict** (`"strict": true`, pas de `any`)
- **Base de données :** **SQLite** via **Prisma** (zéro installation pour le correcteur ; doit pouvoir passer à PostgreSQL en changeant seulement le `provider`)
- **Logique métier :** couche de services côté serveur (`/src/server/services`), appelée par des **Server Actions** Next.js. **Aucune logique métier dans les composants React.**
- **Validation :** Zod (mêmes schémas côté formulaire et côté serveur)
- **UI :** Tailwind CSS + shadcn/ui + icônes Lucide
- **Formulaires :** react-hook-form + Zod
- **Tableaux :** TanStack Table (tri, filtres, pagination, colonnes masquables, export CSV)
- **Graphiques :** Recharts
- **3D :** **Three.js via React Three Fiber** + `@react-three/drei` (+ `@react-three/postprocessing` avec parcimonie)
- **Animations 2D :** Framer Motion
- **Visites guidées :** moteur maison (voir §7.3), pas de librairie qui ne fait que surligner sans vérifier les actions
- **PDF :** `@react-pdf/renderer` (factures, bons de livraison, guide imprimable)
- **Authentification :** connexion simple email + mot de passe (hash bcrypt), session en cookie httpOnly, rôles en base
- **Tests :** Vitest (services métier) + Playwright (parcours de bout en bout)
- **Qualité :** ESLint + Prettier ; `npm run check` lance lint + types + tests

**Commandes qui doivent fonctionner sur une machine vierge (Windows et macOS) :**
```
npm install
npm run setup     # crée la base, applique les migrations, charge les données de démo
npm run dev       # lance l'appli sur http://localhost:3000
npm run test      # tests unitaires
npm run test:e2e  # tests Playwright
npm run reset-demo  # remet les données de démo à zéro
```

---

## 3. ARCHITECTURE : COMMENT « TOUT EST CONNECTÉ »

C'est le cœur du projet. Respecte exactement ces règles.

### 3.1 Une seule source de vérité
- Chaque information existe **à un seul endroit** en base. Exemples : le stock d'un article n'est **jamais** stocké comme un nombre modifiable à la main ; il est **calculé** à partir des mouvements de stock (ou mis à jour uniquement par le service de stock, dans la même transaction que le mouvement).
- Le chiffre d'affaires du tableau de bord est **calculé** depuis les factures, jamais saisi.
- Le solde d'un client est **calculé** depuis ses écritures comptables.

### 3.2 Services métier transactionnels
- Toute action qui touche plusieurs modules passe par **un seul service** qui exécute tout dans **une transaction Prisma** (`prisma.$transaction`). Si une étape échoue, **rien** n'est enregistré.
- Exemple : `salesService.confirmOrder(orderId)` doit, dans la même transaction : passer la commande à « Confirmée », réserver le stock, créer le bon de livraison, créer l'événement, mettre à jour les indicateurs.

### 3.3 Bus d'événements métier (Domain Events)
- Chaque service publie des événements typés : `order.confirmed`, `delivery.validated`, `invoice.posted`, `payment.registered`, `stock.below_threshold`, `purchase.received`, `timesheet.logged`, `leave.approved`, etc.
- Ces événements sont **enregistrés en base** (table `DomainEvent`) : ils alimentent le fil d'activité, les notifications, le Fil de vie des documents **et la validation des tutoriels** d'Atlas Academy (§7.3).
- Des abonnés (`/src/server/events/subscribers`) réagissent : ex. `stock.below_threshold` → création automatique d'une **demande de réapprovisionnement**.

### 3.4 Liens entre documents
- Une table générique `DocumentLink { fromType, fromId, toType, toId, relation }` enregistre chaque lien (ex. Commande → Livraison « a généré »). Elle sert au **graphe des documents liés**.
- Chaque document a une **référence lisible** et unique avec séquence par type : `DEV-2027-0001`, `CMD-…`, `BL-…`, `FAC-…`, `AVO-…`, `BCF-…` (commande fournisseur), `REC-…`, `PAI-…`, `ECR-…`, `PRJ-…`.

### 3.5 Aperçu d'impact
- Chaque action importante a une fonction `preview…()` qui calcule **sans rien écrire** la liste des conséquences, affichée dans une fenêtre de confirmation. L'action réelle et l'aperçu utilisent **la même logique** (pas de texte écrit à la main qui pourrait mentir).

### 3.6 Journal d'audit
- Toute création, modification ou suppression est tracée (`AuditLog` : qui, quand, quoi, valeurs avant/après).
- Les documents validés (facture comptabilisée, écriture) **ne peuvent plus être supprimés** : on les annule par un avoir ou une écriture d'extourne, comme en vraie comptabilité.

---

## 4. MODÈLE DE DONNÉES (PRISMA)

Crée au minimum les modèles suivants, avec leurs relations, index et contraintes. Utilise des montants en **centimes (Int)** pour éviter les erreurs d'arrondi. Quantités en Decimal ou Int selon l'unité.

**Socle**
- `Company` (raison sociale, SIRET, adresse, TVA intracom, devise EUR, logo, exercice comptable)
- `User` (nom, email, hash mot de passe, rôle(s), lien `Employee` optionnel, progression Academy)
- `Role` / permissions : `ADMIN`, `DIRIGEANT`, `COMMERCIAL`, `MAGASINIER`, `ACHETEUR`, `COMPTABLE`, `RH`, `CHEF_PROJET`
- `Sequence` (préfixe, année, prochain numéro)
- `DomainEvent`, `AuditLog`, `DocumentLink`, `Notification`, `Attachment`, `Comment` (commentaires et @mentions sur n'importe quel document)

**Tiers**
- `Partner` (type : client / fournisseur / les deux ; particulier ou entreprise ; contacts, adresses, conditions de paiement, compte comptable 411xxx ou 401xxx généré automatiquement)
- `Contact`

**CRM**
- `Lead` (source, statut, score), `Opportunity` (étape de pipeline, montant estimé, probabilité, date de clôture prévue, commercial), `Activity` (appel, email, rendez-vous, tâche, échéance, lien vers n'importe quel document)

**Catalogue**
- `Product` (référence, nom, type : stockable / consommable / service, unité, prix de vente HT, coût, taux de TVA, catégorie, seuil de réapprovisionnement, quantité de réappro, fournisseur principal, délai fournisseur)
- `ProductCategory`, `TaxRate` (20 %, 10 %, 5,5 %, 0 %)

**Ventes**
- `Quote` + `QuoteLine` → `SalesOrder` + `SalesOrderLine` (statuts : brouillon, envoyé, confirmé, livré partiellement, livré, facturé, annulé)

**Stock**
- `Warehouse`, `Location` (allée, étagère, niveau → coordonnées x/y/z pour la vue 3D), `StockMove` (entrée, sortie, transfert, ajustement ; quantité, coût unitaire, document d'origine), `StockLevel` (vue calculée par article et emplacement), `Delivery` + lignes, `Receipt` + lignes, `InventoryCount`
- Valorisation au **CUMP** (coût unitaire moyen pondéré), recalculé à chaque entrée

**Achats**
- `ReplenishmentRequest` (créée automatiquement ou manuellement), `PurchaseOrder` + lignes, lien vers `Receipt` et `SupplierInvoice`

**Facturation & Comptabilité (plan comptable français simplifié, PCG)**
- `Invoice` (client) + lignes, `CreditNote` (avoir), `SupplierInvoice` + lignes, `Payment` (encaissement / décaissement, mode, rapprochement)
- `Account` (plan comptable), `Journal` (VE ventes, AC achats, BQ banque, OD opérations diverses), `JournalEntry` + `JournalEntryLine` (débit, crédit, compte, tiers, lettrage)
- **Contrainte stricte :** toute écriture doit être **équilibrée** (somme des débits = somme des crédits), sinon la transaction échoue.
- Comptes minimum à créer : 101 Capital, 31/37 Stocks, 401 Fournisseurs, 411 Clients, 421 Personnel – rémunérations dues, 431 Sécurité sociale, 44566 TVA déductible, 44571 TVA collectée, 512 Banque, 530 Caisse, 601/607 Achats, 603 Variation de stocks, 641 Rémunérations, 645 Charges sociales, 706 Prestations de services, 707 Ventes de marchandises

**RH**
- `Employee` (poste, service, manager, date d'entrée, contrat, salaire brut mensuel, coût horaire calculé), `Department`, `LeaveRequest` (congés : type, dates, statut, solde), `Payslip` simplifié (brut, cotisations forfaitaires paramétrables, net, coût employeur → génère l'écriture de paie)

**Projets**
- `Project` (client, commande d'origine, budget, statut), `Task` (Kanban, assigné, estimation, échéance), `Timesheet` (employé, tâche, durée, facturable oui/non)

---

## 5. MODULES ET FONCTIONNALITÉS

Chaque module a : une **liste** (tableau filtrable, recherche, vues enregistrées, export CSV), une **fiche** (formulaire clair en sections, Fil de vie, commentaires, pièces jointes), un **Kanban** quand c'est pertinent, et un **mini tableau de bord**.

1. **Tableau de bord** — indicateurs en direct par rôle : CA du mois, marge, commandes à livrer, factures en retard, trésorerie, stock sous le seuil, pipeline commercial pondéré, congés à valider, heures saisies. Chaque indicateur est **cliquable** et ouvre la liste filtrée correspondante.
2. **CRM** — pipeline Kanban (glisser-déposer entre étapes), conversion piste → opportunité → **devis en un clic** (le client et les infos sont repris automatiquement), activités planifiées avec rappels.
3. **Ventes** — devis avec lignes, remises, TVA automatique, PDF ; confirmation → commande ; suivi de livraison et de facturation ligne par ligne.
4. **Stock** — emplacements, mouvements, livraisons (validation totale ou partielle avec reliquat), réceptions, inventaire avec écarts, valorisation CUMP, **vue Entrepôt 3D** (§7.5).
5. **Achats** — demandes de réapprovisionnement (auto ou manuelles), conversion en commande fournisseur, réception, facture fournisseur avec contrôle quantité commandée / reçue / facturée.
6. **Facturation** — factures clients depuis les commandes (sur quantités livrées), avoirs, encaissements, relances des impayés, PDF conforme aux mentions obligatoires françaises (n° SIRET, TVA, échéance, pénalités de retard, indemnité forfaitaire de 40 €).
7. **Comptabilité** — écritures générées **automatiquement** par les autres modules (aucune ressaisie), saisie manuelle en OD possible, grand livre, balance, journaux, lettrage clients / fournisseurs, **compte de résultat et bilan simplifiés** calculés, déclaration de TVA (collectée – déductible).
8. **RH** — fiches employés, organigramme, demandes de congé (employé → manager → validation), soldes, bulletins simplifiés qui génèrent l'écriture de paie.
9. **Projets** — projets créés depuis une commande de service, tâches Kanban, feuilles de temps, suivi budget vs réalisé (coût = heures × coût horaire de l'employé), **facturation des heures** facturables.
10. **Paramètres** — société, utilisateurs et rôles, taxes, séquences, plan comptable, entrepôts, catégories, réinitialisation des données de démo.

---

## 6. FLUX MÉTIERS TRANSVERSES (À IMPLÉMENTER ET TESTER EN PRIORITÉ)

Chaque flux doit fonctionner de bout en bout, être couvert par un test Playwright, et être visible dans le Fil de vie.

**Flux A — Du prospect à l'encaissement**
1. Piste créée dans le CRM → convertie en opportunité
2. Devis généré depuis l'opportunité (client repris automatiquement)
3. Devis confirmé → commande `CMD` → **stock réservé** → bon de livraison `BL` créé → opportunité passée à « Gagnée »
4. Livraison validée → `StockMove` de sortie → stock physique diminué → écriture de variation de stock
5. Facture créée depuis la commande (quantités livrées) → comptabilisée → écriture : **411 au débit (TTC) / 707 au crédit (HT) / 44571 au crédit (TVA)**
6. Paiement enregistré → écriture **512 débit / 411 crédit** → facture lettrée et passée à « Payée »
7. Tableau de bord : CA, trésorerie et créances mis à jour **immédiatement**

**Flux B — Réapprovisionnement automatique**
1. Une livraison fait passer un article sous son seuil → événement `stock.below_threshold`
2. Demande de réapprovisionnement créée automatiquement (fournisseur principal, quantité de réappro) + notification à l'acheteur
3. Conversion en commande fournisseur `BCF` → réception `REC` (totale ou partielle) → stock augmenté → **CUMP recalculé**
4. Facture fournisseur → écriture **607 + 44566 au débit / 401 au crédit** → paiement → **401 débit / 512 crédit**

**Flux C — Prestation de service et projet**
1. Commande contenant un article de type « service » → **projet créé automatiquement** avec les tâches de base
2. Les employés saisissent leurs heures → coût du projet mis à jour (coût horaire RH)
3. Les heures facturables sont facturées → écriture 411 / 706 / 44571 → marge du projet calculée

**Flux D — RH et comptabilité**
1. Demande de congé → validation du manager → solde mis à jour → l'employé apparaît « absent » dans les projets et le planning
2. Bulletin du mois → écriture **641 + 645 au débit / 421 + 431 au crédit** → paiement des salaires 421 / 512

**Flux E — Annulations propres**
- Annulation d'une commande confirmée → réservation libérée, BL annulé
- Avoir sur facture → écriture inverse, solde client corrigé
- Interdiction claire (avec message expliquant quoi faire) de supprimer un document comptabilisé

---

## 7. ATLAS ACADEMY — LE MODE D'EMPLOI INTERACTIF EN 3D

C'est ce qui remplace le manuel de plusieurs dizaines de pages. Il doit être **professionnel** (sobre, élégant, pas un jeu vidéo), **interactif**, et **branché sur le vrai logiciel**.

### 7.1 Contenu en une seule source
- Tout le contenu pédagogique est écrit en **MDX** dans `/content/academy/` (un fichier par module et par tutoriel, avec métadonnées : titre, module, rôle, durée, prérequis).
- Ce même contenu alimente : les fiches de la carte 3D, les tutoriels, l'aide contextuelle, la recherche Ctrl+K **et le guide PDF imprimable** (pour le rendu du projet).

### 7.2 La carte 3D de l'ERP (page d'accueil d'Academy)
- Scène React Three Fiber : chaque module est un **nœud 3D** (forme géométrique élégante, couleur du module, étiquette), disposés en constellation autour d'un noyau central « Base de données unique ».
- Les **flux du §6** sont des liaisons lumineuses animées entre les nœuds (particules qui circulent dans le sens du flux).
- Interactions : rotation / zoom à la souris et au doigt, survol = mise en avant du module et de ses connexions, **clic = la caméra se déplace en douceur vers le module** et un panneau latéral s'ouvre : à quoi sert le module, ses connexions, les tutoriels disponibles, bouton « Ouvrir le module ».
- Sélecteur « Montrer un flux » : choisir le Flux A, B, C… → la scène joue l'animation étape par étape avec une légende synchronisée.
- **Les chiffres affichés sur les nœuds sont réels** (nombre de commandes en cours, valeur du stock…) et proviennent de la base.

### 7.3 Tutoriels interactifs sur la vraie interface
- Moteur maison `TourEngine` : chaque tutoriel est une suite d'étapes définies en TypeScript ou en métadonnées MDX :
  - `target` : élément à surligner (attribut `data-tour="…"` à poser sur les éléments de l'UI)
  - `route` : page où doit se trouver l'utilisateur (navigation automatique si besoin)
  - `content` : explication courte
  - `completeOn` : **condition de validation réelle**, soit un événement métier (`order.confirmed`), soit une condition sur un champ
- L'étape ne passe à la suite **que lorsque l'utilisateur a réellement fait l'action** (le moteur écoute les `DomainEvent`). Boutons « Précédent », « Passer », « Me montrer » (fait l'action à sa place avec une animation du curseur).
- Tutoriels minimum à livrer : Premiers pas ; Créer un client et un devis ; Du devis à l'encaissement (Flux A complet) ; Réceptionner une commande fournisseur ; Faire un inventaire ; Comprendre une écriture comptable ; Déclarer sa TVA ; Gérer un projet et facturer les heures ; Poser et valider un congé ; Lire son tableau de bord.
- **Parcours par rôle** : à la première connexion, l'utilisateur choisit son rôle et reçoit son parcours recommandé.

### 7.4 Aide contextuelle partout
- Icône « ? » discrète à côté des champs et boutons importants → bulle d'explication + lien vers l'article complet.
- **Glossaire** : les termes métier (CUMP, lettrage, TVA déductible, reliquat…) sont soulignés en pointillés ; au survol, définition simple + exemple.
- Bouton **« Pourquoi ? »** dans l'aperçu d'impact (§3.5) : explique la logique métier (ex. pourquoi la facture crédite le compte 707).
- Panneau d'aide latéral (touche `F1` ou `?`) qui affiche automatiquement les articles liés à la page en cours.

### 7.5 Visualisations 3D métier (utiles, pas décoratives)
- **Entrepôt 3D** (module Stock) : allées et étagères générées depuis les `Location` ; chaque bac est coloré selon son niveau (vert / orange / rouge sous le seuil) ; clic sur un bac = détail de l'article et derniers mouvements ; recherche d'un article = la caméra vole jusqu'à son emplacement.
- **Parcours 3D d'un document** : depuis le Fil de vie d'une commande, bouton « Voir en 3D » → les documents liés apparaissent comme des cartes dans l'espace, reliées dans l'ordre chronologique, avec la carte du document actuel mise en avant.

### 7.6 Progression et évaluation
- Progression par module (pourcentage, tutoriels terminés) stockée en base par utilisateur.
- Courts **quiz** (3 à 5 questions) à la fin de chaque parcours, avec correction expliquée.
- Badges sobres (pas de confettis criards).

### 7.7 Exigences de performance et d'accessibilité pour la 3D
- Chargement différé (`dynamic import`, `Suspense`) : la 3D ne ralentit jamais le reste de l'ERP.
- **Version 2D de secours** automatique si WebGL est indisponible ou si l'utilisateur active « Réduire les animations » (`prefers-reduced-motion` respecté).
- Objectif : 60 images/s sur un ordinateur portable standard ; `frameloop="demand"` quand rien ne bouge ; géométries instanciées pour l'entrepôt.
- Navigation au clavier possible et alternatives textuelles pour chaque élément 3D.

---

## 8. DESIGN ET EXPÉRIENCE (RENDU PROFESSIONNEL)

- **Style :** sobre, moderne, inspiré de Linear / Stripe / Notion. Beaucoup d'espace, hiérarchie typographique nette, coins légèrement arrondis, ombres très légères.
- **Typographie :** Inter (interface) + police à chiffres tabulaires pour les montants.
- **Couleurs :** une couleur principale (bleu nuit / indigo) + une couleur d'identité par module, réutilisée dans la carte 3D, la barre latérale et les en-têtes. Mode clair et **mode sombre**.
- **Mise en page :** barre latérale à un niveau (icône + nom), en-tête avec recherche Ctrl+K, notifications, bouton Academy, profil.
- **États :** chaque liste a un état vide utile (« Aucune facture. Créez-en une depuis une commande livrée → [bouton] »), des squelettes de chargement, des messages de succès / erreur clairs.
- **Formulaires :** sauvegarde avec confirmation visuelle, validation en direct, raccourcis clavier (`Ctrl+S` enregistrer, `Ctrl+Entrée` valider, `N` nouveau).
- **Langue :** 100 % français, montants au format `1 234,56 €`, dates `JJ/MM/AAAA`.
- **Responsive :** utilisable sur tablette ; consultation possible sur téléphone.
- **Accessibilité :** contrastes WCAG AA, focus visible, libellés ARIA.

---

## 9. DONNÉES DE DÉMONSTRATION

Le script `npm run setup` crée une entreprise fictive crédible et cohérente, sur laquelle **tous les flux ont déjà été joués**, afin que l'ERP soit vivant dès l'ouverture :
- Société : **« Riviera Équipements SAS »** (vente de matériel de sport nautique et prestations d'entretien, basée sur la Côte d'Azur)
- 8 utilisateurs (un par rôle) avec mots de passe affichés dans le README — ex. `admin@atlas.demo / demo1234`
- 25 clients, 8 fournisseurs, 40 articles (stockables, consommables, services), 2 entrepôts avec allées et étagères
- 6 mois d'historique : pistes, devis, commandes, livraisons, factures (certaines payées, certaines en retard), commandes fournisseur, réceptions, bulletins de paie, projets avec heures
- Quelques articles **volontairement sous le seuil** pour montrer le réapprovisionnement automatique
- **Important :** les données de démo sont créées **en appelant les services métier** (pas par insertion directe en base), pour garantir que les écritures comptables, les stocks et les liens sont cohérents.

---

## 10. TESTS ET CONTRÔLES D'INTÉGRITÉ

- **Tests unitaires (Vitest)** pour chaque service : calculs de TVA, CUMP, équilibre des écritures, réservations de stock, livraisons partielles, avoirs, soldes de congés, coûts de projet.
- **Tests de bout en bout (Playwright)** pour les flux A à E et au moins 2 tutoriels Academy (vérifier qu'une étape ne passe pas tant que l'action n'est pas faite).
- **Page « Santé du système »** (Paramètres, rôle Admin) qui vérifie et affiche en vert/rouge :
  - toutes les écritures sont équilibrées
  - la balance générale est à zéro (total débits = total crédits)
  - le stock calculé depuis les mouvements = le stock affiché
  - chaque facture comptabilisée a son écriture, chaque paiement son lettrage
  - le solde de chaque client = somme de ses écritures 411
- `npm run check` doit passer sans erreur avant chaque fin de phase.

---

## 11. PLAN DE TRAVAIL PAR PHASES

Travaille **phase par phase**. À la fin de chaque phase : lance `npm run check`, corrige tout, fais un commit git clair, et donne-moi un résumé court (ce qui marche, comment le tester). **Ne passe pas à la phase suivante si quelque chose est cassé.**

| Phase | Contenu | Critère de réussite |
|---|---|---|
| **0. Plan** | Lis tout ce fichier, propose l'arborescence, le schéma Prisma et la liste des services. Crée `CLAUDE.md` (règles du projet résumées) et `README.md`. **Attends ma validation.** | Plan validé |
| **1. Socle** | Projet Next.js, Prisma, auth + rôles, layout (barre latérale, Ctrl+K vide, mode sombre), séquences, bus d'événements, audit, DocumentLink | Connexion avec chaque rôle, navigation fluide |
| **2. Tiers, catalogue, CRM, ventes** | Modèles + services + écrans, aperçu d'impact, Fil de vie | Piste → devis → commande fonctionne |
| **3. Stock & achats** | Emplacements, mouvements, CUMP, livraisons/réceptions, réappro auto | Flux B complet sans erreur |
| **4. Facturation & comptabilité** | Factures, avoirs, paiements, écritures auto, lettrage, balance, résultat, bilan, TVA, PDF | Flux A complet + page Santé au vert |
| **5. RH & projets** | Employés, congés, paie, projets, tâches, heures, facturation des heures | Flux C et D complets |
| **6. Tableaux de bord & recherche** | KPI par rôle, graphiques, Ctrl+K complet, notifications | Chaque KPI cliquable et exact |
| **7. Atlas Academy** | Contenu MDX, TourEngine, 10 tutoriels, aide contextuelle, glossaire, quiz, progression | Tutoriels validés par de vraies actions |
| **8. 3D** | Carte 3D des modules + flux animés, entrepôt 3D, parcours 3D d'un document, secours 2D | 60 i/s, secours 2D fonctionnel |
| **9. Données de démo & finitions** | Seed complet via les services, `reset-demo`, guide PDF généré, polissage visuel | ERP vivant dès `npm run setup` |
| **10. Recette finale** | Tous les tests, revue de chaque bouton de chaque page, README final | Checklist §12 entièrement cochée |

---

## 12. DÉFINITION DE « TERMINÉ » (CHECKLIST FINALE)

- [ ] `npm install && npm run setup && npm run dev` fonctionne sur une machine vierge
- [ ] Aucun bouton sans effet, aucune page vide, aucun « TODO » visible dans l'interface
- [ ] Les flux A, B, C, D, E fonctionnent de bout en bout et sont testés
- [ ] La page Santé du système est entièrement au vert après les données de démo
- [ ] Chaque document affiche son Fil de vie et ses documents liés cliquables
- [ ] Chaque action importante affiche un aperçu d'impact exact
- [ ] Ctrl+K trouve enregistrements, pages, actions et articles d'aide
- [ ] Les 10 tutoriels Academy se terminent uniquement par de vraies actions
- [ ] Carte 3D, entrepôt 3D et parcours 3D fonctionnent, avec secours 2D
- [ ] Le guide PDF imprimable est généré depuis le même contenu que l'Academy
- [ ] Mode sombre, responsive tablette, contrastes AA
- [ ] README complet : présentation, installation, identifiants de démo, architecture, liste des améliorations par rapport à Odoo (tableau du §1)

---

## 13. RÈGLES DE CONDUITE POUR TOI, CLAUDE CODE

1. **Commence par la phase 0 et attends ma validation** avant d'écrire le code de l'application.
2. **Pas de données simulées dans l'interface** : tout vient de la base via les services.
3. **Pas de logique métier dans les composants** : les composants appellent des Server Actions, qui appellent les services.
4. Si une consigne est ambiguë ou si deux consignes se contredisent, **pose-moi la question** au lieu de deviner.
5. Si une fonctionnalité est trop lourde, **dis-le et propose une version réduite mais réellement fonctionnelle**, plutôt qu'une version complète qui ne marche qu'à moitié.
6. Garde `CLAUDE.md` à jour (architecture, conventions, état d'avancement) pour pouvoir reprendre le travail dans une nouvelle session.
7. Code commenté en français sur les parties métier (comptabilité, CUMP, flux), pour que je puisse l'expliquer à l'oral.
8. Commits git petits et clairs, en français.
