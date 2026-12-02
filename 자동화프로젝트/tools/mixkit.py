#!/usr/bin/env python3
"""Mixkit 배경음악 찾기·받기 (Mixkit Stock Music Free License: 상업 이용 무료, 출처 표기 불필요, 음원 단독 재배포 금지).

사용
  python3 tools/mixkit.py moods                      # 분위기 목록
  python3 tools/mixkit.py list dramatic              # 분위기 페이지의 곡 목록 (mood/ 또는 genre/ 이름)
  python3 tools/mixkit.py search action              # 태그·분위기·장르 이름으로 곡 목록
  python3 tools/mixkit.py analyze 614 615 ...        # 곡별 템포·박자감·음량 분석 (긴장감 고를 때)
  python3 tools/mixkit.py get 614 <시작초> <길이초> <이름>
        → remotion/public/trust/bgm_<이름>.mp3 로 잘라 저장, tools/bgm_sources.md 에 출처 기록

음원 파일은 저장소에 넣지 않는다(.gitignore: remotion/public/trust/bgm*.mp3). 출처 기록만 커밋한다.
Pixabay 음악은 Cloudflare 봇 차단 때문에 자동으로 받을 수 없다 → 사람이 받아서 올리면 같은 방식으로 자른다.
"""
import json, os, re, subprocess, sys, tempfile, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "remotion", "public", "trust")
LOG = os.path.join(ROOT, "tools", "bgm_sources.md")
UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36"


def fetch(url):
    return subprocess.run(["curl", "-sSL", "--max-time", "60", "-A", UA, url], capture_output=True, check=True).stdout.decode("utf-8", "ignore")


def tracks(url):
    html = fetch(url)
    out = []
    for block in re.findall(r'<script type="application/ld\+json">(.*?)</script>', html, flags=re.S):
        try:
            data = json.loads(block)
        except json.JSONDecodeError:
            continue
        for node in data.get("@graph", []):
            if node.get("@type") == "ItemList":
                for it in node.get("itemListElement", []):
                    if it.get("@type") == "MusicRecording":
                        m = re.search(r"/music/(\d+)/", it.get("url", ""))
                        out.append({
                            "id": m.group(1) if m else "?",
                            "name": it.get("name"),
                            "artist": it.get("byArtist"),
                            "genre": it.get("genre"),
                            "duration": it.get("duration", "").replace("PT", "").lower(),
                            "url": it.get("url"),
                            "license": it.get("copyrightNotice"),
                        })
    return out


def show(ts):
    for t in ts:
        print(f'{t["id"]:>5}  {t["duration"]:>7}  {t["genre"] or "":<16} {t["name"]} — {t["artist"]}')
    print(f"{len(ts)}곡")


def analyze(ids):
    import numpy as np  # 분석에만 필요

    for tid in ids:
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, "a.mp3")
            subprocess.run(["curl", "-sSL", "--max-time", "120", "-A", UA, "-o", p, f"https://assets.mixkit.co/music/{tid}/{tid}.mp3"], check=True)
            raw = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-ac", "1", "-ar", "22050", "-f", "f32le", "-"], capture_output=True).stdout
        x = np.frombuffer(raw, np.float32)
        sr, hop = 22050, 512
        fr = np.lib.stride_tricks.sliding_window_view(x, 1024)[::hop] * np.hanning(1024)
        S = np.abs(np.fft.rfft(fr, axis=1))
        flux = np.maximum(0, np.diff(np.log1p(S * 10), axis=0)).sum(1)
        flux = (flux - flux.mean()) / (flux.std() + 1e-9)
        L = min(4000, len(flux))
        ac = np.correlate(flux[:L], flux[:L], "full")[L - 1:]
        fps = sr / hop
        lags = np.arange(len(ac))
        bpm = 60 * fps / np.maximum(lags, 1)
        m = (bpm > 70) & (bpm < 180)
        best = lags[m][np.argmax(ac[m])]
        sec = int(fps)
        rms = np.sqrt((x[: len(x) // sr * sr].reshape(-1, sr) ** 2).mean(1)) + 1e-9
        db = 20 * np.log10(rms)
        print(f"{tid:>5}  {len(x)/sr:5.1f}s  bpm~{60*fps/best:5.1f}  박자감={ac[best]/ac[0]:.2f}  평균{db.mean():5.1f}dB  5초마다: " + " ".join(f"{v:.0f}" for v in db[::5]))


def get(tid, start, dur, name):
    os.makedirs(OUT, exist_ok=True)
    dst = os.path.join(OUT, f"bgm_{name}.mp3")
    with tempfile.TemporaryDirectory() as d:
        p = os.path.join(d, "full.mp3")
        subprocess.run(["curl", "-sSL", "--max-time", "120", "-A", UA, "-o", p, f"https://assets.mixkit.co/music/{tid}/{tid}.mp3"], check=True)
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", str(start), "-t", str(dur), "-i", p, "-af", "afade=t=in:d=0.02", "-b:a", "192k", dst], check=True)
    line = f"- {datetime.date.today()} `bgm_{name}.mp3` ← Mixkit #{tid} (https://assets.mixkit.co/music/{tid}/{tid}.mp3) {start}s부터 {dur}s · Mixkit Stock Music Free License\n"
    with open(LOG, "a", encoding="utf-8") as fh:
        fh.write(line)
    print("ok:", dst)


if __name__ == "__main__":
    a = sys.argv[1:]
    if not a or a[0] == "moods":
        html = fetch("https://mixkit.co/free-stock-music/")
        print(" ".join(sorted(set(re.findall(r'href="/free-stock-music/mood/([^/"]+)/"', html)))))
    elif a[0] == "list":
        show(tracks(f"https://mixkit.co/free-stock-music/{'' if '/' in a[1] else 'mood/'}{a[1]}/"))
    elif a[0] == "search":
        # 검색 결과 페이지는 브라우저에서 늦게 채워져 읽을 수 없다 → 태그·분위기·장르 페이지를 차례로 본다
        term = a[1].strip().lower().replace(" ", "-")
        for kind in ("tag", "mood", "genre"):
            ts = tracks(f"https://mixkit.co/free-stock-music/{kind}/{term}/")
            if ts:
                print(f"[{kind}/{term}]")
                show(ts)
                break
        else:
            print("해당 태그·분위기·장르 없음. moods 로 목록을 보세요.")
    elif a[0] == "analyze":
        analyze(a[1:])
    elif a[0] == "get":
        get(a[1], a[2], a[3], a[4])
    else:
        print(__doc__)
