(() => {
  "use strict";

  const VIEW_WIDTH = 1672;
  const VIEW_HEIGHT = 941;
  const ASSET_BASE = "./assets";

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  const phaseLabel = document.getElementById("phase-label");
  const phaseButton = document.getElementById("phase-button");
  const loadingScreen = document.getElementById("loading-screen");
  const loadingDetail = document.getElementById("loading-detail");
  const errorScreen = document.getElementById("error-screen");

  ctx.imageSmoothingEnabled = false;

  const paths = {
    backgrounds: {
      prep: `${ASSET_BASE}/backgrounds/day_bg.png`,
      open: `${ASSET_BASE}/backgrounds/night_bg.png`,
    },
    equipment: {
      sink: `${ASSET_BASE}/equipment/sink.png`,
      doma: `${ASSET_BASE}/equipment/doma.png`,
      firehall: `${ASSET_BASE}/equipment/firehall.png`,
      grill: `${ASSET_BASE}/equipment/grill.png`,
      frier: `${ASSET_BASE}/equipment/frier.png`,
    },
    character: {
      front: [1, 2, 3].map((n) => `${ASSET_BASE}/character/breath/front_${n}.png`),
      back: [1, 2, 3].map((n) => `${ASSET_BASE}/character/breath/back_${n}.png`),
      left: [1, 2, 3].map((n) => `${ASSET_BASE}/character/breath/left_${n}.png`),
      right: [1, 2, 3].map((n) => `${ASSET_BASE}/character/breath/right_${n}.png`),
    },
  };

  /*
   * 원본 PNG는 투명 여백을 포함합니다.
   * 아래 crop 값으로 캐릭터만 잘라 그립니다.
   * 에셋 비율을 크게 변경했다면 이 값도 조정하세요.
   */
  const characterCrop = {
    front: { sx: 277, sy: 61, sw: 491, sh: 1411 },
    back: { sx: 291, sy: 93, sw: 442, sh: 1334 },
    left: { sx: 322, sy: 89, sw: 397, sh: 1343 },
    right: { sx: 291, sy: 103, sw: 404, sh: 1345 },
  };

  const equipmentLayout = [
    {
      key: "sink",
      x: 286,
      y: 333,
      width: 244,
      height: 272,
      crop: { sx: 223, sy: 160, sw: 803, sh: 896 },
    },
    {
      key: "doma",
      x: 502,
      y: 351,
      width: 224,
      height: 245,
      crop: { sx: 272, sy: 247, sw: 702, sh: 767 },
    },
    {
      key: "firehall",
      x: 704,
      y: 326,
      width: 249,
      height: 266,
      crop: { sx: 198, sy: 229, sw: 869, sh: 815 },
    },
    {
      key: "grill",
      x: 924,
      y: 322,
      width: 238,
      height: 274,
      crop: { sx: 248, sy: 209, sw: 776, sh: 840 },
    },
    {
      key: "frier",
      x: 1146,
      y: 306,
      width: 184,
      height: 302,
      crop: { sx: 345, sy: 82, sw: 564, sh: 1040 },
    },
  ];

  const images = {
    backgrounds: {},
    equipment: {},
    character: {
      front: [],
      back: [],
      left: [],
      right: [],
    },
  };

  const state = {
    phase: "prep",
    lastTime: performance.now(),
    animationElapsed: 0,
    animationFrame: 0,
    keys: new Set(),
    player: {
      x: VIEW_WIDTH * 0.5,
      y: 666,
      direction: "front",
      speed: 260,
      drawHeight: 255,
    },
  };

  const walkArea = {
    left: 235,
    right: 1438,
    top: 512,
    bottom: 704,
  };

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.decoding = "async";
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error(`이미지 로드 실패: ${src}`));
      image.src = src;
    });
  }

  async function loadAssets() {
    const jobs = [];

    jobs.push(
      loadImage(paths.backgrounds.prep).then((img) => {
        images.backgrounds.prep = img;
      })
    );
    jobs.push(
      loadImage(paths.backgrounds.open).then((img) => {
        images.backgrounds.open = img;
      })
    );

    Object.entries(paths.equipment).forEach(([key, src]) => {
      jobs.push(
        loadImage(src).then((img) => {
          images.equipment[key] = img;
        })
      );
    });

    Object.entries(paths.character).forEach(([direction, sources]) => {
      sources.forEach((src, index) => {
        jobs.push(
          loadImage(src).then((img) => {
            images.character[direction][index] = img;
          })
        );
      });
    });

    let completed = 0;
    await Promise.all(
      jobs.map((job) =>
        job.then(() => {
          completed += 1;
          loadingDetail.textContent = `${completed} / ${jobs.length}`;
        })
      )
    );
  }

  function setPhase(nextPhase) {
    state.phase = nextPhase;
    document.body.dataset.phase = nextPhase;

    if (nextPhase === "prep") {
      phaseLabel.textContent = "운영 준비";
      phaseButton.textContent = "영업 시작";
    } else {
      phaseLabel.textContent = "운영 중";
      phaseButton.textContent = "준비 화면";
    }
  }

  function togglePhase() {
    setPhase(state.phase === "prep" ? "open" : "prep");
  }

  function update(deltaSeconds) {
    let horizontal = 0;
    let vertical = 0;

    if (state.keys.has("ArrowLeft") || state.keys.has("KeyA")) horizontal -= 1;
    if (state.keys.has("ArrowRight") || state.keys.has("KeyD")) horizontal += 1;
    if (state.keys.has("ArrowUp") || state.keys.has("KeyW")) vertical -= 1;
    if (state.keys.has("ArrowDown") || state.keys.has("KeyS")) vertical += 1;

    const isMoving = horizontal !== 0 || vertical !== 0;

    if (isMoving) {
      const length = Math.hypot(horizontal, vertical) || 1;
      horizontal /= length;
      vertical /= length;

      state.player.x += horizontal * state.player.speed * deltaSeconds;
      state.player.y += vertical * state.player.speed * deltaSeconds;

      if (Math.abs(horizontal) > Math.abs(vertical)) {
        state.player.direction = horizontal < 0 ? "left" : "right";
      } else {
        state.player.direction = vertical < 0 ? "back" : "front";
      }
    }

    state.player.x = Math.max(walkArea.left, Math.min(walkArea.right, state.player.x));
    state.player.y = Math.max(walkArea.top, Math.min(walkArea.bottom, state.player.y));

    state.animationElapsed += deltaSeconds * 1000;
    const frameDuration = isMoving ? 145 : 330;

    if (state.animationElapsed >= frameDuration) {
      state.animationElapsed %= frameDuration;
      state.animationFrame = (state.animationFrame + 1) % 3;
    }
  }

  function drawBackground() {
    const background = images.backgrounds[state.phase];
    ctx.drawImage(background, 0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  }

  function drawEquipment() {
    equipmentLayout.forEach((item) => {
      const image = images.equipment[item.key];
      const c = item.crop;
      ctx.drawImage(
        image,
        c.sx,
        c.sy,
        c.sw,
        c.sh,
        item.x,
        item.y,
        item.width,
        item.height
      );
    });
  }

  function drawCharacterShadow() {
    const scale = 1 - ((state.player.y - walkArea.top) / (walkArea.bottom - walkArea.top)) * 0.1;
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = "#000";
    ctx.beginPath();
    ctx.ellipse(
      state.player.x,
      state.player.y + 5,
      39 * scale,
      14 * scale,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();
  }

  function drawCharacter() {
    const direction = state.player.direction;
    const frames = images.character[direction];
    const image = frames[state.animationFrame] || frames[0];
    const crop = characterCrop[direction];

    const drawHeight = state.player.drawHeight;
    const drawWidth = drawHeight * (crop.sw / crop.sh);
    const bob = state.animationFrame === 1 ? -2 : 0;

    drawCharacterShadow();

    ctx.drawImage(
      image,
      crop.sx,
      crop.sy,
      crop.sw,
      crop.sh,
      Math.round(state.player.x - drawWidth / 2),
      Math.round(state.player.y - drawHeight + bob),
      Math.round(drawWidth),
      Math.round(drawHeight)
    );
  }

  function render() {
    ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    drawBackground();
    drawEquipment();
    drawCharacter();
  }

  function frame(now) {
    const deltaSeconds = Math.min((now - state.lastTime) / 1000, 0.05);
    state.lastTime = now;

    update(deltaSeconds);
    render();
    requestAnimationFrame(frame);
  }

  function preventGameKeyScroll(event) {
    const gameKeys = [
      "ArrowUp",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "Space",
    ];
    if (gameKeys.includes(event.code)) {
      event.preventDefault();
    }
  }

  window.addEventListener("keydown", (event) => {
    preventGameKeyScroll(event);

    if (event.code === "KeyP" && !event.repeat) {
      togglePhase();
      return;
    }

    state.keys.add(event.code);
  });

  window.addEventListener("keyup", (event) => {
    preventGameKeyScroll(event);
    state.keys.delete(event.code);
  });

  window.addEventListener("blur", () => {
    state.keys.clear();
  });

  phaseButton.addEventListener("click", togglePhase);

  async function start() {
    try {
      setPhase("prep");
      await loadAssets();
      loadingScreen.hidden = true;
      state.lastTime = performance.now();
      requestAnimationFrame(frame);
    } catch (error) {
      console.error(error);
      loadingScreen.hidden = true;
      errorScreen.hidden = false;
    }
  }

  start();
})();
