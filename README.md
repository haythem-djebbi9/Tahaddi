# Tahaddi Academy Kids — أكاديمية تحدي للأطفال

Plateforme éducative complète pour enfants, en arabe (RTL) : site vitrine et boutique de livres,
cours en ligne (LMS) avec jeux générés par l'IA, espaces **parent**, **enfant**, **partenaire**
(enseignant / crèche / centre), **enseignant** et **administration**, tests de niveau corrigés par l'IA
et tableau de bord BI.

---

## 1. Démarrage rapide (Windows)

Prérequis : **Node.js 20+** et **Docker Desktop**.

| Étape | Action |
|---|---|
| 1. Installer (une seule fois) | Double-cliquez **`tahaddi-install.bat`** : installe, construit, crée la base de données et le contenu de démonstration. |
| 2. Activer l'IA (facultatif) | Collez votre clé Gemini dans `backend\.env` → `GEMINI_API_KEY=` ([clé gratuite](https://aistudio.google.com/app/apikey)). Sans clé, la plateforme fonctionne avec ses modèles intégrés. |
| 3. Lancer | Double-cliquez **`tahaddi-start.bat`** → le site s'ouvre sur **http://localhost:4000** |
| Arrêter | Fermez la fenêtre du serveur, ou double-cliquez **`tahaddi-stop.bat`** |
| Sauvegarder | Double-cliquez **`tahaddi-backup.bat`** → base + fichiers envoyés dans le dossier `backups\` |

> Lancez les scripts par double-clic (ou avec leur chemin complet, ex. `.\tahaddi-start.bat`).

Un **guide d'utilisation en arabe** est intégré au site : menu « عن تحدي » → « دليل الاستخدام » (`/help`),
avec une page par profil (parents, enfants, partenaires, enseignants, administration), et une **vidéo
« كيف تستعمل الموقع ؟ »** (aussi sur la page d'accueil). Par défaut c'est une présentation animée qui se lit comme
une vidéo (lecture automatique, voix en option) ; l'administration peut la remplacer par sa propre vidéo (MP4 ou YouTube).

L'administration a son propre **guide détaillé** : menu « 📘 دليل الإدارة » (`/admin/guide`) — visite animée de
l'espace d'administration, étapes de chaque écran avec recherche, et gestion de la vidéo du site.

---

## 2. Comptes de démonstration

| Profil | Identifiant | Mot de passe | Espace |
|---|---|---|---|
| Administration | `admin@tahaddi.kids` | `admin123` | `/admin` |
| Parent (أم محمد, mère de سامي) | `parent@tahaddi.kids` | `parent123` | `/parent` |
| Enfant (سامي, 8 ans) | `student@tahaddi.kids` | `student123` | `/learn` |
| Partenaire (روضة النجاح, groupe `GRP-1001`) | `partner@tahaddi.kids` | `partner123` | `/partner` |
| Enfants du partenaire | `amine` / `salma` | `kid123` | `/learn` |
| Enseignante (الأستاذة نورة) | `teacher@tahaddi.kids` | `teacher123` | `/teacher` |

> ⚠️ Avant une mise en ligne publique : changez ces mots de passe (Administration → المستخدمون →
> « 🔑 كلمة مرور جديدة ») ou suspendez les comptes de démonstration.

---

## 3. Qui fait quoi — des parcours simples et reliés

**Parent** — crée le compte de la famille (`/register`) → ajoute chaque enfant (identifiant + mot de passe)
→ demande un **test de niveau** pour l'enfant (fiche de l'enfant → « طلب اختبار مستوى ») → demande un pack pour l'enfant → l'administration l'active → 🔔 notification → suit le rapport de l'enfant
(cours, temps, points, résultats des tests) → commande des livres (paiement à la livraison), demande une
consultation, laisse un avis. Il peut redonner un mot de passe à son enfant.

**Visiteur** — sur la page d'accueil, la section « برامجنا » fait défiler tous les programmes publiés, **tout seul**
après le temps nécessaire pour lire les cartes (pause au survol, bouton ⏸ ; glisser sur téléphone, flèches et points sur
ordinateur ; « اقرأ المزيد » pour les longues descriptions) ; chaque programme a sa page avec ce que l'enfant apprend et ses cours.

**Enfant** — se connecte avec son identifiant → « عالمي » : ses cours (vidéo, PDF, activités), ses jeux IA,
ses tests de niveau (en ligne, ou sur papier : il ouvre le PDF, répond sur une feuille et envoie les photos), ses points et badges ; rejoint le groupe de son enseignant avec un code `GRP-…`.

**Partenaire** (enseignant, crèche, centre) — postule sur `/partners` → l'administration valide et fixe sa
remise sur les livres → crée ses groupes (code d'adhésion ou comptes créés par lui) → crée ses cours privés
(ou avec l'IA) et les relie à ses groupes → commande les livres Tahaddi avec sa remise.

**Enseignant** — compte créé par l'administration → crée des cours (vide ou « ✨ avec l'IA »), ajoute les
leçons, vidéos, PDF et jeux, puis publie.

**Administration** — la page d'accueil « ما ينتظرك » liste tout ce qui attend une action (demandes de packs,
tests à corriger, commandes, partenaires, consultations, avis) avec un bouton vers l'écran concerné, plus la
cloche 🔔. Menu : tableau de bord BI · **programmes** (les cartes « برامجنا » de la page d'accueil : créer, image,
couleur, texte écrit par l'IA, ordre, masquer) · cours · packs et demandes · tests (onglet « طلبات الأولياء » : envoyer un test
à l'enfant, test existant ou nouveau PDF ; test **papier** = l'enfant reçoit le PDF et renvoie des photos, correction
à la main ou par l'IA qui compare chaque réponse à la bonne et propose une note /20 que l'admin valide ; test **en ligne**
= questions extraites du PDF par l'IA, correction en grande partie automatique) · utilisateurs (recherche, rapport complet d'un enfant, création de comptes enseignants,
suspension, nouveau mot de passe) · partenaires et leurs élèves · consultations · avis · salons · commandes ·
livres et boutique.

### Notifications : chaque action prévient la bonne personne

| Événement | Personne notifiée | Lien ouvert |
|---|---|---|
| Demande de test de niveau | Administration | Tests → demandes des parents |
| Test envoyé à l'enfant | Enfant + parents | Le test · rapport de l'enfant |
| Copie papier envoyée (photos) | Administration | Correction du test |
| Demande de pack | Administration | Packs → demandes |
| Pack activé / refusé / suspendu | Enfant + parents | `/learn` · rapport de l'enfant |
| Réponse à un test de niveau | Administration | Correction du test |
| Résultat publié | Enfant + parents | Résultat · rapport de l'enfant |
| Nouvelle commande de livres | Administration | Commandes « nouvelles » |
| Commande confirmée / expédiée / livrée / annulée | Client | `/store/orders` |
| Candidature partenaire | Administration | Partenaires |
| Partenaire validé / suspendu | Partenaire | Espace partenaire |
| Élève qui rejoint un groupe | Partenaire | Page du groupe |
| Nouvel avis / avis publié | Administration / parent | Avis |
| Nouvelle consultation / rendez-vous fixé | Administration / parent | Consultations |

---

## 4. Architecture

```
ta7adi/
├── backend/            NestJS 10 + TypeORM + PostgreSQL + Gemini
│   ├── src/            auth, users, courses, games, packages, assessments, partners,
│   │                   community, orders, products, programs, studio, admin (BI, utilisateurs),
│   │                   notifications, seed.ts (+ seed-content.ts)
│   └── seed/content.json   contenu de démonstration (12 cours IA, 4 packs, 3 tests de niveau)
├── frontend/           React 18 + Vite + TypeScript + Tailwind (arabe, RTL)
├── tests/              tests automatiques de bout en bout (Python)
├── deploy/             mise en ligne sur un VPS : guide, scripts install/update/backup/restore, Caddy
├── Dockerfile, docker-compose.yml   image de production (site + API) et pile du serveur
└── tahaddi-*.bat       installation, démarrage, arrêt, sauvegarde (PC Windows)
```

* Le serveur (port **4000**) sert **le site et l'API** (`/api`) : une seule adresse à ouvrir.
* Base de données : conteneur Docker **`tahaddi-pg`** (PostgreSQL 17, port 5434). Le schéma se met à jour
  automatiquement au démarrage.
* Fichiers envoyés (vidéos, PDF, images) : `backend\uploads\`.
* IA : Gemini (`gemini-flash-lite-latest`, palier gratuit ≈ 15 requêtes/minute) ; en cas d'indisponibilité,
  des modèles intégrés prennent le relais (jeux, conseils, tests).

### Configuration (`backend\.env`, modèle : `backend\.env.example`)

| Variable | Rôle |
|---|---|
| `PORT` | Port du site et de l'API (4000) |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASS`, `DB_NAME` | Connexion PostgreSQL |
| `JWT_SECRET`, `JWT_EXPIRES` | Sécurité des sessions (secret généré par l'installateur) |
| `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_TIMEOUT_MS` | Intelligence artificielle |

### Bases de données sur ce poste

| Base | Contenu |
|---|---|
| `tahaddi_clean` | **Base livrée et utilisée** : comptes et contenu de démonstration propres |
| `tahaddi` | Ancienne base de développement, conservée intacte (avec les données de test) |
| `tahaddi_test` | Base réservée aux tests automatiques (serveur de test sur le port 4100) |

Pour changer de base : modifiez `DB_NAME` dans `backend\.env`, puis relancez.

---

## 5. Sauvegarde et restauration

`tahaddi-backup.bat` crée `backups\tahaddi-AAAA-MM-JJ_HHMM.sql` (base) et `uploads-….zip` (fichiers).
Copiez ce dossier sur un disque externe.

Restaurer **dans une nouvelle base** (sans rien écraser) :

```powershell
docker exec tahaddi-pg createdb -U tahaddi tahaddi_restore
docker cp backups\tahaddi-2026-12-07_0021.sql tahaddi-pg:/tmp/restore.sql
docker exec tahaddi-pg psql -U tahaddi -d tahaddi_restore -f /tmp/restore.sql
```

Puis `DB_NAME=tahaddi_restore` dans `backend\.env`, décompressez `uploads-….zip` dans `backend\uploads\`
et relancez Tahaddi.

---

## 6. Tests automatiques

Les tests tournent sur un **serveur de test séparé** (port 4100, base `tahaddi_test`) pour ne jamais
toucher aux données présentées au client :

```powershell
powershell -ExecutionPolicy Bypass -File tests\test-server.ps1
```

Puis, dans un autre terminal :

```powershell
$env:TAHADDI_API = 'http://localhost:4100/api'; python tests\delivery_flows.py
```

| Suite | Vérifie |
|---|---|
| `delivery_flows.py` | notifications sur tous les parcours, gestion des utilisateurs, comptes famille, rapport enfant côté admin |
| `regression.py` | comptes, cours, jeux, progression, boutique et commandes |
| `partners_community.py` | partenaires, groupes, remises, avis, consultations, salons, statistiques |
| `assessments_studio.py` | tests depuis PDF, correction IA, studio de cours et de packs IA |
| `packs_partner_students.py` | packs payants de cours existants, élèves des partenaires |
| `programs_showcase.py` | programmes de la page d'accueil : création, validation, ordre, masquage, page du programme, IA |
| `level_test_requests.py` | demande de test par le parent, envoi à l'enfant, test papier (photos), note manuelle et IA, résultat au parent |
| `site_howto.py` | vidéo « كيف تستعمل الموقع » : lien YouTube, téléversement MP4, liens refusés, droits |

Dernière exécution : **262 vérifications, toutes réussies**.

---

## 7. Développement

```powershell
cd backend; npm run start:dev
```

```powershell
cd frontend; npm run dev
```

Le site de développement est sur http://localhost:5173 (l'API est relayée vers le port 4000) ; la page de
connexion y affiche les comptes de démonstration. Pour les afficher aussi dans une version construite :
`$env:VITE_DEMO='1'; npm run build`. Après une modification : `npm run build` dans `frontend` et/ou `backend`,
puis relancez `tahaddi-start.bat`.

## 8. Mise en ligne sur un VPS

Tout est décrit dans **[deploy/DEPLOIEMENT.md](deploy/DEPLOIEMENT.md)**. En bref :

```powershell
powershell -ExecutionPolicy Bypass -File deploy\package.ps1 -WithData
scp deploy\out\tahaddi-deploy.tar.gz root@IP_DU_VPS:/root/
```

```bash
mkdir -p /opt/tahaddi && tar xzf /root/tahaddi-deploy.tar.gz -C /opt/tahaddi
cd /opt/tahaddi && bash deploy/install.sh
```

* Docker Compose : `caddy` (HTTPS automatique Let's Encrypt), `app` (site + API), `db` (PostgreSQL, non exposé).
* `install.sh` génère les secrets, importe les données de ce PC (ou le contenu de démo), crée votre compte
  administrateur, suspend les comptes de démonstration et programme une sauvegarde chaque nuit.
* Mises à jour : `deploy/update.sh` (sauvegarde d'abord, données conservées). Restauration : `deploy/restore.sh`.
* Administration en ligne de commande : `docker compose exec app node dist/manage.js admin|password|demo …`.
* En production, l'application refuse de démarrer avec un secret de session faible ou le mot de passe de
  base par défaut ; les packs ne se paient pas en ligne (activation par l'administration).
