# Mettre Tahaddi en ligne sur un VPS

Le site tourne dans **3 conteneurs Docker** sur le serveur :

| Conteneur | Rôle |
|---|---|
| `caddy` | reçoit le public sur les ports 80/443 et obtient/renouvelle **tout seul** le certificat HTTPS (Let's Encrypt) |
| `app` | le site et l'API (le même programme que sur ce PC, en mode production) |
| `db` | PostgreSQL 17, **jamais** accessible depuis Internet |

Les données restent dans des volumes Docker (`pgdata` pour la base, `uploads` pour les vidéos, PDF et
images) : une mise à jour du code ne les touche pas. Une sauvegarde est faite **chaque nuit à 3h30**.

---

## 1. Ce qu'il faut

* **Un VPS** sous **Ubuntu / Debian** ou **AlmaLinux / Rocky / RHEL** (ex. Hostinger KVM 2) : 2 Go de RAM
  minimum (4 Go conseillés), 2 vCPU, 40 Go de disque. Un accès `root` (SSH ou terminal du navigateur de
  l'hébergeur).
* **Un nom de domaine** (ex. `tahaddi.tn`). Chez le registraire, créez deux enregistrements **A** vers l'IP
  du VPS : `tahaddi.tn` et `www.tahaddi.tn`. Sans domaine, le site marche quand même sur `http://IP`
  (sans HTTPS) ; on ajoute le domaine plus tard (§ 6).
* Sur ce PC : Docker Desktop démarré (pour exporter les données) et un terminal PowerShell.
* Dans le pare-feu de l'hébergeur (s'il en a un) : ouvrir **22, 80 et 443** uniquement.

## 2. Préparer l'archive (sur ce PC)

Le code envoyé est celui du **dernier commit**. Pour la première installation, ajoutez les données actuelles
(base `tahaddi_clean` : programmes, cours, packs, tests, vidéo du guide… et les fichiers envoyés) :

```powershell
powershell -ExecutionPolicy Bypass -File deploy\package.ps1 -WithData
```

Sans `-WithData`, le serveur démarre avec le contenu de démonstration standard.
L'archive est créée dans `deploy\out\tahaddi-deploy.tar.gz`. Envoyez-la sur le serveur :

```powershell
scp deploy\out\tahaddi-deploy.tar.gz root@IP_DU_VPS:/root/
```

## 3. Installer (sur le VPS)

```bash
ssh root@IP_DU_VPS
mkdir -p /opt/tahaddi && tar xzf /root/tahaddi-deploy.tar.gz -C /opt/tahaddi
cd /opt/tahaddi && bash deploy/install.sh
```

**Autre possibilité : depuis GitHub.** Le code est aussi sur
[github.com/haythem-djebbi9/Tahaddi](https://github.com/haythem-djebbi9/Tahaddi) ; sur le VPS :

```bash
dnf install -y git || apt-get install -y git
git clone https://github.com/haythem-djebbi9/Tahaddi.git /opt/tahaddi
```

Pour importer vos données, déposez ensuite `tahaddi.sql` et `uploads.tar.gz` (dossier `deploy/data` de
l'archive `-WithData`) dans `/opt/tahaddi/deploy/data/` avant de lancer `bash deploy/install.sh`.
Les mises à jour se font alors avec `bash deploy/update.sh` (qui fait `git pull`).

Le script :

1. installe Docker (dépôt officiel) et active le pare-feu (SSH, 80, 443 ; ufw ou firewalld) ;
2. demande le **domaine**, un **e-mail de contact** et la **clé Gemini** (facultative), puis crée `.env` avec
   des secrets générés au hasard (mot de passe de la base, secret des sessions) ;
3. construit l'application (3 à 8 minutes), démarre la base, importe vos données (ou le contenu de démo) ;
4. crée **votre compte administrateur** (votre e-mail + un mot de passe de 10 caractères minimum) ;
5. propose de **suspendre les comptes de démonstration** (`admin@tahaddi.kids`, `parent@…`, `amine`…) :
   répondez **O** — leurs mots de passe sont publics ;
6. démarre HTTPS et programme la sauvegarde de chaque nuit.

À la fin, ouvrez `https://votre-domaine` : le certificat est obtenu à la première visite (quelques secondes).
Connectez-vous avec le compte administrateur créé à l'étape 4.

> Relancer `install.sh` ne casse rien : il garde `.env` et n'importe jamais rien dans une base qui contient
> déjà des données.

## 4. Mettre à jour le site

Après des modifications (commitées) sur ce PC :

```powershell
powershell -ExecutionPolicy Bypass -File deploy\package.ps1
scp deploy\out\tahaddi-deploy.tar.gz root@IP_DU_VPS:/root/
```

Puis sur le VPS :

```bash
cd /opt/tahaddi && bash deploy/update.sh /root/tahaddi-deploy.tar.gz
```

Le script sauvegarde d'abord, remplace le code (sans toucher à `.env` ni aux données), reconstruit et
redémarre. Si la construction échoue, l'ancienne version continue de tourner. Le schéma de la base s'adapte
tout seul au démarrage.

## 5. Sauvegardes et restauration

* **Automatique** chaque nuit à 3h30 dans `/var/backups/tahaddi/` : `tahaddi-…sql.gz` (base) et
  `uploads-….tar.gz` (fichiers). Les sauvegardes de plus de 14 jours sont effacées
  (`BACKUP_KEEP_DAYS` dans `.env`). Journal : `/var/log/tahaddi-backup.log`.
* **À la main** : `bash deploy/backup.sh`
* **Copier hors du serveur** (à faire chaque semaine, depuis ce PC) :

  ```powershell
  scp -r root@IP_DU_VPS:/var/backups/tahaddi C:\Sauvegardes\tahaddi
  ```

* **Restaurer** (remplace toutes les données actuelles ; l'état actuel est sauvegardé juste avant) :

  ```bash
  bash deploy/restore.sh /var/backups/tahaddi/tahaddi-2026-12-11_033000.sql.gz /var/backups/tahaddi/uploads-2026-12-11_033000.tar.gz
  ```

## 6. Tâches courantes

Toutes les commandes se lancent dans `/opt/tahaddi`.

| Besoin | Commande |
|---|---|
| État des conteneurs | `docker compose ps` |
| Journal du site (erreurs) | `docker compose logs -f --tail 100 app` |
| Journal HTTPS | `docker compose logs --tail 100 caddy` |
| Redémarrer le site | `docker compose restart app` |
| Arrêter / relancer tout | `docker compose down` puis `docker compose up -d` |
| Mot de passe administrateur oublié | `docker compose exec app node dist/manage.js admin vous@exemple.tn 'NouveauMotDePasse'` |
| Nouveau mot de passe d'un compte | `docker compose exec app node dist/manage.js password parent@exemple.tn 'NouveauMotDePasse'` |
| Comptes de l'équipe (un par rôle : admin, direction, formateur, enseignant, partenaire, parent, élève) | `bash deploy/accounts.sh` puis `cat /root/tahaddi-comptes.txt` (mots de passe aléatoires, lisibles par root seulement) |
| Comptes de démonstration | `docker compose exec app node dist/manage.js demo status` (ou `off` / `on`) |
| Ajouter/changer la clé Gemini | modifier `GEMINI_API_KEY` dans `.env`, puis `docker compose up -d app` |
| Ajouter le domaine plus tard | dans `.env` : `DOMAIN=tahaddi.tn, www.tahaddi.tn` et `PUBLIC_URL=https://tahaddi.tn,https://www.tahaddi.tn`, puis `docker compose up -d` |
| Mettre à jour le système | `apt update && apt upgrade -y` (puis `reboot` si demandé : tout redémarre tout seul) |

## 7. Sécurité — ce qui est déjà en place

* HTTPS automatique (redirection http → https, HSTS), en-têtes de sécurité, compression.
* La base n'est pas exposée ; l'application n'écoute que sur `127.0.0.1`.
* L'application **refuse de démarrer** en production avec un secret de session faible ou le mot de passe de
  base par défaut.
* En production, seule l'adresse du site (`PUBLIC_URL`) peut appeler l'API depuis un navigateur.
* `.env` n'est lisible que par root et n'est jamais mis dans l'archive (`package.ps1` n'emporte que le code
  commité, plus les données si `-WithData`).
* Les packs ne se paient pas en ligne : l'administration les active après paiement.

À faire de votre côté : un mot de passe administrateur solide, la connexion SSH par clé (et non par mot de
passe) si l'hébergeur le permet, et la copie hebdomadaire des sauvegardes hors du serveur.

## 8. En cas de problème

| Symptôme | Cause probable |
|---|---|
| Le certificat HTTPS n'arrive pas | le domaine ne pointe pas encore vers l'IP du VPS (propagation DNS jusqu'à quelques heures), ou le port 80/443 est fermé chez l'hébergeur — voir `docker compose logs caddy` |
| `Production configuration refused` dans le journal | `.env` modifié à la main : `JWT_SECRET` doit faire 32 caractères ou plus et `DB_PASS` ne doit pas être `tahaddi_pass` |
| « 502 Bad Gateway » juste après une mise à jour | l'application démarre encore (≈ 20 s) ; sinon `docker compose logs app` |
| L'IA ne répond pas | clé Gemini absente ou quota gratuit atteint (≈ 15 requêtes/minute) : la plateforme bascule sur ses modèles intégrés |
| Disque plein | `docker system prune` (images inutilisées) et vérifier `/var/backups/tahaddi` |
