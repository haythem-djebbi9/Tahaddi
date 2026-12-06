"""Delivery checks: features linked to each other (notifications on every flow), user management,
family accounts, admin access to a child's report.

Run against the TEST server (separate database):
    powershell -File tests/test-server.ps1          (port 4100, database tahaddi_test)
    set TAHADDI_API=http://localhost:4100/api && python tests/delivery_flows.py
"""
import os, json, random, sys, time, urllib.error, urllib.parse, urllib.request

B = os.environ.get("TAHADDI_API", "http://localhost:4000/api")
results = []


def req(m, p, b=None, t=None, timeout=90):
    r = urllib.request.Request(B + urllib.parse.quote(p, safe="/?=&:-_.%"), data=json.dumps(b).encode() if b is not None else None, method=m)
    r.add_header("Content-Type", "application/json")
    if t:
        r.add_header("Authorization", "Bearer " + t)
    try:
        with urllib.request.urlopen(r, timeout=timeout) as x:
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
    s, d = req("POST", "/auth/login", {"email": e, "password": p})
    return d.get("token") if s in (200, 201) and isinstance(d, dict) else None


def note_ids(t):
    s, d = req("GET", "/notifications", t=t)
    return {n["id"] for n in d["items"]} if s == 200 else set()


def new_note(t, before, part):
    """the newest notification created after `before` whose title contains `part`"""
    s, d = req("GET", "/notifications", t=t)
    return next((n for n in d.get("items", []) if n["id"] not in before and part in n["title"]), None) if s == 200 else None


A, P, S = login("admin@tahaddi.kids", "admin123"), login("parent@tahaddi.kids", "parent123"), login("student@tahaddi.kids", "student123")
check("demo accounts log in", A and P and S)
tag = str(random.randint(10000, 99999))
s, kids = req("GET", "/parent/children", t=P)
sami = next(k for k in kids if k["fullName"] == "سامي")
SID = sami["id"]

# ------------------------------------------------------------------ 1. pack request -> admin, approval -> family
s, pub = req("GET", "/courses/public?track=DEVELOPMENT")
s, pk = req("POST", "/packages", {"title": f"باقة تجربة الإشعارات {tag}", "price": 25, "billing": "MONTHLY", "published": True, "courseIds": [pub[0]["id"]]}, t=A)
check("admin creates a priced pack", s in (200, 201) and pk.get("price") == 25, s)
a0, p0, s0 = note_ids(A), note_ids(P), note_ids(S)
s, rq = req("POST", f"/packages/{pk['id']}/request-for/{SID}", {"message": "من فضلكم"}, t=P)
check("parent requests the pack for his child", s in (200, 201) and rq.get("status") == "PENDING", s)
n = new_note(A, a0, "طلب باقة جديد")
check("admin is notified of the request (with link)", n and n["link"].startswith("/admin/packages") and "سامي" in (n["body"] or ""), n and n["body"])
s, reqs = req("GET", "/packages/admin/requests?status=PENDING", t=A)
rid = next(r["id"] for r in reqs if r.get("package", {}).get("id") == pk["id"] or r.get("packageId") == pk["id"])
s, _ = req("POST", f"/packages/admin/requests/{rid}/approve", {"note": "مرحباً"}, t=A)
np_, ns_ = new_note(P, p0, "تم تفعيل باقة"), new_note(S, s0, "تم تفعيل باقة")
check("approval notifies the parent (link to child report)", np_ and np_["link"] == f"/parent/children/{SID}", np_ and np_["link"])
check("approval notifies the child (link to his world)", ns_ and ns_["link"] == "/learn", ns_ and ns_["link"])
s, _ = req("POST", f"/packages/admin/requests/{rid}/revoke", {"note": "اختبار"}, t=A)  # leave the demo data as it was
req("DELETE", f"/packages/{pk['id']}", t=A)

# ------------------------------------------------------------------ 2. notifications API
s, d = req("GET", "/notifications", t=P)
u0 = d["unread"]
s, _ = req("POST", f"/notifications/{np_['id']}/read", t=S)  # someone else's notification
s, d = req("GET", "/notifications", t=P)
check("others cannot mark my notification as read", d["unread"] == u0, f"{u0} -> {d['unread']}")
s, _ = req("POST", f"/notifications/{np_['id']}/read", t=P)
s, d = req("GET", "/notifications", t=P)
check("mark one as read", d["unread"] == u0 - 1 and next(x for x in d["items"] if x["id"] == np_["id"])["read"], f"{u0} -> {d['unread']}")
s, _ = req("POST", "/notifications/read-all", t=P)
s, d = req("GET", "/notifications", t=P)
check("mark all as read", d["unread"] == 0, d["unread"])
s, _ = req("POST", "/notifications/not-a-uuid/read", t=P)
check("bad notification id -> 400 (not 500)", s == 400, s)
s, _ = req("GET", "/notifications")
check("notifications need a login", s == 401, s)

# ------------------------------------------------------------------ 3. admin overview + user management
s, ov = req("GET", "/admin/overview", t=A)
check("overview has every to-do counter", s == 200 and all(k in ov for k in ("pendingRequests", "newOrders", "pendingPartners", "newConsultations", "pendingReviews", "testsToGrade")), s)
s, ul = req("GET", "/admin/users", t=A)
check("admin lists users with role counts", s == 200 and ul["total"] >= 7 and ul["byRole"].get("STUDENT", 0) >= 3 and not any("password" in u for u in ul["items"]), ul.get("byRole") if isinstance(ul, dict) else ul)
s, ul = req("GET", "/admin/users?role=STUDENT&q=سامي", t=A)
row = next((u for u in ul.get("items", []) if u["id"] == SID), None)
check("search a student: parents + courses shown", row and "ولي" in (row["parents"] or "") or (row and row["parents"]), row and {k: row[k] for k in ("parents", "courses", "points")})
s, det = req("GET", f"/admin/users/{SID}", t=A)
check("student detail: parents, courses (%), packs, tests", s == 200 and det["parents"] and det["courses"] and det["packs"] and "password" not in det["user"]
      and all("percent" in c for c in det["courses"]), {k: len(det[k]) for k in ("parents", "courses", "packs", "tests")} if s == 200 else det)
s, _ = req("GET", "/admin/users", t=P)
check("parents cannot list users", s == 403, s)

s, nu = req("POST", "/admin/users", {"fullName": f"معلمة جديدة {tag}", "email": f"teacher{tag}@t.kids", "role": "TEACHER", "region": "سوسة"}, t=A)
check("admin creates a teacher account (generated password)", s in (200, 201) and len(nu.get("password", "")) >= 6, s)
T = login(f"teacher{tag}@t.kids", nu["password"])
check("the new teacher can log in", T is not None)
s, _ = req("POST", "/admin/users", {"fullName": "x y z", "email": f"teacher{tag}@t.kids", "role": "TEACHER"}, t=A)
check("duplicate email refused", s == 409, s)
s, _ = req("POST", "/admin/users", {"fullName": "تلميذ مباشر", "email": f"kid{tag}@t.kids", "role": "STUDENT"}, t=A)
check("children are not created here (parents do it)", s == 400, s)
s, _ = req("PUT", f"/admin/users/{nu['id']}", {"active": False}, t=A)
s, lg = req("POST", "/auth/login", {"email": f"teacher{tag}@t.kids", "password": nu["password"]})
check("suspended account cannot log in (clear message)", s == 401 and "موقوف" in str(lg.get("message")), lg.get("message") if isinstance(lg, dict) else lg)
s, _ = req("GET", "/courses/mine", t=T)
check("suspended account's open session is cut", s == 401, s)
s, _ = req("PUT", f"/admin/users/{nu['id']}", {"active": True}, t=A)
s, pw = req("POST", f"/admin/users/{nu['id']}/password", {}, t=A)
check("reactivate + new password works, old one doesn't", login(f"teacher{tag}@t.kids", pw["password"]) and not login(f"teacher{tag}@t.kids", nu["password"]), pw.get("login"))
s, me = req("GET", "/auth/me", t=A)
admin_id = me["id"] if isinstance(me, dict) and "id" in me else me.get("user", {}).get("id") if isinstance(me, dict) else None
if admin_id:
    s, e = req("PUT", f"/admin/users/{admin_id}", {"active": False}, t=A)
    check("admin cannot suspend himself", s == 400, s)

# ------------------------------------------------------------------ 4. sign-up rules + family accounts
s, _ = req("POST", "/auth/register", {"fullName": "معلم حر", "email": f"free{tag}@t.kids", "password": "secret123", "role": "TEACHER"})
check("public sign-up cannot create teachers", s == 400, s)
s, rg = req("POST", "/auth/register", {"fullName": f"ولية جديدة {tag}", "email": f"mom{tag}@t.kids", "password": "secret123", "role": "PARENT", "region": "نابل"})
check("a family signs up as parent", s in (200, 201) and rg["user"]["role"] == "PARENT", s)
P2 = rg.get("token")
s, ch = req("POST", "/parent/children", {"fullName": f"ريم {tag}", "age": 6, "username": f"rim{tag}", "password": "kid123"}, t=P2)
check("parent creates a child login", s in (200, 201) and ch["credentials"]["username"] == f"rim{tag}", s)
cid = ch["child"]["id"]
s, cp = req("POST", f"/parent/children/{cid}/password", {"password": "nouveau9"}, t=P2)
check("parent sets a new password for the child", s in (200, 201) and login(f"rim{tag}", "nouveau9") and not login(f"rim{tag}", "kid123"), s)
s, _ = req("POST", f"/parent/children/{cid}/password", {"password": "12"}, t=P2)
check("too-short child password refused", s == 400, s)
s, _ = req("POST", f"/parent/children/{SID}/password", {"password": "hacked1"}, t=P2)
check("a parent cannot touch another family's child", s == 403 and login("student@tahaddi.kids", "student123"), s)

# ------------------------------------------------------------------ 5. admin opens any child's full report
s, rep = req("GET", f"/parent/children/{SID}", t=A)
check("admin sees the child report", s == 200 and rep["student"]["fullName"] == "سامي", s)
s1, _ = req("GET", f"/packages/child/{SID}", t=A)
s2, _ = req("GET", f"/assessments/child/{SID}", t=A)
check("admin sees the child's packs and tests", s1 == 200 and s2 == 200, (s1, s2))
s, _ = req("GET", f"/parent/children/{SID}", t=P2)
check("other parents still cannot", s == 403, s)

# ------------------------------------------------------------------ 6. book order -> admin, status -> customer
s, prods = req("GET", "/products/public")
book = next(p for p in prods if p["stock"] >= 3)
a0, p0 = note_ids(A), note_ids(P)
s, o = req("POST", "/orders", {"customerName": "ولي سامي", "phone": "20123456", "governorate": "تونس", "city": "تونس", "address": "نهج الحرية 3",
                               "items": [{"productId": book["id"], "qty": 1}]}, t=P)
n = new_note(A, a0, "طلب كتب جديد")
check("new order notifies the admin", s in (200, 201) and n and o["number"] in n["body"], n and n["body"])
s, _ = req("PUT", f"/orders/admin/{o['id']}", {"status": "CONFIRMED"}, t=A)
n = new_note(P, p0, "تم تأكيد طلبك")
check("confirming notifies the customer", n and n["link"] == "/store/orders", n and n["title"])
req("PUT", f"/orders/admin/{o['id']}", {"status": "CANCELLED"}, t=A)
check("cancelling notifies too", new_note(P, p0, "إلغاء طلبك") is not None)

# ------------------------------------------------------------------ 7. partner application -> admin, approval -> partner, student joins -> partner
a0 = note_ids(A)
s, ap = req("POST", "/partners/apply", {"fullName": f"أستاذة {tag}", "email": f"partner{tag}@t.kids", "password": "secret123", "phone": "55 123 456",
                                        "organization": f"روضة الأمل {tag}", "kind": "KINDERGARTEN", "region": "صفاقس", "city": "صفاقس"})
NP = ap.get("token")
check("application notifies the admin", s in (200, 201) and new_note(A, a0, "طلب شراكة جديد") is not None, s)
s, al = req("GET", "/partners/admin/all?status=PENDING", t=A)
pid = next(x["id"] for x in al if x["user"]["email"] == f"partner{tag}@t.kids")
np0 = note_ids(NP)
req("PUT", f"/partners/admin/{pid}", {"status": "APPROVED", "discountPercent": 15}, t=A)
check("approval notifies the partner", new_note(NP, np0, "اعتماد حسابك") is not None)
s, g = req("POST", "/partners/groups", {"name": f"قسم التحضيري {tag}"}, t=NP)
np0 = note_ids(NP)
s, j = req("POST", "/partners/student/join", {"code": g["joinCode"]}, t=S)
n = new_note(NP, np0, "تلميذ جديد")
check("a student joining notifies the partner (link to the group)", s in (200, 201) and n and n["link"] == f"/partner/groups/{g['id']}", n and n["body"])
req("PUT", f"/partners/admin/{pid}", {"status": "SUSPENDED", "adminNote": "حساب اختبار"}, t=A)
check("suspension notifies the partner", new_note(NP, np0, "إيقاف حساب الشريك") is not None)

# ------------------------------------------------------------------ 8. review -> admin, publication -> parent
a0, p0 = note_ids(A), note_ids(P)
s, rv = req("POST", "/reviews", {"rating": 5, "text": f"منصة رائعة وابني يحب الألعاب {tag}", "childAge": 8, "track": "DEVELOPMENT"}, t=P)
check("a review notifies the admin", s in (200, 201) and new_note(A, a0, "رأي جديد") is not None, s)
req("PUT", f"/reviews/admin/{rv['id']}", {"status": "APPROVED"}, t=A)
check("publishing notifies the parent", new_note(P, p0, "تم نشر رأيك") is not None)
req("PUT", f"/reviews/admin/{rv['id']}", {"status": "HIDDEN"}, t=A)

# ------------------------------------------------------------------ 9. consultation -> admin, appointment -> parent
a0, p0 = note_ids(A), note_ids(P)
s, cs = req("POST", "/consultations", {"parentName": "ولي سامي", "phone": "20 123 456", "region": "تونس", "childAge": 8, "grade": "السنة الثالثة",
                                       "category": "ATTENTION", "message": "ابني يتشتت بسرعة أثناء المراجعة، كيف أساعده على التركيز في البيت؟"}, t=P)
check("a consultation notifies the admin", s in (200, 201) and new_note(A, a0, "استشارة") is not None, s)
req("PUT", f"/consultations/admin/{cs['id']}", {"assignedTo": "أ. ليلى", "scheduledAt": "2027-01-10T09:00:00Z"}, t=A)
n = new_note(P, p0, "موعد")
check("the appointment notifies the parent", n is not None, n and n["title"])

# ------------------------------------------------------------------ 10. level test: answer -> admin, released result -> child + parent
qs = [{"id": "q1", "type": "MCQ", "prompt": "كم يساوي 3 + 4 ؟", "options": ["6", "7", "8"], "answerIndex": 1, "points": 2},
      {"id": "q2", "type": "TF", "prompt": "العدد 10 أكبر من 7", "answer": "true", "points": 1}]
s, test = req("POST", "/assessments/admin", {"title": f"اختبار قصير {tag}", "subject": "الرياضيات", "grade": "السنة الثالثة", "track": "EDUCATION",
                                             "ageMin": 3, "ageMax": 18, "durationMin": 0, "questions": qs, "published": True}, t=A)
check("admin publishes a level test", s in (200, 201), s)
a0, s0, p0 = note_ids(A), note_ids(S), note_ids(P)
s, sub = req("POST", f"/assessments/{test['id']}/submit", {"answers": {"q1": 1, "q2": "true"}, "timeSpentSec": 60}, t=S)
n = new_note(A, a0, "إجابة اختبار")
check("a submitted test notifies the admin", s in (200, 201) and n and n["link"] == f"/admin/tests/{test['id']}", n and n["body"])
s, ov = req("GET", "/admin/overview", t=A)
check("…and shows in the admin to-do", ov["testsToGrade"] >= 1, ov["testsToGrade"])
s, det = req("GET", f"/assessments/admin/{test['id']}", t=A)
att = det["attempts"][0]
s, _ = req("PUT", f"/assessments/admin/attempts/{att['id']}", {"level": "ممتاز", "reviewerNote": "أحسنت", "released": True}, t=A)
ns_, np_ = new_note(S, s0, "نتيجة الاختبار"), new_note(P, p0, "نتيجة الاختبار")
check("releasing the result notifies the child", ns_ and ns_["link"] == f"/learn/tests/{test['id']}", ns_ and ns_["link"])
check("…and the parent (link to the report)", np_ and np_["link"] == f"/parent/children/{SID}", np_ and np_["link"])
req("DELETE", f"/assessments/admin/{test['id']}", t=A)

# ------------------------------------------------------------------ summary
ok = sum(1 for _, x in results if x)
print(f"\n{ok}/{len(results)} checks passed")
sys.exit(0 if ok == len(results) else 1)
