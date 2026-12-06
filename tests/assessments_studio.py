"""Tests (PDF -> AI questions -> student answers -> AI grading -> admin review), AI course studio, BI and partner detail.

Run:  python tests/assessments_studio.py   (backend on :4000 with seed data; uses tests/fixtures/sample-test.pdf)
"""
import json, os, random, sys, time, uuid, urllib.error, urllib.parse, urllib.request

B = os.environ.get("TAHADDI_API", "http://localhost:4000/api")
HERE = os.path.dirname(os.path.abspath(__file__))
results = []


def req(m, p, b=None, t=None, timeout=120, files=None):
    url = B + urllib.parse.quote(p, safe="/?=&:-_.%")
    if files:
        boundary = uuid.uuid4().hex
        body = b""
        for k, v in (b or {}).items():
            body += f"--{boundary}\r\nContent-Disposition: form-data; name=\"{k}\"\r\n\r\n{v}\r\n".encode()
        for k, (fname, data, mime) in files.items():
            body += f"--{boundary}\r\nContent-Disposition: form-data; name=\"{k}\"; filename=\"{fname}\"\r\nContent-Type: {mime}\r\n\r\n".encode() + data + b"\r\n"
        body += f"--{boundary}--\r\n".encode()
        r = urllib.request.Request(url, data=body, method=m)
        r.add_header("Content-Type", f"multipart/form-data; boundary={boundary}")
    else:
        r = urllib.request.Request(url, data=json.dumps(b).encode() if b is not None else None, method=m)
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
    s, b = req("POST", "/auth/login", {"email": e, "password": p})
    return b.get("token") if isinstance(b, dict) else None


A, T, P, S, PT = (login("admin@tahaddi.kids", "admin123"), login("teacher@tahaddi.kids", "teacher123"), login("parent@tahaddi.kids", "parent123"),
                  login("student@tahaddi.kids", "student123"), login("partner@tahaddi.kids", "partner123"))
check("logins", all([A, T, P, S, PT]))

# ---------------- PDF -> questions
pdf = open(os.path.join(HERE, "fixtures", "sample-test.pdf"), "rb").read()
t0 = time.time()
s, ex = req("POST", "/assessments/admin/extract", {"hint": "الرياضيات السنة الثانية"}, t=A, files={"file": ("sample-test.pdf", pdf, "application/pdf")})
qs = ex.get("questions", []) if isinstance(ex, dict) else []
types = sorted({q["type"] for q in qs})
check("AI reads the PDF test", s in (200, 201) and len(qs) >= 6 and ex["sourcePdf"].startswith("/uploads/"), f"{len(qs)} questions {types} {time.time() - t0:.1f}s" if qs else ex)
for q in qs[:8]:
    print(f"    {q['type']:5} {q['points']}pt  {q['prompt'][:60]}  -> {q.get('options', [None])[q['answerIndex']] if q['type'] == 'MCQ' else q.get('answer')}")
s, _ = req("POST", "/assessments/admin/extract", {}, t=A, files={"file": ("x.txt", b"hello", "text/plain")})
check("non-PDF upload refused", s == 400, s)
s, _ = req("POST", "/assessments/admin/extract", {}, t=P, files={"file": ("sample-test.pdf", pdf, "application/pdf")})
check("only the admin can import tests", s == 403, s)

# ---------------- create + publish
s, test = req("POST", "/assessments/admin", {"title": ex.get("title") or "اختبار الرياضيات", "instructions": ex.get("instructions", ""), "subject": "الرياضيات",
                                             "grade": "السنة الثانية", "track": "EDUCATION", "ageMin": 6, "ageMax": 10, "durationMin": 30,
                                             "questions": qs, "sourcePdf": ex.get("sourcePdf", ""), "published": True}, t=A)
check("admin publishes the test", s in (200, 201) and test.get("published"), s)
tid = test["id"]

# ---------------- student takes it
s, mine = req("GET", "/assessments/mine", t=S)
check("student (8 y) sees the test", s == 200 and any(x["id"] == tid for x in mine), len(mine) if isinstance(mine, list) else mine)
s, take = req("GET", f"/assessments/{tid}/take", t=S)
leak = any("answer" in q or "answerIndex" in q for q in take.get("questions", []))
check("questions come without answers", s == 200 and not leak and take["questions"], f"leak={leak}")
answers = {}
for q in test["questions"]:
    if q["type"] == "MCQ":
        answers[q["id"]] = q["answerIndex"]  # all right
    elif q["type"] == "TF":
        answers[q["id"]] = "false" if q["answer"] == "true" else "true"  # all wrong
    elif q["type"] == "SHORT":
        answers[q["id"]] = "ستة عشرات" if "عشر" in q["prompt"] else "الدائرة"
    else:
        answers[q["id"]] = "بقي عندها 9 أقلام لأنني طرحت 6 من 15"
s, sub = req("POST", f"/assessments/{tid}/submit", {"answers": answers, "timeSpentSec": 600}, t=S)
check("student submits", s in (200, 201), sub)
s, _ = req("POST", f"/assessments/{tid}/submit", {"answers": answers}, t=S)
check("cannot submit twice", s == 400, s)
s, _ = req("GET", f"/assessments/{tid}/result", t=S)
check("result hidden until released", s == 404, s)

# ---------------- AI grading + admin review
s, det = req("GET", f"/assessments/admin/{tid}", t=A)
att = det["attempts"][0]
check("admin sees the attempt", s == 200 and att["student"]["fullName"] == "سامي", f"status {att['status']} score {att['score']}/{att['maxScore']}")
t0 = time.time()
s, g = req("POST", f"/assessments/admin/attempts/{att['id']}/ai-grade", t=A)
pend = [r for r in g.get("results", []) if r["by"] == "PENDING"] if isinstance(g, dict) else ["?"]
check("AI grades open answers + summary + level", s in (200, 201) and not pend and g["aiSummary"] and g["level"],
      f"{g.get('score')}/{g.get('maxScore')} = {g.get('grade20')}/20 · {g.get('level')} · {time.time() - t0:.1f}s" if isinstance(g, dict) else g)
if isinstance(g, dict):
    print("    AI summary:", g["aiSummary"][:160])
    for r in g["results"]:
        if r["by"] == "AI":
            print(f"    AI {r['points']}/{r['max']}: {r.get('feedback', '')[:90]}")
first = g["results"][0]
s, rv = req("PUT", f"/assessments/admin/attempts/{att['id']}", {"points": {first["qid"]: 0}, "level": "جيد", "reviewerNote": "عمل جيد، راجع جدول الضرب", "released": True}, t=A)
check("admin overrides a mark, sets level, releases", s == 200 and rv["status"] == "REVIEWED" and rv["released"] and rv["level"] == "جيد"
      and next(r for r in rv["results"] if r["qid"] == first["qid"])["by"] == "ADMIN", f"{rv.get('grade20')}/20" if isinstance(rv, dict) else rv)
s, res = req("GET", f"/assessments/{tid}/result", t=S)
check("student sees mark, level and feedback", s == 200 and res["level"] == "جيد" and res["items"], f"{res.get('grade20')}/20" if isinstance(res, dict) else res)
s, kids = req("GET", "/parent/children", t=P)
sami = next(k for k in kids if (k.get("student") or k).get("fullName") == "سامي")
s, cr = req("GET", f"/assessments/child/{(sami.get('student') or sami)['id']}", t=P)
check("parent sees the child's result", s == 200 and any(x["title"] == test["title"] for x in cr), len(cr) if isinstance(cr, list) else cr)
s, det = req("GET", f"/assessments/admin/{tid}", t=A)
check("analysis: levels + success per question", det["levels"].get("جيد") == 1 and all("success" in q for q in det["perQuestion"]), det["levels"])

# ---------------- AI-made test
t0 = time.time()
s, gen = req("POST", "/assessments/admin/generate", {"topic": "الكسور البسيطة", "grade": "السنة الرابعة", "subject": "الرياضيات", "age": 9, "count": 6}, t=A)
check("AI writes a test from a topic", s in (200, 201) and len(gen.get("questions", [])) >= 4, f"{len(gen.get('questions', []))} q {time.time() - t0:.1f}s" if isinstance(gen, dict) else gen)

# ---------------- AI course studio
t0 = time.time()
s, sc = req("POST", "/studio/course", {"program": "BRAIN", "topic": "ألغاز الذاكرة والانتباه", "ageMin": 7, "ageMax": 9, "lessons": 3, "publish": False}, t=T, timeout=240)
check("AI studio writes a course with lessons + games", s in (200, 201) and len(sc.get("lessons", [])) == 3 and all(l["game"] for l in sc["lessons"]),
      f"«{sc.get('course', {}).get('title')}» {[l['game'] for l in sc.get('lessons', [])]} {time.time() - t0:.1f}s" if isinstance(sc, dict) else sc)
if isinstance(sc, dict) and sc.get("course"):
    s, full = req("GET", f"/courses/{sc['course']['id']}", t=T)
    print("    lesson 1:", full["lessons"][0]["title"], "—", full["lessons"][0]["content"][:120])
    check("generated lessons have real content", all(len(l["content"]) > 200 for l in full["lessons"]), [len(l["content"]) for l in full["lessons"]])
    req("DELETE", f"/courses/{sc['course']['id']}", t=T)
s, _ = req("POST", "/studio/course", {"program": "BRAIN", "topic": "x"}, t=S)
check("students cannot use the studio", s == 403, s)

# ---------------- BI + partner detail
s, bi = req("GET", "/admin/bi?days=30", t=A)
check("BI: KPIs + time series", s == 200 and {"signups", "orders", "revenue", "lessons", "games", "tests", "avgTest"} <= set(bi["kpis"]) and len(bi["series"]["signups"]) >= 30,
      {k: v["value"] for k, v in bi["kpis"].items()} if s == 200 else bi)
s, bir = req("GET", "/admin/bi?days=90&region=صفاقس", t=A)
check("BI by region + weekly buckets", s == 200 and bir["range"]["region"] == "صفاقس" and bir["range"]["bucket"] == "week", bir.get("funnel") if s == 200 else bir)
s, pl = req("GET", "/partners/admin/all?status=APPROVED", t=A)
najah = next(p for p in pl if p["organization"] == "روضة النجاح")
s, pd = req("GET", f"/partners/admin/{najah['id']}", t=A)
check("admin partner detail (groups, members, courses, orders)", s == 200 and pd["groups"] and pd["groups"][0]["members"] and pd["courses"],
      f"{len(pd['groups'])} groups, {sum(len(g['members']) for g in pd['groups'])} kids, {len(pd['courses'])} courses" if s == 200 else pd)

# clean up: the imported test (and its attempt) only existed for this run
req("DELETE", f"/assessments/admin/{tid}", t=A)

ok = sum(1 for _, r in results if r)
print(f"\n{ok}/{len(results)} checks passed")
for n, r in results:
    if not r:
        print("  FAILED:", n)
sys.exit(0 if ok == len(results) else 1)
