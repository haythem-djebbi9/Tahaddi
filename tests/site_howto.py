"""«كيف تستعمل الموقع؟» video: the admin uploads an MP4 or gives a YouTube link; visitors get it (or the animated guide).

    $env:TAHADDI_API = 'http://localhost:4100/api'; python tests/site_howto.py
"""
import json, os, sys, uuid, urllib.error, urllib.parse, urllib.request

B = os.environ.get("TAHADDI_API", "http://localhost:4000/api")
results = []


def req(m, p, b=None, t=None, files=None):
    url = B + urllib.parse.quote(p, safe="/?=&:-_.%")
    if files is not None:
        boundary = uuid.uuid4().hex
        body = b""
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


A, P = login("admin@tahaddi.kids", "admin123"), login("parent@tahaddi.kids", "parent123")
s, before = req("GET", "/site/howto")
check("visitors read the video setting", s == 200 and set(before) == {"videoUrl", "youtubeId"}, before)

for link in ("https://www.youtube.com/watch?v=dQw4w9WgXcQ", "https://youtu.be/dQw4w9WgXcQ?t=3", "https://www.youtube.com/shorts/dQw4w9WgXcQ"):
    s, v = req("PUT", "/site/admin/howto", {"link": link}, t=A)
    check(f"YouTube link accepted ({link[8:28]}…)", s == 200 and v["youtubeId"] == "dQw4w9WgXcQ" and v["videoUrl"] == "", v)
for bad in ("javascript:alert(1)", "https://evil.example/v.mp4", "/uploads/../../etc/passwd"):
    s, _ = req("PUT", "/site/admin/howto", {"link": bad}, t=A)
    check(f"unsafe link refused ({bad[:24]})", s == 400, s)
s, _ = req("PUT", "/site/admin/howto", {"link": ""}, t=P)
check("only the admin changes the video", s == 403, s)

s, _ = req("POST", "/site/admin/howto/upload", files=[("file", "x.png", b"\x89PNG", "image/png")], t=A)
check("upload accepts videos only", s == 400, s)
s, v = req("POST", "/site/admin/howto/upload", files=[("file", "guide.mp4", b"\x00\x00\x00\x18ftypmp42" + b"\x00" * 64, "video/mp4")], t=A)
check("admin uploads an MP4", s in (200, 201) and v["videoUrl"].startswith("/uploads/howto-") and v["videoUrl"].endswith(".mp4"), v)
s, now = req("GET", "/site/howto")
check("visitors get the uploaded video", now == v, now)

# back to what it was
req("PUT", "/site/admin/howto", {"link": before.get("videoUrl") or (f"https://youtu.be/{before['youtubeId']}" if before.get("youtubeId") else "")}, t=A)
s, last = req("GET", "/site/howto")
check("setting restored", last == before, last)

ok = sum(1 for _, x in results if x)
print(f"\n{ok}/{len(results)} checks passed")
sys.exit(0 if ok == len(results) else 1)
