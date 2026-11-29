"""
직접 합성하는 배경음악·효과음 (numpy 만 사용, 외부 음원 없음 → 저작권 문제 없음)
사용: python3 tools/music.py <출력폴더> [--bpm 120] [--bars 14] [--breakdown 5-8]
생성: snap.wav(손가락 딱), bgm.wav(빠른 템포 업비트 루프), stamp.wav(도장 쾅)
"""
import argparse
import os
import wave

import numpy as np

SR = 48000
rng = np.random.default_rng(7)


def write(path, x):
    x = np.clip(x / (np.max(np.abs(x)) + 1e-9) * 0.89, -1, 1)
    st = np.stack([x, x], axis=1) if x.ndim == 1 else x
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((st * 32767).astype(np.int16).tobytes())


def t_(sec):
    return np.arange(int(sec * SR)) / SR


def onepole_lp(x, cutoff):
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc = (1 - a) * x[i] + a * acc
        y[i] = acc
    return y


def bandnoise(sec, lo, hi):
    n = rng.standard_normal(int(sec * SR))
    f = np.fft.rfft(n)
    fr = np.fft.rfftfreq(len(n), 1 / SR)
    f[(fr < lo) | (fr > hi)] = 0
    return np.fft.irfft(f, len(n))


def snap():
    t = t_(0.35)
    body = bandnoise(0.35, 1800, 4200) * np.exp(-t * 55)
    click = np.sin(2 * np.pi * 2600 * t) * np.exp(-t * 400) * 2.5
    room = bandnoise(0.35, 600, 6000) * np.exp(-t * 14) * 0.08
    return body + click + room


def stamp():
    t = t_(0.6)
    thump = np.sin(2 * np.pi * (95 - 50 * t) * t) * np.exp(-t * 9)
    slap = bandnoise(0.6, 300, 3000) * np.exp(-t * 45) * 0.6
    return thump + slap


def kick(t):
    return np.sin(2 * np.pi * (48 + 110 * np.exp(-t * 28)) * t) * np.exp(-t * 7.5)


def clap(t):
    env = np.exp(-t * 22) + 0.5 * np.exp(-np.maximum(t - 0.012, 0) * 30) * (t > 0.012)
    return bandnoise(len(t) / SR, 900, 5000) * env * 0.5


def hat(t, open_=False):
    return bandnoise(len(t) / SR, 7000, 15000) * np.exp(-t * (18 if open_ else 70)) * 0.35


def saw(freq, t):
    return 2 * ((freq * t) % 1) - 1


NOTE = {"A": 0, "B": 2, "C": 3, "D": 5, "E": 7, "F": 8, "G": 10}


def hz(name, octave):
    semis = NOTE[name] + 12 * (octave - 4)
    return 440 * 2 ** (semis / 12)


def bgm(bpm, bars, breakdown):
    beat = 60 / bpm
    bar = beat * 4
    total = bars * bar + 2.5
    out = np.zeros(int(total * SR))
    prog = [("A", [0, 3, 7]), ("F", [0, 4, 7]), ("C", [0, 4, 7]), ("G", [0, 4, 7])]

    def add(sig, at):
        i = int(at * SR)
        j = min(len(out), i + len(sig))
        out[i:j] += sig[: j - i]

    kick_s = kick(t_(0.45))
    clap_s = clap(t_(0.3))
    hat_c = hat(t_(0.08))
    hat_o = hat(t_(0.25), True)
    for b in range(bars):
        root, ints = prog[b % 4]
        base = hz(root, 2 if root in "AB" else 2)
        quiet = breakdown[0] <= b <= breakdown[1]
        start = b * bar
        for k in range(4):
            bt = start + k * beat
            if not quiet:
                add(kick_s, bt)
            if k in (1, 3):
                add(clap_s * (0.6 if quiet else 1), bt)
            add(hat_o * (0.5 if quiet else 1), bt + beat / 2)
            for s in range(4):
                add(hat_c * (0.6 + 0.4 * (s % 2)) * (0.5 if quiet else 1), bt + s * beat / 4)
        # 베이스: 8분음표 옥타브 바운스
        for e in range(8):
            f = base * (2 if e % 2 else 1)
            tt = t_(beat / 2)
            sig = onepole_lp(saw(f, tt), 500) * np.exp(-tt * 6) * (0.25 if quiet else 0.55)
            add(sig, start + e * beat / 2)
        # 플럭 아르페지오: 16분음표
        chord = [hz(root, 4) * 2 ** (i / 12) for i in ints]
        for s in range(16):
            f = chord[[0, 1, 2, 1][s % 4]] * (2 if s % 8 >= 4 else 1)
            tt = t_(beat / 4 + 0.08)
            sig = onepole_lp(saw(f, tt) + 0.5 * saw(f * 1.004, tt), 2600) * np.exp(-tt * 18) * 0.16
            add(sig, start + s * beat / 4)
        # 패드
        tt = t_(bar)
        pad = sum(np.sin(2 * np.pi * c / 2 * tt) + 0.3 * np.sin(2 * np.pi * c * tt) for c in chord)
        pad *= np.minimum(1, tt / 0.3) * np.minimum(1, (bar - tt) / 0.3) * (0.10 if quiet else 0.06)
        add(pad, start)
        # 브레이크다운 마지막 마디에 라이저
        if b == breakdown[1]:
            rt = t_(bar)
            riser = bandnoise(bar, 2000, 12000) * (rt / bar) ** 2 * 0.5
            riser += saw(200 + 600 * (rt / bar) ** 2, rt) * (rt / bar) ** 2 * 0.08
            add(riser, start)
    # 엔딩 코드 울림
    end = bars * bar
    tt = t_(2.5)
    chord = [hz("A", 3) * 2 ** (i / 12) for i in [0, 3, 7, 12]]
    add(sum(np.sin(2 * np.pi * c * tt) for c in chord) * np.exp(-tt * 1.6) * 0.25, end)
    add(kick_s, end)
    return out


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("out")
    ap.add_argument("--bpm", type=float, default=120)
    ap.add_argument("--bars", type=int, default=14)
    ap.add_argument("--breakdown", default="5-8")
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    bd = tuple(int(x) for x in a.breakdown.split("-"))
    write(os.path.join(a.out, "snap.wav"), snap())
    write(os.path.join(a.out, "stamp.wav"), stamp())
    write(os.path.join(a.out, "bgm.wav"), bgm(a.bpm, a.bars, bd))
    print("ok", a.out)
