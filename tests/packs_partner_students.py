"""Priced packs of existing courses + admin view of partners' students.

Run:  python tests/packs_partner_students.py   (backend on :4000 with seed data)
"""
import os, json, random, sys, urllib.error, urllib.parse, urllib.request

B = os.environ.get("TAHADDI_API", "http://localhost:4000/api")
results = []


def req(m, p, b=None, t=None):
    r = urllib.request.Request(B + urllib.parse.quote(p, safe="/?=&:-_.%"), data=json.dumps(b).encode() if b is not None else None, method=m)
    r.add_header("Content-Type", "application/json")
    if t:
        r.add_header("Authorization", "Bearer " + t)
    try:
        with urllib.request.urlopen(r, timeout=60) as x:
            raw = x.read().decode("utf-8")
            return x.status, json.loads(raw) if raw else None
    except urllib.error.HTTPError as e:
        raw = e.read().decode("utf-8")
        try:
            return e.code, json.loads(raw)
        except Exception:
            return e.code, raw


def check(name, ok, info=""):
    results.append((name, bool(ok)))
    print(("PASS " if ok else "FAIL ") + name + (f"  [{info}]" if info != "" else ""), flush=True)


def login(e, p):
    return req("POST", "/auth/login", {"email": e, "password": p})[1].get("token")


A, P, S, K = login("admin@tahaddi.kids", "admin123"), login("parent@tahaddi.kids", "parent123"), login("student@tahaddi.kids", "student123"), login("amine", "kid123")
tag = str(random.randint(1000, 9999))

# ---- priced pack bundling existing courses of a whole track
s, dev = req("GET", "/courses/public?track=DEVELOPMENT")
ids = [c["id"] for c in dev[:3]]
s, pk = req("POST", "/packages", {"title": f"باقة التطوير الشاملة {tag}", "description": "كل دورات المهارات العقلية والذكية", "track": "DEVELOPMENT",
                                  "price": 49.9, "oldPrice": 75, "billing": "MONTHLY", "published": True, "courseIds": ids, "hacked": "x"}, t=A)
check("admin creates a priced pack of existing courses", s in (200, 201) and pk["price"] == 49.9 and pk["oldPrice"] == 75 and pk["billing"] == "MONTHLY" and pk["courseCount"] == 3,
      {k: pk.get(k) for k in ("price", "oldPrice", "billing", "track", "courseCount")} if isinstance(pk, dict) else pk)
s, pub = req("GET", "/packages/public")
mine = next((x for x in pub if x["id"] == pk["id"]), None)
check("pack is public with its price", mine and mine["price"] == 49.9 and mine["subjectId"] is None, mine and mine["price"])
s, up = req("PUT", f"/packages/{pk['id']}", {"price": -5, "billing": "WEEKLY"}, t=A)
check("negative price -> 0, unknown billing ignored", s == 200 and up["price"] == 0 and up["billing"] == "MONTHLY",
      {k: up.get(k) for k in ("price", "billing")} if isinstance(up, dict) else up)
req("PUT", f"/packages/{pk['id']}", {"price": 30}, t=A)
s, up = req("PUT", f"/packages/{pk['id']}", {"oldPrice": 20}, t=A)
check("old price below the current price is dropped", s == 200 and up["price"] == 30 and up["oldPrice"] is None, {k: up.get(k) for k in ("price", "oldPrice")} if isinstance(up, dict) else up)
s, up = req("PUT", f"/packages/{pk['id']}", {"price": 0}, t=A)
check("price 0 = free pack", s == 200 and up["price"] == 0, up.get("price") if isinstance(up, dict) else up)
s, _ = req("POST", "/packages", {"title": "x", "price": 10}, t=P)
check("only the admin creates packs", s == 403, s)

# the pack locks its courses until the admin approves the request (as before)
s, c = req("GET", f"/courses/{ids[0]}", t=S)
check("course inside a published pack is locked for a student", c.get("locked") is True, c.get("locked"))
s, r = req("POST", f"/packages/{pk['id']}/request", {}, t=S)
s, reqs = req("GET", "/packages/admin/requests?status=PENDING", t=A)
mine_r = next((x for x in reqs if x["package"]["id"] == pk["id"]), None) if isinstance(reqs, list) else None
check("request shows the pack price to the admin", mine_r is not None and "price" in mine_r["package"], mine_r and mine_r["package"].get("price"))
req("DELETE", f"/packages/{pk['id']}", t=A)  # clean up: unlocks the courses again
s, c = req("GET", f"/courses/{ids[0]}", t=S)
check("deleting the pack unlocks its courses", c.get("locked") is False, c.get("locked"))

# ---- partners' students
s, d = req("GET", "/partners/admin/students", t=A)
amine = next((x for x in d.get("students", []) if x["username"] == "amine"), None) if isinstance(d, dict) else None
check("admin lists all partners' students", s == 200 and amine and amine["partner"]["organization"] == "روضة النجاح" and amine["group"]["name"],
      f"{len(d.get('students', []))} students, partners {[p['organization'] for p in d.get('partners', [])][:4]}" if isinstance(d, dict) else d)
check("each student has progress + last test fields", amine and "lessonsDone" in amine and "lastTest" in amine, amine)
najah = next(p for p in d["partners"] if p["organization"] == "روضة النجاح")
s, d2 = req("GET", f"/partners/admin/students?partnerId={najah['id']}", t=A)
check("filter by partner", s == 200 and all(x["partner"]["id"] == najah["id"] for x in d2["students"]) and len(d2["students"]) >= 2, len(d2["students"]))
s, d3 = req("GET", "/partners/admin/students?q=salma", t=A)
check("search by name / username", s == 200 and [x["username"] for x in d3["students"]] == ["salma"], [x["username"] for x in d3["students"]])
s, _ = req("GET", "/partners/admin/students", t=K)
check("students cannot see the list", s == 403, s)

ok = sum(1 for _, r in results if r)
print(f"\n{ok}/{len(results)} checks passed")
for n, r in results:
    if not r:
        print("  FAILED:", n)
sys.exit(0 if ok == len(results) else 1)
