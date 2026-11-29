#!/usr/bin/env bash
# ffmpeg 로 효과음을 "직접 합성" — 외부 음원을 쓰지 않으므로 저작권/라이선스 문제 없음.
# 사용: tools/sfx.sh [출력폴더=remotion/public/sfx]
# 생성: whoosh, whoosh-low, pop, click, ding, riser, impact, glitch, swipe, sparkle, bass-drop, tick
set -euo pipefail
OUT=${1:-"$(cd "$(dirname "$0")/.." && pwd)/remotion/public/sfx"}
mkdir -p "$OUT"
F="ffmpeg -loglevel error -y"
R=48000

# 바람 소리 휙: 핑크노이즈 + 대역통과 스윕 + 부드러운 엔벨로프
$F -f lavfi -i "anoisesrc=c=pink:r=$R:d=0.7:a=0.9" -af \
 "highpass=f=300,lowpass=f=6000,volume='0.2+0.8*sin(PI*t/0.7)':eval=frame,afade=t=in:d=0.25,afade=t=out:st=0.35:d=0.35,aecho=0.6:0.3:40:0.2,volume=20dB,alimiter=limit=0.9" "$OUT/whoosh.wav"
$F -f lavfi -i "anoisesrc=c=brown:r=$R:d=0.9:a=1" -af \
 "lowpass=f=1200,afade=t=in:d=0.35,afade=t=out:st=0.4:d=0.5,volume=1.6" "$OUT/whoosh-low.wav"
# 팝: 빠르게 내려가는 사인 + 짧은 감쇠
$F -f lavfi -i "aevalsrc='sin(2*PI*(900-700*t/0.12)*t)*exp(-28*t)':s=$R:d=0.18" "$OUT/pop.wav"
# 클릭(UI): 아주 짧은 노이즈 버스트
$F -f lavfi -i "aevalsrc='(random(0)*2-1)*exp(-400*t)+0.5*sin(2*PI*2500*t)*exp(-120*t)':s=$R:d=0.05" "$OUT/click.wav"
# 딩(알림): 배음 있는 벨
$F -f lavfi -i "aevalsrc='(sin(2*PI*1318*t)+0.5*sin(2*PI*2636*t)+0.25*sin(2*PI*3954*t))*exp(-4*t)*0.4':s=$R:d=1.2" "$OUT/ding.wav"
# 라이저(긴장 상승): 상승 톱니 + 노이즈
$F -f lavfi -i "aevalsrc='0.3*(2*mod((200+800*t*t/4)*t,1)-1)*(t/2)':s=$R:d=2" -f lavfi -i "anoisesrc=c=white:r=$R:d=2:a=0.3" \
 -filter_complex "[1]highpass=f=2000,volume='t/2':eval=frame[n];[0]lowpass=f=4000[s];[s][n]amix=inputs=2:normalize=0,afade=t=out:st=1.9:d=0.1" "$OUT/riser.wav"
# 임팩트(쿵): 저음 사인 하강 + 노이즈 어택 + 잔향
$F -f lavfi -i "aevalsrc='sin(2*PI*(120-80*t)*t)*exp(-5*t)+0.6*(random(0)*2-1)*exp(-60*t)':s=$R:d=1.2" -af "lowpass=f=3000,aecho=0.8:0.5:60|120:0.3|0.2,volume=1.2" "$OUT/impact.wav"
# 글리치: 잘게 끊기는 사각파/노이즈
$F -f lavfi -i "aevalsrc='(gt(mod(t*37,1),0.5)*2-1)*0.3*gt(sin(2*PI*13*t),0)+0.2*(random(0)*2-1)*gt(mod(t*23,1),0.7)':s=$R:d=0.45" -af "afade=t=out:st=0.35:d=0.1" "$OUT/glitch.wav"
# 스와이프: 짧고 밝은 휙
$F -f lavfi -i "anoisesrc=c=white:r=$R:d=0.3:a=0.8" -af "highpass=f=2500,afade=t=in:d=0.08,afade=t=out:st=0.1:d=0.2" "$OUT/swipe.wav"
# 반짝(스파클): 고음 사인 여러 개가 순차 감쇠
$F -f lavfi -i "aevalsrc='0.25*(sin(2*PI*2093*t)*exp(-10*t)+sin(2*PI*2637*max(t-0.07,0))*exp(-10*max(t-0.07,0))*gte(t,0.07)+sin(2*PI*3136*max(t-0.14,0))*exp(-10*max(t-0.14,0))*gte(t,0.14))':s=$R:d=0.8" "$OUT/sparkle.wav"
# 베이스 드롭
$F -f lavfi -i "aevalsrc='0.9*sin(2*PI*(90*exp(-2*t))*t)*exp(-1.5*t)':s=$R:d=1.5" "$OUT/bass-drop.wav"
# 틱(카운트/타이핑)
$F -f lavfi -i "aevalsrc='sin(2*PI*1800*t)*exp(-250*t)':s=$R:d=0.03" "$OUT/tick.wav"

ls -1 "$OUT"
