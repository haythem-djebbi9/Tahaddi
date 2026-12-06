"""Regression test of the core flows (needs the backend on :4000 with the seed data).

Run:  python tests/regression.py
Covers: auth & roles, teacher course/lessons/AI quiz, parent -> child accounts, progress, packages gating,
book orders (guest + tracking + admin workflow + stock), kids AI games (7 types) with hints and history.
"""
import os, json, random, sys, time, urllib.error, urllib.parse, urllib.request

B = os.environ.get("TAHADDI_API", "http://localhost:4000/api")
results = []


def req(m, p, b=None, t=None, timeout=60):
    r = urllib.request.Request(B + urllib.parse.quote(p, safe="/?=&:-_.%"), data=json.dumps(b).encode() if b is not None else None, method=m)
    r.add_header("Content-Type", "application/json")
    if t:
        r.add_header("Authorization", "Bearer " + t)
    try:
        with urllib.request.urlopen(r, timeout=timeout) as x:
            body = x.read().decode("utf-8")
            return x.status, json.loads(body) if body else None
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8")
        try:
            return e.code, json.loads(body)
        except Exception:
            return e.code, body


def check(name, ok, info=""):
    results.append((name, bool(ok)))
    print(("PASS " if ok else "FAIL ") + name + (f"  [{info}]" if info != "" else ""), flush=True)


def login(e, p):
    s, b = req("POST", "/auth/login", {"email": e, "password": p})
    return b.get("token") if isinstance(b, dict) else None


tag = str(random.randint(1000, 9999))
A, T, P, S = (login("admin@tahaddi.kids", "admin123"), login("teacher@tahaddi.kids", "teacher123"),
              login("parent@tahaddi.kids", "parent123"), login("student@tahaddi.kids", "student123"))
check("demo logins", all([A, T, P, S]))
s, _ = req("POST", "/auth/login", {"email": "admin@tahaddi.kids", "password": "wrong"})
check("wrong password -> 401", s == 401, s)
s, _ = req("GET", "/admin/overview", t=S)
check("student blocked from admin", s == 403, s)

# ---- teacher: course + lessons + AI quiz
s, c = req("POST", "/courses", {"title": f"دورة انحدار {tag}", "description": "دورة اختبار لمسار التأسيس", "program": "NUMBERS", "published": True}, t=T)
check("teacher creates a public course", s in (200, 201) and c["visibility"] == "PUBLIC" and isinstance(c.get("seoScore"), int), s)
cid = c["id"]
s, l1 = req("POST", f"/courses/{cid}/lessons", {"title": "نعدّ إلى عشرة", "content": "نعدّ الأشياء من 1 إلى 10 ونكتب الأعداد."}, t=T)
s, l2 = req("POST", f"/courses/{cid}/lessons", {"title": "الجمع", "content": "نجمع عددين صغيرين: 2 + 3 = 5."}, t=T)
check("teacher adds 2 lessons", l1.get("id") and l2.get("id"))
s, _ = req("PUT", f"/courses/lessons/{l1['id']}", {"title": "نعدّ من 1 إلى 10"}, t=T)
check("teacher edits own lesson", s == 200, s)
s, q = req("POST", f"/games/generate/lesson/{l1['id']}", {"type": "QUIZ", "count": 3}, t=T, timeout=90)
check("AI quiz from a lesson", s in (200, 201) and q["content"].get("questions"), f"ai={q.get('aiGenerated')}" if isinstance(q, dict) else q)

# ---- parent -> child
s, ch = req("POST", "/parent/children", {"fullName": f"طفل {tag}", "age": 7, "username": f"reg{tag}", "password": "kid12345"}, t=P)
check("parent creates a child account", s in (200, 201), s)
K = login(f"reg{tag}", "kid12345")
s, _ = req("POST", "/student/enroll", {"courseId": cid}, t=K)
s2, _ = req("POST", "/progress/complete", {"lessonId": l1["id"], "score": 100}, t=K)
s3, my = req("GET", "/student/courses", t=K)
row = next((x for x in my if x["id"] == cid), {})
check("child enrolls, completes a lesson, 50%", s in (200, 201) and s2 in (200, 201) and row.get("percent") == 50, row.get("percent"))
s, sub = req("POST", f"/games/{q['id']}/submit", {"answers": {i: x["answerIndex"] for i, x in enumerate(q["content"]["questions"])}}, t=K)
check("child scores 100% on the quiz", s in (200, 201) and sub["percent"] == 100, sub)
s, kids = req("GET", "/parent/children", t=P)
kid = next(k for k in kids if (k.get("student") or k).get("username") == f"reg{tag}")
s, ov = req("GET", f"/parent/children/{(kid.get('student') or kid)['id']}", t=P)
check("parent sees the child report", s == 200 and ov.get("stats"), s)
req("DELETE", f"/parent/children/{(kid.get('student') or kid)['id']}", t=P)  # unlink the test child from the demo parent

# ---- packages gating
s, packs = req("GET", "/packages/public")
math = next((x for x in packs if "الرياضيات" in x["title"]), None)
s, mc = req("GET", f"/courses/{math['courses'][0]['id']}", t=K)
check("package course locked for a new child", mc.get("locked") is True, mc.get("locked"))

# ---- book orders
s, prods = req("GET", "/products/public")
book = next(p for p in prods if p["category"] == "BOOK" and p["stock"] >= 3)
base = {"customerName": "عميل انحدار", "phone": "20 123 456", "governorate": "تونس", "city": "تونس", "address": "نهج الحرية عدد 3"}
s, o = req("POST", "/orders", {**base, "items": [{"productId": book["id"], "qty": 2, "price": 0.001}]})
check("guest order (prices from DB)", s in (200, 201) and abs(float(o["subtotal"]) - float(book["price"]) * 2) < 0.001, o.get("number") if isinstance(o, dict) else o)
s, tr = req("GET", f"/orders/track?number={o['number']}&phone=20123456")
check("order tracking", s == 200, s)
for st in ("CONFIRMED", "SHIPPED", "DELIVERED"):
    s, u = req("PUT", f"/orders/admin/{o['id']}", {"status": st}, t=A)
check("admin moves the order to DELIVERED", u.get("status") == "DELIVERED", u.get("status"))
before = next(p for p in req("GET", "/products/all", t=A)[1] if p["id"] == book["id"])["stock"]
req("PUT", f"/orders/admin/{o['id']}", {"status": "CANCELLED"}, t=A)
after = next(p for p in req("GET", "/products/all", t=A)[1] if p["id"] == book["id"])["stock"]
check("cancel gives the stock back", after == before + 2, f"{before} -> {after}")

# ---- kids AI games, all types
for ty in ["QUIZ", "TRUEFALSE", "MATCH", "MEMORY", "ORDER", "WORD", "STORY"]:
    t0 = time.time()
    s, g = req("POST", "/games/kids", {"theme": "الحيوانات والطبيعة", "type": ty, "count": 4}, t=S, timeout=90)
    c_ = g.get("content", {}) if isinstance(g, dict) else {}
    if ty == "QUIZ":
        ans = {i: x["answerIndex"] for i, x in enumerate(c_.get("questions", []))}
    elif ty == "STORY":
        ans = {i: x["answerIndex"] for i, x in enumerate(c_.get("scenes", []))}
    elif ty == "TRUEFALSE":
        ans = {i: x["answer"] for i, x in enumerate(c_.get("statements", []))}
    elif ty == "MATCH":
        ans = {i: x["right"] for i, x in enumerate(c_.get("pairs", []))}
    else:
        n = len(c_.get("pairs") or c_.get("items") or c_.get("words") or [])
        ans = {"score": n, "total": n}
    s2, r = req("POST", f"/games/{g['id']}/submit", {"answers": ans}, t=S) if isinstance(g, dict) and g.get("id") else (0, {})
    check(f"kids game {ty}: generate + 100%", s in (200, 201) and r.get("percent") == 100, f"ai={g.get('aiGenerated')} {time.time() - t0:.1f}s" if isinstance(g, dict) else g)
s, h = req("POST", f"/games/{g['id']}/hint", {"index": 0}, t=S, timeout=60)
check("AI hint", s in (200, 201) and h.get("hint"), h.get("hint") if isinstance(h, dict) else h)
s, rec = req("GET", "/games/my/recent", t=S)
check("recent games", s == 200 and len(rec) >= 7, len(rec) if isinstance(rec, list) else rec)

req("DELETE", f"/courses/{cid}", t=T)
ok = sum(1 for _, r in results if r)
print(f"\n{ok}/{len(results)} checks passed")
for n, r in results:
    if not r:
        print("  FAILED:", n)
sys.exit(0 if ok == len(results) else 1)
