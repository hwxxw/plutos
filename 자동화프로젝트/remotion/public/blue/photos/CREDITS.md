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

## 버핏 릴스 (BlueBuffett)

위 `buffett_cut.png`에 더해 아래 사진을 쓴다. 모두 퍼블릭 도메인 또는 CC0. 처리는 `--max 1000 --palette blue`(지폐는 `--max 900`)로 파랑 그라데이션 맵과 종이 테두리를 입혔다.

| 파일 | 원본 | 라이선스 |
| --- | --- | --- |
| buffett_full.png | [Warren Buffett in 2010.jpg](https://commons.wikimedia.org/wiki/File:Warren_Buffett_in_2010.jpg) (배경 유지, `--palette blue`) | 미국 퍼블릭 도메인 |
| hathaway_mill.png | [Hathaway Mills.jpg](https://commons.wikimedia.org/wiki/File:Hathaway_Mills.jpg) (Marcbela) | 퍼블릭 도메인 |
| berkshire_meeting.png | [Berkshire Hathaway Annual Meeting 2025.jpg](https://commons.wikimedia.org/wiki/File:Berkshire_Hathaway_Annual_Meeting_2025.jpg) (Good-investing) | CC0 |
| nyse_floor.png | [Defense.gov News Photo 000706-N-1110A-505.jpg](https://commons.wikimedia.org/wiki/File:Defense.gov_News_Photo_000706-N-1110A-505.jpg) (미 해군) | 미국 퍼블릭 도메인 |
| nyse_ticker.png | [Automatic ticker apparatus, New York Stock Exchange. View of stations from floor LCCN2013647238.jpg](https://commons.wikimedia.org/wiki/File:Automatic_ticker_apparatus,_New_York_Stock_Exchange._View_of_stations_from_floor_LCCN2013647238.jpg) (미 의회도서관) | 퍼블릭 도메인 |
| coin_set.png | [1986 Prestige Proof Set Front.jpg](https://commons.wikimedia.org/wiki/File:1986_Prestige_Proof_Set_Front.jpg) (Leonid.Zolotarev) | CC0 |
| dollar_bill.png | [United States one dollar bill, obverse.jpg](https://commons.wikimedia.org/wiki/File:United_States_one_dollar_bill,_obverse.jpg) | 미국 퍼블릭 도메인 (미국 화폐 이미지 사용 규정은 별도) |

BGM은 Mixkit #22 Piano Reflections (`tools/bgm_sources.md`), 효과음은 `public/sfx/`의 업로드본과 합성음.

## 세종 중학교 흉기 사건 정지 이미지 (BlueStalkStills, `stalk/`)

실제 인물·학교를 식별할 수 있는 사진은 쓰지 않고 일반 장면 사진만 썼다. 처리는 `--max 1000 --palette blue`.

| 파일 | 원본 | 라이선스 |
| --- | --- | --- |
| stalk/crime_tape.png | [Crime-scene-do-not-cross.jpg](https://commons.wikimedia.org/wiki/File:Crime-scene-do-not-cross.jpg) (Pexels) | CC0 |
| stalk/hallway.png | [2nd floor hallway.JPG](https://commons.wikimedia.org/wiki/File:2nd_floor_hallway.JPG) | 퍼블릭 도메인 |
| stalk/gavel.png | [Mötesklubba.jpg](https://commons.wikimedia.org/wiki/File:M%C3%B6tesklubba.jpg) (Pixabay 265849) | CC0 |
| stalk/classroom.png | [Classroom 3rd floor.JPG](https://commons.wikimedia.org/wiki/File:Classroom_3rd_floor.JPG) | 퍼블릭 도메인 |
| stalk/classroom_side.png | [A Sideview of an Empty Classroom.jpg](https://commons.wikimedia.org/wiki/File:A_Sideview_of_an_Empty_Classroom.jpg) | CC0 |
| stalk/corridor_doors.png | [北一女中光復樓迴廊.jpg](https://commons.wikimedia.org/wiki/File:%E5%8C%97%E4%B8%80%E5%A5%B3%E4%B8%AD%E5%85%89%E5%BE%A9%E6%A8%93%E8%BF%B4%E5%BB%8A.jpg) | CC0 |
