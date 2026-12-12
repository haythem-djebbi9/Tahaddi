#!/usr/bin/env bash
# Met en ligne une nouvelle version du site, sans toucher aux données :
#   sudo bash deploy/update.sh /root/tahaddi-deploy.tar.gz     (archive créée par deploy/package.ps1)
#   sudo bash deploy/update.sh                                 (dossier installé avec git : git pull)
# Une sauvegarde est faite avant ; en cas d'échec de construction, l'ancienne version continue de tourner.
source "$(dirname "$0")/lib.sh"
need_root
[ -f .env ] || die "Pas de .env : lancez d'abord deploy/install.sh"

archive=${1:-}
info "Sauvegarde avant mise à jour…"
bash "$ROOT/deploy/backup.sh"

if [ -n "$archive" ]; then
  [ -f "$archive" ] || die "Archive introuvable : $archive"
  tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
  tar xzf "$archive" -C "$tmp"
  [ -f "$tmp/docker-compose.yml" ] && [ -d "$tmp/backend" ] || die "Cette archive n'est pas une version de Tahaddi."
  # the new code replaces the old one; configuration and data stay
  command -v rsync >/dev/null || { command -v apt-get >/dev/null && apt-get install -y -qq rsync >/dev/null; } || dnf install -y -q rsync >/dev/null
  rsync -a --delete --exclude '/.env' --exclude '/deploy/data/' --exclude '/backups/' --exclude '/.git/' "$tmp/" "$ROOT/"
  ok "Nouveau code copié"
elif [ -d .git ]; then
  git pull --ff-only
else
  die "Indiquez l'archive :  sudo bash deploy/update.sh /root/tahaddi-deploy.tar.gz"
fi

info "Construction de la nouvelle version…"
dc build app
dc up -d
wait_healthy app
# the HTTPS proxy reads deploy/caddy/Caddyfile at start: apply a changed one without cutting connections
dc exec -T caddy caddy reload --config /etc/caddy/Caddyfile </dev/null >/dev/null 2>&1 || dc restart caddy >/dev/null
docker image prune -f >/dev/null
ok "Nouvelle version en ligne : $(env_get PUBLIC_URL | cut -d, -f1)"
