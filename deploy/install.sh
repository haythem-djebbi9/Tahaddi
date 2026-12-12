#!/usr/bin/env bash
# Installation de Tahaddi Academy Kids sur un VPS neuf :
# Ubuntu / Debian (apt) ou AlmaLinux / Rocky / RHEL (dnf).
#   sudo bash deploy/install.sh
# Si deploy/data/ contient tahaddi.sql (+ uploads.tar.gz) — créés par deploy/package.ps1 -WithData —
# ces données sont importées ; sinon le contenu de démonstration est installé.
source "$(dirname "$0")/lib.sh"
need_root

echo
echo "  =========================================="
echo "     Installation de Tahaddi Academy Kids"
echo "  =========================================="
echo

. /etc/os-release
if command -v apt-get >/dev/null; then PKG=apt
elif command -v dnf >/dev/null; then PKG=dnf
else die "Système non pris en charge : il faut apt (Ubuntu/Debian) ou dnf (AlmaLinux/Rocky/RHEL)."; fi

pkg_install() {
  if [ "$PKG" = apt ]; then apt-get install -y -qq "$@" >/dev/null
  else dnf install -y -q "$@" >/dev/null; fi
}

# ---------------------------------------------------------------- 1) Docker et outils
if [ "$PKG" = apt ]; then apt-get update -qq; fi
pkg_install ca-certificates curl tar gzip rsync openssl
if ! docker compose version >/dev/null 2>&1; then
  info "Installation de Docker (dépôt officiel)…"
  if [ "$PKG" = apt ]; then
    pkg_install gnupg
    install -m 0755 -d /etc/apt/keyrings
    curl -fsSL "https://download.docker.com/linux/$ID/gpg" | gpg --dearmor --yes -o /etc/apt/keyrings/docker.gpg
    chmod a+r /etc/apt/keyrings/docker.gpg
    echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/$ID $VERSION_CODENAME stable" \
      > /etc/apt/sources.list.d/docker.list
    apt-get update -qq
  else
    # AlmaLinux, Rocky and RHEL all use Docker's RHEL repository
    curl -fsSL https://download.docker.com/linux/rhel/docker-ce.repo -o /etc/yum.repos.d/docker-ce.repo
    # podman's docker shim would conflict with the real Docker
    dnf remove -y -q podman-docker buildah runc >/dev/null 2>&1 || true
  fi
  pkg_install docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin \
    || die "Docker ne s'installe pas sur $PRETTY_NAME. Installez-le (https://docs.docker.com/engine/install/) puis relancez."
fi
systemctl enable --now docker >/dev/null 2>&1 || true
ok "Docker $(docker --version | cut -d' ' -f3 | tr -d ,) et Compose $(docker compose version --short) sur $PRETTY_NAME"

# nightly backups need cron
if [ "$PKG" = dnf ]; then pkg_install cronie && systemctl enable --now crond >/dev/null 2>&1 || true
else pkg_install cron && systemctl enable --now cron >/dev/null 2>&1 || true; fi

# ---------------------------------------------------------------- 2) pare-feu
# every port sshd listens on (never lock ourselves out), the current session's port, and 22
ssh_ports=$( { ss -tlnpH 2>/dev/null | awk '/sshd/ {n=split($4,a,":"); print a[n]}'; echo "${SSH_CONNECTION:-x x x 22}" | awk '{print $4}'; echo 22; } | sort -un | xargs)
if command -v ufw >/dev/null; then
  for p in $ssh_ports; do ufw allow "${p}/tcp" >/dev/null; done
  ufw allow 80/tcp >/dev/null; ufw allow 443/tcp >/dev/null; ufw allow 443/udp >/dev/null
  ufw --force enable >/dev/null
  ok "Pare-feu (ufw) : SSH ($ssh_ports), 80 et 443 ouverts ; tout le reste fermé"
elif systemctl is-active --quiet firewalld 2>/dev/null; then
  for p in $ssh_ports; do firewall-cmd -q --permanent --add-port="${p}/tcp"; done
  firewall-cmd -q --permanent --add-service=http --add-service=https --add-port=443/udp
  firewall-cmd -q --reload
  ok "Pare-feu (firewalld) : SSH ($ssh_ports), 80 et 443 ouverts"
else
  warn "Aucun pare-feu actif sur le serveur : n'ouvrez que les ports 22, 80 et 443 dans le pare-feu de votre hébergeur."
fi

# ---------------------------------------------------------------- 3) configuration
if [ ! -f .env ]; then
  info "Configuration (Entrée = valeur proposée)"
  read -rp "  Nom de domaine du site (ex. tahaddi.tn) — vide si vous n'en avez pas encore : " domain
  domain=$(echo "$domain" | sed -E 's#^https?://##; s#/.*$##' | tr 'A-Z' 'a-z')
  if [ -n "$domain" ]; then
    read -rp "  Ajouter aussi www.$domain ? [O/n] " w
    if [[ "${w:-o}" =~ ^[oOyY] ]]; then DOMAIN="$domain, www.$domain"; PUBLIC_URL="https://$domain,https://www.$domain"
    else DOMAIN="$domain"; PUBLIC_URL="https://$domain"; fi
  else
    ip=$(curl -fsS4 --max-time 5 https://api.ipify.org 2>/dev/null || hostname -I | awk '{print $1}')
    DOMAIN=":80"; PUBLIC_URL="http://$ip"
    warn "Sans domaine : le site sera sur http://$ip (sans HTTPS). Ajoutez le domaine plus tard (voir le guide)."
  fi
  read -rp "  E-mail de contact (certificat HTTPS) : " acme
  [ -n "$acme" ] || acme="admin@${domain:-example.org}"
  read -rp "  Clé Gemini (IA) — vide pour plus tard : " gemini
  umask 077
  sed -e "s#^DOMAIN=.*#DOMAIN=$DOMAIN#" \
      -e "s#^PUBLIC_URL=.*#PUBLIC_URL=$PUBLIC_URL#" \
      -e "s#^ACME_EMAIL=.*#ACME_EMAIL=$acme#" \
      -e "s#^DB_PASS=.*#DB_PASS=$(openssl rand -hex 24)#" \
      -e "s#^JWT_SECRET=.*#JWT_SECRET=$(openssl rand -hex 32)#" \
      -e "s#^GEMINI_API_KEY=.*#GEMINI_API_KEY=$gemini#" \
      deploy/env.example > .env
  chmod 600 .env
  ok ".env créé (secrets générés)"
else
  ok ".env existant conservé"
fi

# ---------------------------------------------------------------- 4) construction et base de données
info "Construction de l'application (3 à 8 minutes la première fois)…"
dc build app
dc up -d db
wait_healthy db
ok "Base de données prête"

seed=0
if [ "$(db_tables)" = 0 ]; then
  if [ -f deploy/data/tahaddi.sql ] || [ -f deploy/data/tahaddi.sql.gz ]; then
    f=$(ls deploy/data/tahaddi.sql* | head -n1)
    info "Import des données de $f…"
    load_sql "$f"
    ok "Données importées"
  else
    seed=1
  fi
else
  ok "La base contient déjà des données : rien n'est importé"
fi

dc up -d app
wait_healthy app
ok "Application démarrée"

if [ "$seed" = 1 ]; then
  info "Installation du contenu de démonstration (cours, packs, tests, programmes)…"
  app_run node dist/seed.js >/dev/null
  ok "Contenu installé"
fi
if [ -f deploy/data/uploads.tar.gz ] && [ -z "$(app_run ls -A /app/backend/uploads)" ]; then
  load_uploads deploy/data/uploads.tar.gz
  ok "Fichiers (vidéos, PDF, images) importés"
fi

# ---------------------------------------------------------------- 5) compte administrateur
echo
info "Compte administrateur du site"
while true; do
  read -rp "  E-mail de l'administrateur : " aemail
  read -rsp "  Mot de passe (10 caractères minimum) : " apass; echo
  read -rsp "  Répétez le mot de passe : " apass2; echo
  [ "$apass" = "$apass2" ] || { warn "Les mots de passe sont différents."; continue; }
  app_run node dist/manage.js admin "$aemail" "$apass" && break
done
unset apass apass2
read -rp "  Suspendre les comptes de démonstration (admin@tahaddi.kids, parent@…, etc.) ? [O/n] " d
if [[ "${d:-o}" =~ ^[oOyY] ]]; then app_run node dist/manage.js demo off; fi

# ---------------------------------------------------------------- 6) HTTPS et sauvegardes
dc up -d caddy
ok "Proxy HTTPS démarré"

chmod +x deploy/*.sh
cat > /etc/cron.d/tahaddi <<CRON
# Tahaddi Academy Kids : sauvegarde chaque nuit à 3h30
30 3 * * * root bash $ROOT/deploy/backup.sh >> /var/log/tahaddi-backup.log 2>&1
CRON
ok "Sauvegarde automatique chaque nuit (dossier $(env_get BACKUP_DIR))"

echo
url=$(env_get PUBLIC_URL | cut -d, -f1)
echo "  =========================================="
echo "   Tahaddi est en ligne : $url"
echo "   Espace administrateur : $url/login"
echo "  =========================================="
[ "$(env_get DOMAIN)" = ":80" ] || echo "  (le certificat HTTPS est obtenu à la première visite : le domaine doit déjà pointer vers ce serveur)"
echo
