#!/usr/bin/env bash
# Sauvegarde de la base et des fichiers envoyés (lancée chaque nuit par cron, ou à la main) :
#   sudo bash deploy/backup.sh
# Crée tahaddi-AAAA-MM-JJ_HHMMSS.sql.gz et uploads-AAAA-MM-JJ_HHMMSS.tar.gz dans BACKUP_DIR (.env)
# et supprime les sauvegardes plus anciennes que BACKUP_KEEP_DAYS jours.
source "$(dirname "$0")/lib.sh"

dir=$(env_get BACKUP_DIR); dir=${dir:-/var/backups/tahaddi}
keep=$(env_get BACKUP_KEEP_DAYS); keep=${keep:-14}
stamp=$(date +%Y-%m-%d_%H%M%S)
mkdir -p "$dir"; chmod 700 "$dir"

dc exec -T db pg_dump -U tahaddi -d tahaddi --no-owner | gzip > "$dir/tahaddi-$stamp.sql.gz.part"
mv "$dir/tahaddi-$stamp.sql.gz.part" "$dir/tahaddi-$stamp.sql.gz"
dc exec -T app tar czf - -C /app/backend uploads > "$dir/uploads-$stamp.tar.gz.part"
mv "$dir/uploads-$stamp.tar.gz.part" "$dir/uploads-$stamp.tar.gz"

find "$dir" -maxdepth 1 -type f \( -name 'tahaddi-*.sql.gz' -o -name 'uploads-*.tar.gz' \) -mtime +"$keep" -delete
find "$dir" -maxdepth 1 -type f -name '*.part' -delete
ok "$(date '+%F %T') sauvegarde : $dir/tahaddi-$stamp.sql.gz ($(du -h "$dir/tahaddi-$stamp.sql.gz" | cut -f1)), uploads-$stamp.tar.gz ($(du -h "$dir/uploads-$stamp.tar.gz" | cut -f1))"
