# 실사 사진 출처

위키미디어 공용 사진을 `tools/photo_tone.py`로 배경 제거(rembg) → 파랑 한 톤 그라데이션 맵 → 종이 질감 → 오림 테두리 처리했다.
모두 CC0 또는 퍼블릭 도메인이라 출처 표기 의무는 없지만 기록해 둔다.

| 파일 | 원본 | 라이선스 | 처리 옵션 |
| --- | --- | --- | --- |
| tv.png | [Old Philips television set, pic8.JPG](https://commons.wikimedia.org/wiki/File:Old_Philips_television_set,_pic8.JPG) | CC0 | `--poly "214,96 330,86 1012,128 1040,175 1040,612 1000,642 625,808 598,852 560,852 262,694 232,650" --max 900` |
| kimchi-jjigae.png | [Kimchi jjigae - Kogi, Brighton 2023-11-15.jpg](https://commons.wikimedia.org/wiki/File:Kimchi_jjigae_-_Kogi,_Brighton_2023-11-15.jpg) | CC0 | `--max 900 --gamma 0.62` |
| mousetrap.png | [Victor-Mousetrap.jpg](https://commons.wikimedia.org/wiki/File:Victor-Mousetrap.jpg) | Public domain | `--max 1000` (상표는 화면에서 2.7% 스티커로 가림) |
| snail.png | [Snail Camp Gully Creek.jpg](https://commons.wikimedia.org/wiki/File:Snail_Camp_Gully_Creek.jpg) | CC0 | `--max 800` |
| fuel-nozzle.png | [Pumping gas by hand.JPG](https://commons.wikimedia.org/wiki/File:Pumping_gas_by_hand.JPG) | CC0 | `--poly "170,89 800,89 845,330 812,560 800,945 170,945" --max 800` |
| napa-cabbage.png | [6094Chicken napa cabbage 01.jpg](https://commons.wikimedia.org/wiki/File:6094Chicken_napa_cabbage_01.jpg) | CC0 | `--max 800` |

옵션의 좌표는 1280px 썸네일(rembg 처리 후) 기준이다.

## 버핏 정지 이미지 (BuffettStill)

| 파일 | 원본 | 라이선스 | 처리 |
| --- | --- | --- | --- |
| buffett_cut.png | [Warren Buffett in 2010.jpg](https://commons.wikimedia.org/wiki/File:Warren_Buffett_in_2010.jpg) (백악관 촬영) | 미국 퍼블릭 도메인 | rembg 배경 제거, 파랑 그라데이션 맵, 종이 테두리 (`--rembg --max 600 --palette blue`) |
| kiewit_plaza.png | [OmahaKiewitPlaza.jpg](https://commons.wikimedia.org/wiki/File:OmahaKiewitPlaza.jpg) (JonClee86) | CC BY-SA 3.0 | 파랑 그라데이션 맵, 종이 테두리 (`--max 620 --palette blue`). 저작자 표기 필요, 공유 조건 승계 |
