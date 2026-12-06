"""«برامجنا» cards: the admin creates / edits / orders / hides programs; visitors see them in the home carousel
and on each program's page with its courses.

    set TAHADDI_API=http://localhost:4100/api && python tests/programs_showcase.py
"""
import os, json, random, sys, urllib.error, urllib.parse, urllib.request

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
    return req("POST", "/auth/login", {"email": e, "password": p})[1].get("token")


A, P = login("admin@tahaddi.kids", "admin123"), login("parent@tahaddi.kids", "parent123")
tag = str(random.randint(1000, 9999))

# ---- the seeded programs, in order, with their course counts
s, pub = req("GET", "/showcase/programs")
titles = [p["title"] for p in pub] if s == 200 else []
check("public list = published programs in the admin's order", s == 200 and titles[:3] == ["تحدي الدماغ", "تحدي القراءة", "تنمية الذكاء والتركيز"] and len(pub) >= 5, titles)
brain = next((p for p in pub if p["slug"] == "brain"), None)
check("cards carry image, colour, link and course count", brain and brain["image"] and brain["color"] == "blue" and brain["link"] == "/programs/brain" and brain["courses"] >= 1,
      brain and {k: brain[k] for k in ("color", "link", "courses")})

# ---- admin creates a program (slug, order at the end, automatic page)
new = {"title": f"تحدي الكلمات {tag}", "description": "ألعاب كلمات ممتعة لتنمية المفردات.", "color": "orange", "image": "/assets/prog-reading.jpg",
       "courseProgram": "READING", "ages": "5 - 9 سنوات", "points": ["مفردات جديدة", " ", "التهجئة"], "published": True}
s, pr = req("POST", "/showcase/admin/programs", new, t=A)
check("admin creates a program", s in (200, 201) and pr["slug"] and pr["label"] == "برنامج" and pr["points"] == ["مفردات جديدة", "التهجئة"], s)
s, pub = req("GET", "/showcase/programs")
check("it appears last in the carousel", s == 200 and pub[-1]["id"] == pr["id"] and pub[-1]["courses"] >= 1, [p["title"] for p in pub][-2:])
s, page = req("GET", f"/showcase/programs/{pr['slug']}")
check("its page lists the courses of the linked category", s == 200 and page["program"]["title"] == new["title"] and len(page["courses"]) >= 1
      and all({"id", "title", "lessons"} <= set(c) for c in page["courses"]), len(page.get("courses", [])) if isinstance(page, dict) else page)
s, twin = req("POST", "/showcase/admin/programs", {**new, "published": False}, t=A)
check("same title -> unique address", s in (200, 201) and twin["slug"] != pr["slug"], twin.get("slug") if isinstance(twin, dict) else twin)

# ---- validation and rights
s, _ = req("POST", "/showcase/admin/programs", {"description": "بلا عنوان"}, t=A)
check("a title is required", s == 400, s)
s, _ = req("POST", "/showcase/admin/programs", {**new, "color": "rainbow"}, t=A)
check("unknown colour refused", s == 400, s)
s, _ = req("POST", "/showcase/admin/programs", {**new, "link": "javascript:alert(1)"}, t=A)
check("unsafe link refused", s == 400, s)
s, _ = req("POST", "/showcase/admin/programs", {**new, "image": "http://evil.example/x.png"}, t=A)
check("foreign http image refused", s == 400, s)
s, _ = req("POST", "/showcase/admin/programs", new, t=P)
check("only the admin manages programs", s == 403, s)
s, _ = req("GET", "/showcase/admin/programs")
check("admin list needs a login", s == 401, s)

# ---- edit, hide, reorder
s, up = req("PUT", f"/showcase/admin/programs/{pr['id']}", {"title": f"تحدي الكلمات الممتعة {tag}", "buttonLabel": "", "courseProgram": ""}, t=A)
check("edit keeps the address, empty button text -> default", s == 200 and up["slug"] == pr["slug"] and up["buttonLabel"] == "اكتشف البرنامج" and up["courseProgram"] is None, s)
s, _ = req("PUT", f"/showcase/admin/programs/{pr['id']}", {"published": False}, t=A)
s, pub = req("GET", "/showcase/programs")
s2, _ = req("GET", f"/showcase/programs/{pr['slug']}")
check("hidden program leaves the site (list + page)", all(p["id"] != pr["id"] for p in pub) and s2 == 404, s2)
s, al = req("GET", "/showcase/admin/programs", t=A)
check("…but stays in the admin list", any(p["id"] == pr["id"] and not p["published"] for p in al), len(al))
ids = [p["id"] for p in al]
moved = [ids[-1]] + ids[:-1]
s, after = req("POST", "/showcase/admin/programs/reorder", {"ids": moved}, t=A)
check("reorder puts the last program first", s in (200, 201) and after[0]["id"] == ids[-1], after[0]["title"] if isinstance(after, list) else after)
req("POST", "/showcase/admin/programs/reorder", {"ids": ids}, t=A)  # back to the original order
s, _ = req("POST", "/showcase/admin/programs/reorder", {"ids": ["nope"]}, t=A)
check("reorder needs real ids", s == 400, s)

# ---- AI helper (Gemini or the built-in text)
s, ai = req("POST", "/showcase/admin/ai", {"title": "تحدي الكلمات", "ages": "5 - 9 سنوات"}, t=A)
check("AI writes card text + points + page paragraph", s in (200, 201) and ai["description"] and len(ai["points"]) >= 2 and isinstance(ai["details"], str),
      f"ai={ai.get('ai')} · {ai.get('description', '')[:60]}" if isinstance(ai, dict) else ai)

# ---- delete (the courses themselves stay)
for x in (pr, twin):
    s, _ = req("DELETE", f"/showcase/admin/programs/{x['id']}", t=A)
check("admin deletes programs", s == 200, s)
s, _ = req("DELETE", f"/showcase/admin/programs/{pr['id']}", t=A)
check("deleting twice -> 404", s == 404, s)
s, c = req("GET", "/courses/public?program=READING")
check("courses are untouched", s == 200 and len(c) >= 1, len(c) if isinstance(c, list) else c)

ok = sum(1 for _, x in results if x)
print(f"\n{ok}/{len(results)} checks passed")
sys.exit(0 if ok == len(results) else 1)
