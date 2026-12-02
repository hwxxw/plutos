"""
pymiere(GPL-3.0) 예제 — 파이썬으로 실행 중인 Premiere Pro 제어 (ExtendScript/CEP 기반 레거시 경로)
설치: pip install pymiere  +  Pymiere Link 확장 설치 (https://github.com/qmasingarbe/pymiere)
주의: 구형 CEP 확장 방식이라 최신 Premiere(25.6+ UXP 전환 이후)에서 동작 여부는 직접 확인 필요.
사용: python batch_export.py <미디어폴더> <출력폴더> <프리셋.epr>
"""
import os
import sys

import pymiere

media_dir, out_dir, preset = sys.argv[1:4]
project = pymiere.objects.app.project

files = [os.path.join(media_dir, f) for f in sorted(os.listdir(media_dir))
         if f.lower().endswith((".mp4", ".mov", ".png", ".jpg"))]
project.importFiles(files, True, project.getInsertionBin(), False)

for path in files:
    name = os.path.splitext(os.path.basename(path))[0]
    item = [i for i in project.rootItem.children if i.name == os.path.basename(path)][0]
    seq = project.createNewSequenceFromClips(name, [item], project.getInsertionBin())
    seq.exportAsMediaDirect(os.path.join(out_dir, name + ".mp4"), preset, 0)  # 0 = 전체 시퀀스
    print("exported", name)
