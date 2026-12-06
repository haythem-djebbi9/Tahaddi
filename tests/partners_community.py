"""End-to-end test of tracks, partners, community (reviews, consultations, salons), regions, stats and track AI tools."""
import os, json, random, time, urllib.request, urllib.error, urllib.parse

B = os.environ.get("TAHADDI_API", "http://localhost:4000/api")
results = []


def req(m, p, b=None, t=None, timeout=60, raw=False):
    d = json.dumps(b).encode() if b is not None else None
    r = urllib.request.Request(B + urllib.parse.quote(p, safe="/?=&:-_.%"), data=d, method=m)
    r.add_header("Content-Type", "application/json")
    if t:
        r.add_header("Authorization", "Bearer " + t)
    try:
        with urllib.request.urlopen(r, timeout=timeout) as x:
            body = x.read().decode("utf-8")
            if raw:
                return x.status, body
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


tag = str(random.randint(10000, 99999))
A = login("admin@tahaddi.kids", "admin123")
P = login("parent@tahaddi.kids", "parent123")
S = login("student@tahaddi.kids", "student123")
PT = login("partner@tahaddi.kids", "partner123")
check("demo logins (admin, parent, student, partner)", all([A, P, S, PT]))

# ---------------- security: no self-made admins / partners via /auth/register
s, _ = req("POST", "/auth/register", {"email": f"x{tag}@t.kids", "password": "abcd1234", "fullName": "x", "role": "ADMIN"})
check("register as ADMIN refused", s == 400, s)
s, _ = req("POST", "/auth/register", {"email": f"y{tag}@t.kids", "password": "abcd1234", "fullName": "y", "role": "PARTNER"})
check("register as PARTNER via /auth refused", s == 400, s)
s, r = req("POST", "/auth/register", {"email": f"p{tag}@t.kids", "password": "abcd1234", "fullName": "ولي تجربة", "role": "PARENT", "region": "نابل"})
check("parent registers with region", s in (200, 201) and r["user"].get("region") == "نابل", r.get("user", {}).get("region") if isinstance(r, dict) else r)

# ---------------- tracks
s, tr = req("GET", "/programs/tracks")
check("3 tracks with programs", s == 200 and [t["key"] for t in tr] == ["DEVELOPMENT", "FOUNDATION", "EDUCATION"],
      {t["label"]: [p["label"] for p in t["programs"]] for t in tr} if s == 200 else s)
s, f = req("GET", "/courses/public?track=FOUNDATION")
check("foundation track lists reading + numbers", s == 200 and {c["program"] for c in f} >= {"READING", "NUMBERS"}, [c["title"][:25] for c in f])
s, e = req("GET", "/courses/public?track=EDUCATION")
check("education track = curriculum courses", s == 200 and e and all(c["program"] == "CURRICULUM" for c in e), len(e))
s, allc = req("GET", "/courses/public")
check("group-only courses hidden from public catalogue", all(c["visibility"] == "PUBLIC" for c in allc), len(allc))

# ---------------- partner application -> admin approval
s, ap = req("POST", "/partners/apply", {"fullName": "معلمة تجربة", "email": f"partner{tag}@t.kids", "password": "secret123", "phone": "55 123 456",
                                        "organization": f"مركز تجربة {tag}", "kind": "CENTER", "region": "سوسة", "city": "سوسة"})
check("partner applies (account created)", s in (200, 201) and ap.get("token") and ap["user"]["role"] == "PARTNER", s)
NP = ap.get("token") if isinstance(ap, dict) else None
s, me = req("GET", "/partners/me", t=NP)
check("new partner is PENDING", s == 200 and me["profile"]["status"] == "PENDING", me.get("profile", {}).get("status") if isinstance(me, dict) else me)
s, e = req("POST", "/partners/groups", {"name": "مجموعة"}, t=NP)
check("pending partner cannot create groups", s == 403, e.get("message") if isinstance(e, dict) else e)
s, pend = req("GET", "/partners/admin/all?status=PENDING", t=A)
mine = [x for x in pend if x["user"]["email"] == f"partner{tag}@t.kids"]
check("admin sees pending application", s == 200 and mine and "password" not in mine[0]["user"], len(pend))
mine_partner_id = mine[0]["id"]
s, upd = req("PUT", f"/partners/admin/{mine_partner_id}", {"status": "APPROVED", "discountPercent": 20}, t=A)
check("admin approves with 20% discount", s == 200 and upd["status"] == "APPROVED" and upd["discountPercent"] == 20, s)
s, _ = req("GET", "/partners/admin/all", t=P)
check("parent blocked from partner admin", s == 403, s)

# ---------------- partner: course (group-only) + group + students
s, c = req("POST", "/courses", {"title": f"دورة المجموعة {tag}", "description": "دورة خاصة بمجموعتي لتجربة المنصة", "program": "READING", "published": True}, t=NP)
check("partner creates a course -> visibility GROUPS", s in (200, 201) and c.get("visibility") == "GROUPS", c.get("visibility") if isinstance(c, dict) else c)
cid = c["id"]
s, l = req("POST", f"/courses/{cid}/lessons", {"title": "الدرس الأول", "content": "نتعلم الحروف الهجائية الأولى أ ب ت مع أمثلة."}, t=NP)
check("partner adds a lesson", s in (200, 201), s)
lid = l["id"]
s, g = req("POST", f"/games/generate/lesson/{lid}", {"type": "QUIZ", "count": 3}, t=NP, timeout=90)
check("partner generates AI quiz for own lesson", s in (200, 201) and g.get("content"), s)
s, _ = req("PUT", f"/courses/{cid}", {"visibility": "PUBLIC", "title": f"دورة المجموعة {tag}"}, t=NP)
s2, c2 = req("GET", f"/courses/{cid}", t=NP)
check("partner cannot make own course public", c2.get("visibility") == "GROUPS", c2.get("visibility"))

# partner may not touch someone else's course / lesson
s, tcourses = req("GET", "/courses/public")
other = tcourses[0]
s, oc = req("GET", f"/courses/{other['id']}", t=NP)
check("partner sees only an outline of others' courses", s == 200 and oc.get("locked") is True, oc.get("locked") if isinstance(oc, dict) else s)
olid = next((x["id"] for x in oc.get("lessons", [])), None)
s, _ = req("PUT", f"/courses/lessons/{olid}", {"title": "hack"}, t=NP)
check("partner cannot edit another course's lesson", s == 403, s)
s, _ = req("POST", f"/games/generate/lesson/{olid}", {"type": "QUIZ"}, t=NP)
check("partner cannot generate games on another course", s == 403, s)

s, grp = req("POST", "/partners/groups", {"name": f"قسم {tag}", "grade": "السنة الأولى", "emoji": "🚀"}, t=NP)
check("approved partner creates a group with join code", s in (200, 201) and grp.get("joinCode", "").startswith("GRP-"), grp.get("joinCode") if isinstance(grp, dict) else grp)
gid = grp["id"]
s, st = req("POST", f"/partners/groups/{gid}/students", {"fullName": "تلميذ المجموعة", "age": 7, "username": f"grp{tag}", "password": "kid12345"}, t=NP)
check("partner creates a student in the group", s in (200, 201) and st["student"]["username"], st.get("student") if isinstance(st, dict) else st)
s, sc = req("PUT", f"/partners/groups/{gid}/courses", {"courseIds": [cid]}, t=NP)
check("partner assigns own course to group", s == 200 and sc["group"]["courses"][0]["id"] == cid, s)
s, _ = req("PUT", f"/partners/groups/{gid}/courses", {"courseIds": [other["id"]]}, t=NP)
check("cannot assign someone else's course to a group", s == 403, s)

GS = login(f"grp{tag}", "kid12345")
s, oc = req("GET", f"/courses/{cid}", t=GS)
check("group member opens the group course (unlocked)", s == 200 and oc.get("locked") is False and oc["lessons"][0]["content"], oc.get("locked"))
s, my = req("GET", "/student/courses", t=GS)
check("group course auto-enrolled for the member", s == 200 and any(x["id"] == cid for x in my), len(my) if isinstance(my, list) else s)
s, oc = req("GET", f"/courses/{cid}", t=S)
check("outsider student sees group course locked", s == 200 and oc.get("locked") is True, oc.get("locked"))
s, _ = req("POST", "/student/enroll", {"courseId": cid}, t=S)
check("outsider cannot enroll in group course", s == 403, s)

# join by code
s, j = req("POST", "/partners/student/join", {"code": grp["joinCode"].lower()}, t=S)
check("student joins group with code", s in (200, 201) and j.get("ok"), s)
s, oc = req("GET", f"/courses/{cid}", t=S)
check("after joining, the course is unlocked", oc.get("locked") is False, oc.get("locked"))
s, sg = req("GET", "/partners/student/groups", t=S)
check("student sees the group + partner + courses", s == 200 and any(x["id"] == gid and x["courses"] for x in sg), [x["name"] for x in sg] if isinstance(sg, list) else sg)
s, _ = req("POST", "/partners/student/join", {"code": "GRP-0000"}, t=S)
check("wrong join code -> 404", s == 404, s)

s, gd = req("GET", f"/partners/groups/{gid}", t=NP)
check("group page shows members with progress", s == 200 and len(gd["members"]) == 2 and "perCourse" in gd["members"][0], len(gd.get("members", [])) if isinstance(gd, dict) else gd)
s, _ = req("GET", f"/partners/groups/{gid}", t=PT)
check("another partner cannot open this group", s == 403, s)
s, _ = req("DELETE", f"/partners/groups/{gid}/students/{st['student']['id']}", t=NP)
s, gd = req("GET", f"/partners/groups/{gid}", t=NP)
check("partner removes a member", len(gd["members"]) == 1, len(gd["members"]))

# ---------------- partner book order with discount, for the group
s, prods = req("GET", "/products/public")
book = next(p for p in prods if p["category"] == "BOOK" and p["stock"] >= 10)
s, o = req("POST", "/orders", {"customerName": "مركز تجربة", "phone": "55123456", "governorate": "سوسة", "city": "سوسة", "address": "شارع الجمهورية 5",
                               "groupId": gid, "items": [{"productId": book["id"], "qty": 10}]}, t=NP)
sub = round(float(book["price"]) * 10, 3)
check("partner order gets 20% discount", s in (200, 201) and o["discountPercent"] == 20 and abs(float(o["discount"]) - sub * 0.2) < 0.01, f"sub {o.get('subtotal')} disc {o.get('discount')} total {o.get('total')}" if isinstance(o, dict) else o)
check("order linked to the group", o.get("groupName") == f"قسم {tag}", o.get("groupName"))
s, oo = req("POST", "/orders", {"customerName": "ولي", "phone": "20123456", "governorate": "تونس", "city": "تونس", "address": "نهج 1 تونس",
                                "groupId": gid, "items": [{"productId": book["id"], "qty": 1}]}, t=P)
check("non-partner cannot order for a group", s == 400, s)
s, plain = req("POST", "/orders", {"customerName": "ولي", "phone": "20123456", "governorate": "تونس", "city": "تونس", "address": "نهج 1 تونس",
                                   "items": [{"productId": book["id"], "qty": 1}]}, t=P)
check("parent order has no discount", s in (200, 201) and float(plain["discount"]) == 0, plain.get("discount") if isinstance(plain, dict) else plain)
s, me = req("GET", "/partners/me", t=NP)
check("partner stats count groups/courses/orders/savings", me["stats"]["groups"] == 1 and me["stats"]["courses"] == 1 and me["stats"]["orders"] == 1 and me["stats"]["saved"] > 0, me["stats"])
for oid in (o["id"], plain["id"]):  # give the stock back
    req("PUT", f"/orders/admin/{oid}", {"status": "CANCELLED"}, t=A)

# ---------------- reviews
s, rv = req("POST", "/reviews", {"rating": 5, "text": f"تجربة رائعة لطفلي مع المنصة {tag}", "childAge": 7, "track": "DEVELOPMENT"}, t=P)
check("parent posts a review (pending)", s in (200, 201) and rv["status"] == "PENDING", s)
s, _ = req("POST", "/reviews", {"rating": 5, "text": "رأي من تلميذ لا يجب قبوله"}, t=S)
check("students cannot post parent reviews", s == 403, s)
s, _ = req("POST", "/reviews", {"rating": 9, "text": "تقييم غير صحيح للتجربة"}, t=P)
check("rating outside 1..5 refused", s == 400, s)
s, pub = req("GET", "/reviews/public")
check("pending review not public yet", s == 200 and all(tag not in x["text"] for x in pub["items"]), pub["count"])
s, _ = req("PUT", f"/reviews/admin/{rv['id']}", {"status": "APPROVED"}, t=A)
s, pub = req("GET", "/reviews/public")
item = next((x for x in pub["items"] if tag in x["text"]), None)
check("approved review is public with average", item is not None and pub["average"] > 0 and "userId" not in item, f"avg {pub['average']} n {pub['count']}")
req("PUT", f"/reviews/admin/{rv['id']}", {"status": "HIDDEN"}, t=A)

# ---------------- consultations (+ Gemini first tips)
t0 = time.time()
s, cs = req("POST", "/consultations", {"parentName": "ولية أمر تجربة", "phone": "98 765 432", "region": "المنستير", "childAge": 8, "grade": "السنة الثالثة",
                                       "category": "ATTENTION", "message": "ابني يتشتت كثيراً أثناء حل الواجبات ويقوم من مكانه باستمرار، كيف أساعده؟", "contactBy": "WHATSAPP"}, timeout=90)
check("guest requests a consultation", s in (200, 201) and cs["number"].startswith("CS-") and len(cs["tips"]) >= 2, f"{cs.get('number')} ai={cs.get('ai')} {time.time() - t0:.1f}s" if isinstance(cs, dict) else cs)
if isinstance(cs, dict):
    print("    tip:", cs["tips"][0])
s, _ = req("POST", "/consultations", {"parentName": "x", "phone": "1", "region": "?", "childAge": 8, "category": "BAD", "message": "short"})
check("invalid consultation refused", s == 400, s)
s, lst = req("GET", "/consultations/admin?region=المنستير", t=A)
mine = next((x for x in lst if x["id"] == cs["id"]), None) if isinstance(lst, list) else None
check("admin sees it with AI triage", mine and mine["ai"] and mine["ai"].get("urgency") in ("LOW", "MEDIUM", "HIGH"), mine["ai"].get("urgency") if mine else lst)
s, u = req("PUT", f"/consultations/admin/{cs['id']}", {"assignedTo": "د. سارة", "scheduledAt": "2026-12-01T10:00:00Z", "adminNote": "اتصلنا بالولي"}, t=A)
check("scheduling sets status SCHEDULED", s == 200 and u["status"] == "SCHEDULED" and u["assignedTo"] == "د. سارة", u.get("status") if isinstance(u, dict) else u)
s, csv = req("GET", "/consultations/admin/export", t=A, raw=True)
check("CSV export of consultations", s == 200 and csv.startswith("﻿number,") and cs["number"] in csv, f"{len(csv.splitlines())} lines")
s, _ = req("GET", "/consultations/admin", t=P)
check("parent blocked from consultations admin", s == 403, s)

# ---------------- salons
s, sal = req("GET", "/salons/public")
check("public salons listed", s == 200 and len(sal) >= 3, len(sal) if isinstance(sal, list) else s)
s, sfx = req("GET", "/salons/public?region=صفاقس")
check("salons filtered by region", s == 200 and all(x["region"] == "صفاقس" for x in sfx) and sfx, len(sfx))
s, rg = req("POST", f"/salons/{sal[0]['id']}/register", {"name": "ولي تجربة", "phone": f"9{tag}12", "region": "صفاقس", "kidsCount": 2})
check("visitor registers for a salon", s in (200, 201), s)
s, _ = req("POST", f"/salons/{sal[0]['id']}/register", {"name": "ولي تجربة", "phone": f"9{tag}12", "kidsCount": 2})
check("same phone cannot register twice", s == 400, s)
s, ns = req("POST", "/salons/admin", {"title": f"ورشة تجربة {tag}", "kind": "WORKSHOP", "region": "قابس", "startDate": "2026-12-20T09:00:00Z", "capacity": 1}, t=A)
check("admin creates a salon", s in (200, 201), s)
req("POST", f"/salons/{ns['id']}/register", {"name": "زائر أول", "phone": f"7{tag}11"})
s, e = req("POST", f"/salons/{ns['id']}/register", {"name": "زائر ثانٍ", "phone": f"7{tag}22"})
check("capacity is enforced", s == 400, e.get("message") if isinstance(e, dict) else e)
s, regs = req("GET", f"/salons/admin/{ns['id']}/registrations", t=A)
check("admin sees registrations", s == 200 and len(regs) == 1, len(regs) if isinstance(regs, list) else regs)
req("DELETE", f"/salons/admin/{ns['id']}", t=A)

# ---------------- regions + directory + stats
s, regs = req("GET", "/regions")
check("24 regions", s == 200 and len(regs) == 24, len(regs))
s, d = req("GET", "/partners/directory?region=صفاقس")
check("partner directory by region", s == 200 and any(x["organization"] == "روضة النجاح" for x in d), [x["organization"] for x in d])
s, st = req("GET", "/admin/stats", t=A)
ok = s == 200 and len(st["regions"]) == 24 and st["learning"]["tracks"] and "byCategory" in st["consultations"]
check("admin statistics", ok, {k: list(v.keys())[:4] for k, v in st.items() if isinstance(v, dict)} if s == 200 else st)
if s == 200:
    sfax = next(r for r in st["regions"] if r["region"] == "صفاقس")
    print("    صفاقس:", sfax, "| tracks:", [(t["label"], t["courses"], t["enrollments"]) for t in st["learning"]["tracks"]], "| reviews avg", st["reviews"]["average"])
s, ov = req("GET", "/admin/overview", t=A)
check("overview has partner/review/consultation counters", s == 200 and {"pendingPartners", "pendingReviews", "newConsultations", "partners"} <= set(ov), {k: ov[k] for k in ("pendingPartners", "pendingReviews", "newConsultations", "partners")} if s == 200 else ov)

# ---------------- Gemini tools on the tracks
for name, path, body, key in [
    ("activity (التطوير)", "/programs/ai/activity", {"skill": "BRAIN", "age": 8, "topic": "الحيوانات"}, "steps"),
    ("worksheet (التأسيسية)", "/programs/ai/worksheet", {"kind": "LETTERS", "age": 5, "focus": "ب"}, "exercises"),
    ("tutor (التعليمية)", "/programs/ai/tutor", {"grade": "السنة الثالثة", "subject": "الإيقاظ العلمي", "question": "لماذا تحتاج النبتة إلى الشمس؟"}, "explanation"),
]:
    t0 = time.time()
    s, r = req("POST", path, body, timeout=90)
    check(f"AI {name}", s in (200, 201) and r.get(key), f"ai={r.get('ai')} {time.time() - t0:.1f}s · {r.get('title')}" if isinstance(r, dict) else r)
s, _ = req("POST", "/programs/ai/activity", {"skill": "HACK", "age": 99})
check("AI tools validate input", s == 400, s)

# clean up: test course deleted, test partner suspended (hidden from the public directory)
req("DELETE", f"/courses/{cid}", t=NP)
s_me = req("GET", "/auth/me", t=S)[1]
req("DELETE", f"/partners/groups/{gid}/students/{s_me['id']}", t=NP)  # the demo student leaves the test group
req("PUT", f"/partners/admin/{mine_partner_id}", {"status": "SUSPENDED", "adminNote": "حساب اختبار"}, t=A)

ok = sum(1 for _, r in results if r)
print(f"\n{ok}/{len(results)} checks passed")
for n, r in results:
    if not r:
        print("  FAILED:", n)
