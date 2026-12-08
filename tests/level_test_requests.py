"""Level test asked by a parent: parent asks -> admin sends a test (PDF on paper, or online) -> the child answers
(photos of his paper, or on the site) -> the admin marks it by hand or with the AI -> the parent gets the mark /20.

    $env:TAHADDI_API = 'http://localhost:4100/api'; python tests/level_test_requests.py
"""
import io, json, os, random, struct, sys, uuid, zlib, urllib.error, urllib.parse, urllib.request

B = os.environ.get("TAHADDI_API", "http://localhost:4000/api")
HERE = os.path.dirname(os.path.abspath(__file__))
results = []


def req(m, p, b=None, t=None, timeout=180, files=None):
    """files: list of (field, filename, bytes, mime) -> multipart request (b = extra text fields)."""
    url = B + urllib.parse.quote(p, safe="/?=&:-_.%")
    if files is not None:
        boundary = uuid.uuid4().hex
        body = b""
        for k, v in (b or {}).items():
            body += f"--{boundary}\r\nContent-Disposition: form-data; name=\"{k}\"\r\n\r\n{v}\r\n".encode()
        for field, fname, data, mime in files:
            body += f"--{boundary}\r\nContent-Disposition: form-data; name=\"{field}\"; filename=\"{fname}\"\r\nContent-Type: {mime}\r\n\r\n".encode() + data + b"\r\n"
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


def png(w=60, h=40):
    """a small white PNG (stands for a photo of an answer sheet)"""
    raw = b"".join(b"\x00" + b"\xff\xff\xff" * w for _ in range(h))
    chunk = lambda k, d: struct.pack(">I", len(d)) + k + d + struct.pack(">I", zlib.crc32(k + d) & 0xFFFFFFFF)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b"")


def written_answers():
    """a photo-like page with the answers of tests/fixtures/sample-test.pdf (9 points out of 10 right)"""
    try:
        from PIL import Image, ImageDraw, ImageFont
    except ImportError:
        return None
    img = Image.new("RGB", (900, 700), "white")
    d = ImageDraw.Draw(img)
    try:
        f = ImageFont.truetype("C:/Windows/Fonts/arial.ttf", 34)
    except OSError:
        f = ImageFont.load_default()
    lines = ["Name: Salma", "1) 12", "2) 50", "3) 12", "4) false (35 < 53)", "5) true", "6) 6", "7) circle", "8) 15 - 6 = 8  (she gave 6 pencils)"]
    for i, line in enumerate(lines):
        d.text((40, 30 + i * 70), line, fill=(20, 30, 90), font=f)
    out = io.BytesIO()
    img.save(out, format="JPEG", quality=85)
    return out.getvalue()


def notes(t):
    s, b = req("GET", "/notifications", t=t)
    return b.get("items", []) if isinstance(b, dict) else []


A, P, S, K = login("admin@tahaddi.kids", "admin123"), login("parent@tahaddi.kids", "parent123"), login("student@tahaddi.kids", "student123"), login("amine", "kid123")
SA = login("salma", "kid123")
check("logins", all([A, P, S, K, SA]))
tag = str(random.randint(1000, 9999))
s, kids = req("GET", "/parent/children", t=P)
sami = kids[0]["id"]
s, found = req("GET", "/admin/users?role=STUDENT&q=amine", t=A)
amine = next(u["id"] for u in found["items"] if u["username"] == "amine")
s, found = req("GET", "/admin/users?role=STUDENT&q=salma", t=A)
salma = next(u["id"] for u in found["items"] if u["username"] == "salma")

# leftovers of an interrupted run: answer them so the parent can ask again
for r in req("GET", "/assessments/admin/requests", t=A)[1]:
    if r["status"] == "PENDING" and r["student"]["id"] == sami:
        req("POST", f"/assessments/admin/requests/{r['id']}/decline", {"adminNote": "test cleanup"}, t=A)

# ---- 1. the parent asks for a level test
s, _ = req("POST", "/assessments/requests", {"studentId": amine, "note": "x"}, t=P)
check("a parent can ask only for his own child", s == 403, s)
s, _ = req("POST", "/assessments/requests", {"studentId": sami}, t=S)
check("children cannot ask (parents only)", s == 403, s)
s, rq = req("POST", "/assessments/requests", {"studentId": sami, "note": f"السنة الثالثة — القراءة والحساب {tag}"}, t=P)
check("parent asks for a level test", s in (200, 201) and rq["state"] == "PENDING", s)
s, _ = req("POST", "/assessments/requests", {"studentId": sami}, t=P)
check("one open request per child", s == 400, s)
check("admin is notified of the request", any("طلب اختبار" in n["title"] and tag in n["body"] for n in notes(A)))
s, ov = req("GET", "/admin/overview", t=A)
check("admin to-do counts the request", s == 200 and ov["testRequests"] >= 1 and ov["testsBadge"] >= ov["testRequests"], ov.get("testRequests"))
s, al = req("GET", "/assessments/admin/requests", t=A)
mine = next((r for r in al if r["id"] == rq["id"]), None)
check("admin sees child, age, parent and note", mine and mine["student"]["fullName"] and mine["parent"]["fullName"] and tag in mine["note"], mine and mine["parent"])
s, cr = req("GET", f"/assessments/requests/child/{sami}", t=P)
check("parent follows the request on the child's page", s == 200 and cr[0]["id"] == rq["id"] and cr[0]["state"] == "PENDING", s)

# ---- 2. the admin drops a PDF: a paper test only for the children he sends it to
pdf = open(os.path.join(HERE, "fixtures", "sample-test.pdf"), "rb").read()
s, _ = req("POST", "/assessments/admin/upload", files=[("file", "x.png", png(), "image/png")], t=A)
check("test upload accepts PDF only", s == 400, s)
s, up = req("POST", "/assessments/admin/upload", files=[("file", "level-test.pdf", pdf, "application/pdf")], t=A)
check("admin uploads the test PDF (kept as it is)", s in (200, 201) and up["url"].startswith("/uploads/") and up["url"].endswith(".pdf"), up)
paper = {"title": f"تقييم المستوى {tag}", "mode": "PAPER", "audience": "ASSIGNED", "answerKey": "التمرين 1: 12", "questions": [], "ageMin": 6, "ageMax": 10, "durationMin": 45}
s, _ = req("POST", "/assessments/admin", {**paper, "published": True}, t=A)
check("a paper test needs its PDF", s == 400, s)
s, _ = req("POST", "/assessments/admin", {**paper, "sourcePdf": "/etc/passwd"}, t=A)
check("only an uploaded PDF can be the test file", s == 400, s)
s, T = req("POST", "/assessments/admin", {**paper, "sourcePdf": up["url"]}, t=A)
check("admin creates the paper test (draft)", s in (200, 201) and T["mode"] == "PAPER" and not T["published"], s)
s, ls = req("GET", "/assessments/mine", t=S)
check("not sent yet -> the child does not see it", all(x["id"] != T["id"] for x in ls))

# ---- 3. the admin answers the request with that test
s, sent = req("POST", f"/assessments/admin/requests/{rq['id']}/send", {"assessmentId": T["id"], "adminNote": "بالتوفيق"}, t=A)
check("admin sends the test for the request", s in (200, 201) and sent["state"] == "WAITING_CHILD", s)
s, _ = req("POST", f"/assessments/admin/requests/{rq['id']}/send", {"assessmentId": T["id"]}, t=A)
check("a request is answered once", s == 400, s)
check("child is told a test is waiting", any("اختبار تقييم المستوى جاهز" in n["title"] for n in notes(S)))
check("parent is told too", any("اختبار تقييم المستوى جاهز" in n["title"] and n["link"].startswith("/parent/children/") for n in notes(P)))
s, ls = req("GET", "/assessments/mine", t=S)
it = next((x for x in ls if x["id"] == T["id"]), None)
check("the test is in the child's space, marked «sent to you»", it and it["forMe"] and it["mode"] == "PAPER", it)
s, lk = req("GET", "/assessments/mine", t=K)
s2, _ = req("GET", f"/assessments/{T['id']}/take", t=K)
check("other children do not get it", all(x["id"] != T["id"] for x in lk) and s2 == 404, s2)
s, tk = req("GET", f"/assessments/{T['id']}/take", t=S)
check("child opens the PDF (no correction guide)", s == 200 and tk["sourcePdf"] == up["url"] and "answerKey" not in tk and tk["questions"] == [], s)

# ---- 4. the child answers on paper and sends photos
s, _ = req("POST", f"/assessments/{T['id']}/submit", {"answers": {}}, t=S)
check("a paper test is not answered online", s == 400, s)
s, _ = req("POST", f"/assessments/{T['id']}/submit-paper", files=[], t=S)
check("at least one photo", s == 400, s)
s, _ = req("POST", f"/assessments/{T['id']}/submit-paper", files=[("files", "a.txt", b"hello", "text/plain")], t=S)
check("photos or PDF only", s == 400, s)
s, sub = req("POST", f"/assessments/{T['id']}/submit-paper", {"timeSpentSec": 1200},
             files=[("files", "page1.png", png(), "image/png"), ("files", "page2.png", png(80, 50), "image/png")], t=S)
check("child sends 2 photos of his paper", s in (200, 201) and sub["status"] == "SUBMITTED", sub)
s, _ = req("POST", f"/assessments/{T['id']}/submit-paper", files=[("files", "p.png", png(), "image/png")], t=S)
check("…only once", s == 400, s)
check("admin is told a paper is waiting", any("ورقة اختبار" in n["title"] for n in notes(A)))
s, d = req("GET", f"/assessments/admin/{T['id']}", t=A)
att = d["attempts"][0] if s == 200 and d["attempts"] else {}
check("admin sees the photos", len(att.get("answerFiles", [])) == 2 and att["status"] == "SUBMITTED" and att["grade20"] is None, att.get("answerFiles"))
s, cr = req("GET", f"/assessments/requests/child/{sami}", t=P)
check("parent sees «answered, being marked»", cr[0]["state"] == "TO_GRADE", cr[0]["state"])

# ---- 5. the admin marks it by hand and sends the result
s, _ = req("PUT", f"/assessments/admin/attempts/{att['id']}", {"released": True}, t=A)
check("no result without a mark", s == 400, s)
s, _ = req("PUT", f"/assessments/admin/attempts/{att['id']}", {"grade20": 25}, t=A)
check("mark between 0 and 20", s == 400, s)
s, rv = req("PUT", f"/assessments/admin/attempts/{att['id']}", {"grade20": 15.5, "reviewerNote": "قراءة جيدة، يحتاج تمارين في الطرح", "released": True}, t=A)
check("admin gives 15.5/20 and sends it", s == 200 and rv["grade20"] == 15.5 and rv["level"] == "جيد" and rv["released"], s)
check("parent gets the result in the bell", any("نتيجة الاختبار" in n["title"] and "15.5/20" in n["body"] for n in notes(P)))
s, ch = req("GET", f"/assessments/child/{sami}", t=P)
check("…and in the child's report", any(x["title"] == T["title"] and x["grade20"] == 15.5 for x in ch))
s, cr = req("GET", f"/assessments/requests/child/{sami}", t=P)
check("request shows the mark", cr[0]["state"] == "RESULT" and cr[0]["result"]["grade20"] == 15.5, cr[0].get("result"))
s, res = req("GET", f"/assessments/{T['id']}/result", t=S)
check("child sees his mark, note and pages", s == 200 and res["mode"] == "PAPER" and res["grade20"] == 15.5 and len(res["answerFiles"]) == 2 and res["items"] == [], s)
s, _ = req("POST", f"/assessments/admin/attempts/{att['id']}/ai-grade", t=A)
check("the AI cannot change a mark already sent", s == 400, s)

# ---- 6. sending straight to a child, AI marking of a paper
s, out = req("POST", f"/assessments/admin/{T['id']}/send", {"studentIds": [amine, sami]}, t=A)
check("admin sends the test to a child directly (already answered ones skipped)", s in (200, 201) and len(out["sent"]) == 1 and len(out["skipped"]) == 1, out)
s, _ = req("POST", f"/assessments/admin/{T['id']}/send", {"studentIds": [kids[0]["id"], "not-a-uuid"]}, t=A)
check("send needs real children", s == 400, s)
s, d = req("GET", f"/assessments/admin/{T['id']}", t=A)
check("admin sees who has not answered yet", s == 200 and [w["student"]["id"] for w in d["waiting"]] == [amine], d.get("waiting"))
s, _ = req("POST", f"/assessments/{T['id']}/submit-paper", files=[("files", "p.png", png(), "image/png")], t=K)
s, d = req("GET", f"/assessments/admin/{T['id']}", t=A)
ka = next(a for a in d["attempts"] if a["studentId"] == amine)
s, ai = req("POST", f"/assessments/admin/attempts/{ka['id']}/ai-grade", t=A, timeout=200)
check("AI gives (almost) nothing for blank pages (or says it is unavailable)", (s in (200, 201) and ai["grade20"] <= 3 and ai["status"] == "GRADED" and ai["aiSummary"]) or s == 503,
      f"{s} {ai.get('grade20') if isinstance(ai, dict) else ai}")
page = written_answers()
if page:
    req("POST", f"/assessments/admin/{T['id']}/send", {"studentIds": [salma]}, t=A)
    s, _ = req("POST", f"/assessments/{T['id']}/submit-paper", files=[("files", "answers.jpg", page, "image/jpeg")], t=SA)
    s, d = req("GET", f"/assessments/admin/{T['id']}", t=A)
    sa = next(a for a in d["attempts"] if a["studentId"] == salma)
    s, ai = req("POST", f"/assessments/admin/attempts/{sa['id']}/ai-grade", t=A, timeout=200)
    check("AI reads the page: good mark, but not full marks for a wrong answer (or is unavailable)",
          (s in (200, 201) and 12 <= ai["grade20"] <= 18.5 and "الصحيح" in ai["aiSummary"]) or s == 503,
          f"{s} {ai.get('grade20') if isinstance(ai, dict) else ai} · {(ai.get('aiSummary') or '')[:160] if isinstance(ai, dict) else ''}")

# ---- 7. an online test sent to a child, a declined request
s, O = req("POST", "/assessments/admin", {"title": f"تقييم في الموقع {tag}", "mode": "ONLINE", "audience": "ASSIGNED", "published": True, "ageMin": 6, "ageMax": 10,
                                          "questions": [{"type": "MCQ", "prompt": "3 + 4 = ؟", "options": ["6", "7"], "answerIndex": 1, "points": 2}]}, t=A)
check("admin creates an online test for chosen children", s in (200, 201) and O["audience"] == "ASSIGNED", s)
s, ls = req("GET", "/assessments/mine", t=S)
check("published but not sent -> hidden from the child", all(x["id"] != O["id"] for x in ls))
s, rq2 = req("POST", "/assessments/requests", {"studentId": sami, "note": "مرة ثانية"}, t=P)
s, dec = req("POST", f"/assessments/admin/requests/{rq2['id']}/decline", {"adminNote": "سنتصل بك لتحديد موعد"}, t=A)
check("admin can decline with a message", s in (200, 201) and dec["state"] == "DECLINED", s)
check("parent gets the admin's message", any("سنتصل بك" in n["body"] for n in notes(P)))
s, rq3 = req("POST", "/assessments/requests", {"studentId": sami}, t=P)
s, out = req("POST", f"/assessments/admin/{O['id']}/send", {"studentIds": [sami]}, t=A)
s, cr = req("GET", f"/assessments/requests/child/{sami}", t=P)
check("sending directly answers the parent's open request", next(r for r in cr if r["id"] == rq3["id"])["state"] == "WAITING_CHILD")
s, tk = req("GET", f"/assessments/{O['id']}/take", t=S)
check("online test: questions without the answers", s == 200 and "answerIndex" not in tk["questions"][0], s)
s, sub = req("POST", f"/assessments/{O['id']}/submit", {"answers": {tk["questions"][0]["id"]: 1}}, t=S)
check("online answers are marked at once", s in (200, 201) and sub["status"] == "GRADED", sub)

# ---- cleanup: deleting a test also removes the requests it answered
for x in (T, O):
    req("DELETE", f"/assessments/admin/{x['id']}", t=A)
s, cr = req("GET", f"/assessments/requests/child/{sami}", t=P)
check("deleted tests leave no broken request", all(r["assessment"] is None or r["assessment"]["id"] not in (T["id"], O["id"]) for r in cr) and all(r["status"] != "SENT" or r["assessment"] for r in cr), [r["state"] for r in cr])

ok = sum(1 for _, x in results if x)
print(f"\n{ok}/{len(results)} checks passed")
sys.exit(0 if ok == len(results) else 1)
