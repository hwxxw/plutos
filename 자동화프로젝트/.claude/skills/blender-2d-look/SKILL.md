---
name: blender-2d-look
description: 블렌더로 '3D로 공간·카메라를 잡고 2D 그림처럼 보이게' 애니메이션을 만드는 법 (블록아웃 → 계단식 카메라 → 툰 셰이딩 → 그리스 펜슬 선화 → 2D 캐릭터 얹기 → 종이 질감). 플루 영상에 3D 레이아웃·시차·원근을 쓰고 싶을 때, 블렌더 헤드리스 렌더가 필요할 때 사용.
---

# 3D 레이아웃 + 2D 그림체 (블렌더 5.3)

코드: `자동화프로젝트/blender/npr2d.py` (도구), `자동화프로젝트/blender/demo_bakery_street.py` (예시 샷).

## 제작 흐름 (레퍼런스 영상 정리 + Blender Studio 사례)
1. **기획·스케치**: 주제·분위기, 캐릭터 주요 포즈를 먼저 정한다.
2. **블록아웃**: 디테일 없이 기본 도형(상자·원기둥·공)으로 바닥·벽·건물을 세운다 → `box() cyl() ball() ground()`.
3. **카메라 먼저**: 샷 앵글과 움직임을 레이아웃에서 확정. 카메라를 매 프레임 부드럽게 움직이면 3D 티가 나므로 **2프레임마다 끊어서(on twos)** 움직인다 → `stepped_camera(step=2)`.
4. **셰이딩**: 조명 효과는 최소. `Diffuse → Shader to RGB → Color Ramp(Constant, 2~3단) → Emission` → `toon(base)`. 빛은 장면 전체 하나(왼쪽 위 앞)로 고정해 명암 방향 통일.
5. **깊이(대기 원근)**: 먼 층일수록 종이색 쪽으로 옅게 → `layer_tint(color, depth)`. 앞·중간·뒤 3층을 항상 둔다.
6. **선화**: 그리스 펜슬 **Line Art**(장면 전체) → `lineart(color, radius)`. 굵기는 `radius`(월드 단위), 각진 모서리만 그리려면 `crease_threshold`. 선을 빼고 싶은 물체는 `obj.lineart.usage = "EXCLUDE"`.
7. **캐릭터**: 2D 로 그린(Remotion 으로 렌더한) 투명 PNG 시퀀스를 3D 동선 위 판에 붙인다 → `sprite()`. 판은 카메라를 향하고(Locked Track), 발밑에 접지 그림자 원판. 원근에 따른 크기 변화는 3D 가 알아서 계산.
8. **합성·질감**: 배경과 캐릭터를 따로 렌더해 겹치고 종이 질감을 곱한다 → `render_passes()` + `composite_cmd()`.
9. **효과**: 물·불·연기는 프레임 단위(스트레이트 어헤드)로 따로 만들어 얹는다.

## 꼭 알아둘 것 (직접 확인함)
- **Shader to RGB 는 EEVEE 전용**. Cycles 에서는 툰 단계가 안 나온다.
- **GPU 없는 서버에서 EEVEE**: `xvfb-run -a -s "-screen 0 1280x1024x24" python 스크립트.py` (Mesa llvmpipe 소프트웨어 렌더). 첫 프레임은 셰이더 준비로 ~30초, 이후 540×960 기준 프레임당 5~9초.
- bpy 모듈: `uv venv --python 3.13 bvenv && uv pip install bpy==5.3.0` (사용자 PC 블렌더와 같은 5.3).
- **그리스 펜슬 선화가 있으면 EEVEE 가 디더/반투명 재질의 깊이를 무시**해 선과 뒤 물체가 캐릭터 판 위로 그려진다 → 반드시 **2패스**: (1) 배경+선화, (2) 캐릭터만(나머지 물체는 `is_holdout=True`, `film_transparent=True`) → 겹치기. 앞 물체가 캐릭터를 가리는 관계는 holdout 덕분에 유지.
- 캐릭터 판 재질: `surface_render_method="DITHERED"` + 알파 0.5 기준으로 딱 자르기(GREATER_THAN) — 반투명 테두리 없음.
- 색이 그대로 나오게 `view_transform="Standard"`.
- Line Art 오브젝트는 기본이 `show_in_front=True`.
- 렌더 엔진 이름은 `BLENDER_EEVEE` (5.x).

## 플루 그림 시퀀스 만들기 (Remotion)
`FluSprite` 컴포지션처럼 배경 없이 Mascot 만 그린 뒤
`npx remotion render FluSprite <폴더> --sequence --image-format=png` → 투명 PNG. 몸 돌리기는 Mascot 의 `turn` (-1 왼쪽 옆 … 0 정면 … 1 오른쪽 옆).

## 참고 자료
- Blender Studio, CowBoi NPR 샷: 카메라 회전을 계단식으로 해 2D 느낌 유지, 배경 플레이블라스트를 카메라에 투영 — https://studio.blender.org/blog/cowboi/
- Blender Studio, Cat Purkour: 3D 공간 속 2D 애니메이션 배치 방법 비교(Child Of 위치 고정, 카메라 공간 드로잉) — https://studio.blender.org/blog/cat-purkour-combining-2d-animation-in-a-3d-environment
- Blender Studio, Wing It! 셰이딩: 툰 셰이더만으로는 부족, 노멀 단순화·외곽선 방식별 장단점 — https://studio.blender.org/blog/shading-and-rendering-of-wing-it
- 그리스 펜슬 애니메이션 매뉴얼 — https://docs.blender.org/manual/en/dev/grease_pencil/animation/introduction.html
- EEVEE 툰 셰이딩(Shader to RGB + Color Ramp) — https://github.com/TehMerow/Tutorials/wiki/Toon-Shading-with-Eevee
