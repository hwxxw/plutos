# 3D 플루

| 파일 | 내용 |
| --- | --- |
| `Bangul_Dance.blend` | 원본 동글이 방울이(물방울 몸, 짧은 팔다리, 120BPM 사이드 스텝) |
| `Bangul_Dance_round.blend` | 원본을 더 동글동글하게 다듬은 버전 (`tools/roundify.py`) |
| `Plu_Slim.blend` | **살 뺀 플루** — 같은 물방울 얼굴 + 날씬한 사람형 몸 (`tools/plu_slim.py`) |
| `Plu_Slim.fbx` | 살 뺀 플루 + 뼈대(Mixamo 뼈 이름, T자세). Mixamo·Unity·Unreal·Blender 리타깃용 |
| `Plu_Slim_mesh_for_mixamo.fbx` | 뼈 없는 메시만. Mixamo 자동 리깅에 직접 올릴 때 |
| `../remotion/public/bangul/plu_slim.glb` | 살 뺀 플루 (three.js / Remotion 용) |

## 살 뺀 플루 리그
- 뼈 28개, 이름은 Mixamo 표준: `mixamorig:Hips, Spine, Spine1, Spine2, Neck, Head, HeadTop_End,`
  `Left/RightShoulder, Arm, ForeArm, Hand, HandThumb1~2, Left/RightUpLeg, Leg, Foot, ToeBase`
- 기본 자세: T자세(팔 수평), 얼굴은 -Y(앞), 캐릭터 왼쪽 = +X, 발바닥 z=0, 키 약 2.93
- 물방울 꼭지: `Plu_Tip` (Head 의 자식) — 춤 데이터에는 없으니 따로 흔들어 주면 생동감이 산다
- 눈·눈동자·입은 Head 뼈에 100% 붙어 있다

## 사람 춤 입히기
1. **Mixamo 춤**: mixamo.com 에서 같은 이름 체계의 춤 FBX(Without Skin)를 받아 Blender 에서 이 리그에 액션을 연결하면 뼈 이름이 같아 그대로 맞는다.
   또는 `Plu_Slim_mesh_for_mixamo.fbx` 를 Mixamo 에 올려 자동 리깅 후 춤을 골라 받는다.
2. **사람 영상에서**: MediaPipe 로 영상 속 사람의 관절을 뽑아 이 리그의 뼈 회전으로 옮긴다(파이프라인 준비 예정).

## 다시 만들기
```
uv venv -p /usr/bin/python3.13 venv && uv pip install -p venv/bin/python bpy
venv/bin/python 3d/tools/plu_slim.py -- 3d/Bangul_Dance.blend <출력폴더>
```
