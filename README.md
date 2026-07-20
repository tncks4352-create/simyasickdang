# 심야식당 프로토타입

현재 포함된 기능만 구현한 이동 테스트용 프로토타입입니다.

## 구현 범위

- 운영 준비: 낮 배경
- 운영 중: 밤 배경
- 우측 하단 버튼으로 운영 준비/운영 중 전환
- WASD 또는 방향키 이동
- 바라보는 방향에 맞춰 3프레임 숨쉬기 애니메이션 재생
- 반응형 16:9 화면
- 조리기구 배치
- 주문, 상호작용, 충돌, 미니게임, 손님, 재고 기능은 아직 없음

## 실행 방법

`index.html`을 더블클릭하면 실행됩니다.

브라우저 보안 설정 때문에 로컬 실행이 막히는 환경에서는 폴더 안의
`run_local_server.bat`을 실행한 뒤 아래 주소로 접속하세요.

`http://localhost:8000`

## 조작

- 이동: `W A S D`
- 이동: 방향키
- 운영 상태 전환: 우측 하단 버튼
- 개발용 빠른 전환: `P`

## 에셋 경로

코드에서 사용하는 기본 경로는 다음과 같습니다.

```text
assets/
├─ backgrounds/
│  ├─ day_bg.png
│  └─ night_bg.png
├─ equipment/
│  ├─ sink.png
│  ├─ doma.png
│  ├─ firehall.png
│  ├─ grill.png
│  └─ frier.png
└─ character/
   └─ breath/
      ├─ front_1.png
      ├─ front_2.png
      ├─ front_3.png
      ├─ back_1.png
      ├─ back_2.png
      ├─ back_3.png
      ├─ left_1.png
      ├─ left_2.png
      ├─ left_3.png
      ├─ right_1.png
      ├─ right_2.png
      └─ right_3.png
```

에셋을 교체할 때는 같은 파일명과 경로를 유지하면 코드 수정 없이 반영됩니다.

## 배치 조정 위치

### 조리기구 위치와 크기

`js/game.js`의 `equipmentLayout`

```js
const equipmentLayout = [
  { key: "sink", x: 286, y: 333, width: 244, height: 272, ... },
  ...
];
```

- `x`, `y`: 화면 내 위치
- `width`, `height`: 표시 크기

### 캐릭터 이동 범위

`js/game.js`의 `walkArea`

```js
const walkArea = {
  left: 235,
  right: 1438,
  top: 512,
  bottom: 704,
};
```

### 캐릭터 시작 위치와 크기

`js/game.js`의 `state.player`

```js
player: {
  x: VIEW_WIDTH * 0.5,
  y: 666,
  direction: "front",
  speed: 260,
  drawHeight: 255,
}
```

## 파일 구성

```text
simbapsikdang_prototype/
├─ index.html
├─ README.md
├─ run_local_server.bat
├─ css/
│  └─ style.css
├─ js/
│  └─ game.js
└─ assets/
   └─ ...
```
