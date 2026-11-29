"""
일상 소리 합성 (numpy, 외부 음원 없음): 메시지 알림, 열쇠 찰랑, 셔터 올리기, 룸톤, 톡, 툭, 틱
사용: python3 tools/sfx_daily.py <출력폴더>
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
from music import SR, bandnoise, t_, write  # noqa: E402

rng = np.random.default_rng(3)


def notify():
    t = t_(0.5)
    a = np.sin(2 * np.pi * 1318.5 * t) * np.exp(-t * 14) * (t < 0.25)
    t2 = np.maximum(t - 0.12, 0)
    b = np.sin(2 * np.pi * 1760 * t2) * np.exp(-t2 * 10) * (t >= 0.12)
    return (a + b) * (1 + 0.2 * np.sin(2 * np.pi * 3 * t))


def keys():
    # 작은 금속 열쇠가 부딪히는 소리: 비조화 배음 여러 개 + 짧은 충돌 2회
    out = np.zeros(int(0.9 * SR))
    for k, at in enumerate([0.0, 0.055, 0.13]):
        t = t_(0.7)
        partials = [3150, 4870, 6230, 7710, 9420]
        sig = sum(np.sin(2 * np.pi * f * (1 + 0.01 * k) * t + rng.random() * 6) * np.exp(-t * (14 + i * 6)) / (i + 1) for i, f in enumerate(partials))
        sig += bandnoise(0.7, 3000, 12000) * np.exp(-t * 120) * 0.6
        i0 = int(at * SR)
        out[i0 : i0 + len(sig)] += sig * (1, 0.6, 0.35)[k]
    return out


def shutter():
    dur = 1.1
    t = t_(dur)
    out = bandnoise(dur, 200, 2500) * 0.25 * np.minimum(1, t / 0.1) * np.minimum(1, (dur - t) / 0.2)
    rate = 18
    for k in range(int(dur * rate)):
        at = k / rate * (1 + 0.15 * rng.random())
        tt = t_(0.05)
        click = bandnoise(0.05, 800, 5000) * np.exp(-tt * 90)
        i0 = int(at * SR)
        if i0 + len(click) < len(out):
            out[i0 : i0 + len(click)] += click * 0.8
    return out


def roomtone():
    t = t_(4)
    return bandnoise(4, 80, 1200) * 0.05 * np.minimum(1, t / 0.5) * np.minimum(1, (4 - t) / 0.5)


def tok():
    t = t_(0.15)
    return np.sin(2 * np.pi * (700 - 300 * t) * t) * np.exp(-t * 45)


def thud():
    t = t_(0.5)
    return np.sin(2 * np.pi * (110 - 40 * t) * t) * np.exp(-t * 12) + bandnoise(0.5, 100, 800) * np.exp(-t * 40) * 0.3


def tick():
    t = t_(0.06)
    return np.sin(2 * np.pi * 2200 * t) * np.exp(-t * 160)


if __name__ == "__main__":
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    for name, fn in [("notify", notify), ("keys", keys), ("shutter", shutter), ("roomtone", roomtone), ("tok", tok), ("thud", thud), ("tick", tick)]:
        write(os.path.join(out, f"{name}.wav"), fn())
    print("ok")
