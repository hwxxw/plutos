"""
고급스러운 UI/모션 효과음 합성 (numpy, 외부 음원 없음)
air.wav(글자 등장 스윽), glass.wav(유리 틱), sub.wav(낮은 울림), shimmer.wav(반짝 화음), swoosh.wav(전환)
사용: python3 tools/sfx_premium.py <출력폴더>
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
from music import SR, bandnoise, t_  # noqa: E402
import wave


def write_level(path, x, peak):
    x = x / (np.max(np.abs(x)) + 1e-9) * peak
    st = np.stack([x, x], axis=1)
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((st * 32767).astype(np.int16).tobytes())


def air():
    d = 0.42
    t = t_(d)
    env = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2
    sweep = bandnoise(d, 2500, 9000) * env
    ting = np.sin(2 * np.pi * 2637 * t) * np.exp(-t * 18) * 0.15
    return sweep + ting


def glass():
    t = t_(0.5)
    return sum(np.sin(2 * np.pi * f * t) * np.exp(-t * (30 + i * 12)) / (i + 1) for i, f in enumerate([3520, 5280, 7040])) + bandnoise(0.5, 4000, 12000) * np.exp(-t * 300) * 0.3


def sub():
    t = t_(1.4)
    return np.sin(2 * np.pi * (58 - 12 * t) * t) * np.exp(-t * 3.2) + np.sin(2 * np.pi * 116 * t) * np.exp(-t * 6) * 0.25


def shimmer():
    t = t_(1.6)
    out = np.zeros_like(t)
    for i, f in enumerate([1046.5, 1318.5, 1568, 2093]):
        tt = np.maximum(t - i * 0.06, 0)
        out += np.sin(2 * np.pi * f * tt) * np.exp(-tt * 3.5) * (t >= i * 0.06) * 0.25
    return out


def swoosh():
    d = 0.55
    t = t_(d)
    env = (t / d) ** 1.5 * np.exp(-((t / d) ** 6) * 3)
    return bandnoise(d, 600, 7000) * env


if __name__ == "__main__":
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    for name, fn, peak in [("air", air, 0.45), ("glass", glass, 0.35), ("sub", sub, 0.9), ("shimmer", shimmer, 0.4), ("swoosh", swoosh, 0.5)]:
        write_level(os.path.join(out, f"{name}.wav"), fn(), peak)
    print("ok")


def switch():
    """전등 스위치가 딸깍 켜지는 소리: 날카로운 클릭 + 짧은 몸통 + 아주 작은 잔향"""
    d = 0.22
    t = t_(d)
    click = bandnoise(d, 1500, 7000) * np.exp(-t * 260)
    body = np.sin(2 * np.pi * (240 - 120 * t) * t) * np.exp(-t * 60) * 0.8
    ring = np.sin(2 * np.pi * 3100 * t) * np.exp(-t * 90) * 0.12
    return click * 1.6 + body + ring


if __name__ == "__main__" and len(sys.argv) > 2 and sys.argv[2] == "switch":
    write_level(os.path.join(sys.argv[1], "switch.wav"), switch(), 0.55)
    print("switch ok")
