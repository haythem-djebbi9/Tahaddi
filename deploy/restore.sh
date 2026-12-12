#!/usr/bin/env bash
# Restaure une sauvegarde (REMPLACE toutes les données actuelles du site) :
#   sudo bash deploy/restore.sh /var/backups/tahaddi/tahaddi-2026-12-11_033000.sql.gz [/var/backups/tahaddi/uploads-2026-12-11_033000.tar.gz]
# Une sauvegarde de l'état actuel est faite d'abord.
source "$(dirname "$0")/lib.sh"
need_root

sql=${1:-}; up=${2:-}
[ -f "$sql" ] || die "Indiquez le fichier de la base :  sudo bash deploy/restore.sh <tahaddi-….sql.gz> [uploads-….tar.gz]"
[ -z "$up" ] || [ -f "$up" ] || die "Fichier introuvable : $up"

warn "Toutes les données actuelles du site seront remplacées par : $sql ${up:+et $up}"
read -rp "  Tapez RESTAURER pour continuer : " c
[ "$c" = RESTAURER ] || die "Annulé."

# work on copies: the safety backup below must never touch the files being restored
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
cp "$sql" "$tmp/"; sql="$tmp/$(basename "$sql")"
if [ -n "$up" ]; then cp "$up" "$tmp/"; up="$tmp/$(basename "$up")"; fi

info "Sauvegarde de l'état actuel avant restauration…"
bash "$ROOT/deploy/backup.sh"

dc stop app
psql_db -qc 'SET client_min_messages TO warning; DROP SCHEMA public CASCADE; CREATE SCHEMA public;' </dev/null >/dev/null
info "Chargement de $sql…"
load_sql "$sql"
dc start app
wait_healthy app
if [ -n "$up" ]; then
  app_run sh -c 'rm -rf /app/backend/uploads/* /app/backend/uploads/.[!.]* 2>/dev/null; true'
  load_uploads "$up"
fi
ok "Restauration terminée."
