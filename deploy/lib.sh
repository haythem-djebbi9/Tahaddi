# Shared helpers for the deploy/*.sh scripts (sourced, not run).
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

ok()   { printf '\033[1;32m✓\033[0m %s\n' "$*"; }
info() { printf '\033[1;34m→\033[0m %s\n' "$*"; }
warn() { printf '\033[1;33m!\033[0m %s\n' "$*"; }
die()  { printf '\033[1;31m✗ %s\033[0m\n' "$*" >&2; exit 1; }

dc() { docker compose "$@"; }

# value of KEY in .env (values may contain spaces, so the file is not sourced)
env_get() { [ -f .env ] && grep -E "^$1=" .env | tail -n1 | cut -d= -f2- || true; }

need_root() { [ "$(id -u)" = 0 ] || die "Lancez ce script en root :  sudo bash $0"; }

# wait until a compose service reports "healthy"
wait_healthy() {
  local svc=$1 i id st
  for i in $(seq 1 90); do
    id=$(dc ps -q "$svc" 2>/dev/null || true)
    st=$( [ -n "$id" ] && docker inspect -f '{{.State.Health.Status}}' "$id" 2>/dev/null || echo starting)
    [ "$st" = healthy ] && return 0
    sleep 2
  done
  dc logs --tail 40 "$svc" || true
  die "Le service $svc ne démarre pas (voir les messages ci-dessus)."
}

psql_db() { dc exec -T db psql -v ON_ERROR_STOP=1 -U tahaddi -d tahaddi "$@"; }

# number of tables in the database (0 = empty, never used)
db_tables() { psql_db -tAc "select count(*) from information_schema.tables where table_schema='public'" </dev/null | tr -d '[:space:]'; }

# run a command in the app container without letting it read the keyboard / piped input
app_run() { dc exec -T app "$@" </dev/null; }

# load a plain or gzipped SQL dump into the (empty) database
load_sql() {
  local f=$1
  case "$f" in
    *.gz) gunzip -c "$f" ;;
    *)    cat "$f" ;;
  esac | psql_db -q >/dev/null
}

# put an uploads archive (tar.gz holding "uploads/") into the uploads volume
load_uploads() {
  dc exec -T app sh -c 'tar xzf - -C /app/backend' < "$1"
}
