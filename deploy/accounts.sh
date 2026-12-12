#!/usr/bin/env bash
# Crée les comptes permanents de l'équipe, un par rôle, avec des mots de passe aléatoires :
#   sudo bash deploy/accounts.sh [domaine]          (domaine par défaut : celui de DOMAIN dans .env)
# Les identifiants sont écrits dans /root/tahaddi-comptes.txt (lisible par root seulement) et ne sont
# jamais affichés. Un compte qui existe déjà est laissé tel quel. Lire les identifiants :
#   sudo cat /root/tahaddi-comptes.txt
source "$(dirname "$0")/lib.sh"
need_root
command -v jq >/dev/null || { command -v dnf >/dev/null && dnf install -y -q jq >/dev/null; } || apt-get install -y -qq jq >/dev/null

domain=${1:-$(env_get DOMAIN | cut -d, -f1 | tr -d ' ')}
[ -n "$domain" ] && [ "$domain" != ":80" ] || die "Indiquez le domaine :  sudo bash deploy/accounts.sh tahaddiacademy.io"
API="http://127.0.0.1:$(env_get APP_PORT | grep . || echo 4000)/api"
FILE=/root/tahaddi-comptes.txt
umask 077
[ -f "$FILE" ] || printf '# Tahaddi Academy Kids — comptes de l'"'"'équipe (%s)\n# rôle | identifiant | mot de passe\n' "$(date +%F)" > "$FILE"

newpass() { openssl rand -base64 24 | tr -dc 'A-Za-z0-9' | cut -c1-16; }
exists()  { [ "$(psql_db -tAc "select count(*) from users where lower(email)=lower('$1') or lower(username)=lower('$1')" </dev/null | tr -d '[:space:]')" != 0 ]; }
api()     { local m=$1 p=$2 body=$3 tok=${4:-}; curl -fsS -X "$m" "$API$p" -H 'Content-Type: application/json' ${tok:+-H "Authorization: Bearer $tok"} ${body:+-d "$body"}; }
login()   { api POST /auth/login "$(jq -nc --arg e "$1" --arg p "$2" '{email:$e,password:$p}')" | jq -r .token; }
save()    { printf '%-11s | %-34s | %s\n' "$1" "$2" "$3" >> "$FILE"; ok "$1 : $2"; }

# ---- administrateur (outil serveur, sans passer par le web)
ADMIN="admin@$domain"
admin_pass=$(grep -E "^ADMIN +\| $ADMIN " "$FILE" | awk -F'|' '{gsub(/ /,"",$3); print $3}' | head -n1 || true)
if ! exists "$ADMIN"; then
  admin_pass=$(newpass)
  app_run node dist/manage.js admin "$ADMIN" "$admin_pass" "إدارة أكاديمية تحدي" >/dev/null
  save ADMIN "$ADMIN" "$admin_pass"
elif [ -z "$admin_pass" ]; then
  # exists but its password is not in the file: give it a new one, written to the file
  admin_pass=$(newpass)
  app_run node dist/manage.js admin "$ADMIN" "$admin_pass" >/dev/null
  save ADMIN "$ADMIN" "$admin_pass"
else
  warn "administrateur $ADMIN existe déjà : inchangé"
fi

# the other accounts are created through the application itself, as the administrator would
TOKEN=$(login "$ADMIN" "$admin_pass")
[ -n "$TOKEN" ] && [ "$TOKEN" != null ] || die "Connexion de l'administrateur impossible."

staff() { # role email name label
  if exists "$2"; then warn "$4 $2 existe déjà : inchangé"; return; fi
  local p; p=$(newpass)
  api POST /admin/users "$(jq -nc --arg r "$1" --arg e "$2" --arg n "$3" --arg p "$p" '{role:$r,email:$e,fullName:$n,password:$p,region:"تونس"}')" "$TOKEN" >/dev/null
  save "$1" "$2" "$p"
}
staff ADMIN   "direction@$domain"  "مدير أكاديمية تحدي" "administrateur"
staff TEACHER "formateur@$domain"  "فريق التكوين"        "formateur"
staff TEACHER "enseignant@$domain" "فريق التدريس"        "enseignant"
staff PARENT  "parent@$domain"     "ولي تجربة"           "parent"

# ---- partenaire (centre) : candidature puis validation par l'administration
PARTNER="partenaire@$domain"
if exists "$PARTNER"; then warn "partenaire $PARTNER existe déjà : inchangé"
else
  p=$(newpass)
  api POST /partners/apply "$(jq -nc --arg e "$PARTNER" --arg p "$p" '{fullName:"مركز تحدي الشريك",email:$e,password:$p,phone:"+21600000000",organization:"أكاديمية تحدي — مركز شريك",kind:"CENTER",region:"تونس"}')" >/dev/null
  uid=$(psql_db -tAc "select id from users where lower(email)=lower('$PARTNER')" </dev/null | tr -d '[:space:]')
  pid=$(api GET "/partners/admin/all" "" "$TOKEN" | jq -r --arg u "$uid" '.[] | select(.userId == $u) | .id' | head -n1)
  [ -n "$pid" ] && api PUT "/partners/admin/$pid" '{"status":"APPROVED","discountPercent":20}' "$TOKEN" >/dev/null || warn "partenaire créé mais à valider dans l'administration"
  save PARTNER "$PARTNER" "$p"
fi

# ---- élève, rattaché au compte parent (il se connecte avec son nom d'utilisateur)
if exists eleve; then warn "élève eleve existe déjà : inchangé"
else
  pp=$(grep -E "^PARENT +\| parent@$domain " "$FILE" | awk -F'|' '{gsub(/ /,"",$3); print $3}' || true)
  if [ -n "$pp" ]; then
    ptok=$(login "parent@$domain" "$pp")
    p=$(newpass)
    api POST /parent/children "$(jq -nc --arg p "$p" '{fullName:"تلميذ تجربة",age:8,username:"eleve",password:$p}')" "$ptok" >/dev/null
    save STUDENT "eleve" "$p"
  else
    warn "élève non créé : mot de passe du parent inconnu"
  fi
fi

echo
ok "Identifiants enregistrés dans $FILE (lisible par root seulement) :  sudo cat $FILE"
