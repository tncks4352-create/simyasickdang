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
      sink: `${ASSET_BASE}/equipment/sink_front_v2.png`,
      doma: `${ASSET_BASE}/equipment/doma_front.png`,
      firehall: `${ASSET_BASE}/equipment/firehall_front.png`,
      grill: `${ASSET_BASE}/equipment/grill_front.png`,
      frier: `${ASSET_BASE}/equipment/frier_front.png`,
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
      x: 473,
      y: 299,
      width: 145,
      height: 201,
      crop: { sx: 302, sy: 146, sw: 649, sh: 901 },
    },
    {
      key: "doma",
      x: 618,
      y: 323,
      width: 156,
      height: 177,
      crop: { sx: 259, sy: 210, sw: 736, sh: 834 },
    },
    {
      key: "firehall",
      x: 774,
      y: 310,
      width: 178,
      height: 190,
      crop: { sx: 216, sy: 187, sw: 821, sh: 870 },
    },
    {
      key: "grill",
      x: 952,
      y: 310,
      width: 174,
      height: 190,
      crop: { sx: 195, sy: 145, sw: 864, sh: 943 },
    },
    {
      key: "frier",
      x: 1126,
      y: 299,
      width: 93,
      height: 201,
      crop: { sx: 232, sy: 119, sw: 557, sh: 1216 },
    },
  ];

  /*
   * Future UI safe areas from the reference layout:
   * top 170px, left 250px, right 280px.
   * Keep these regions visually open until their UI is implemented.
   */
  const equipmentWallLine = {
    left: 465,
    right: 1227,
    floorY: 500,
  };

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
    ctx.save();
    ctx.filter =
      state.phase === "open"
        ? "brightness(0.66) saturate(0.82) sepia(0.12)"
        : "brightness(1.04) saturate(0.96)";

    ctx.save();
    ctx.filter = "none";
    const contactShadow = ctx.createLinearGradient(
      0,
      equipmentWallLine.floorY - 18,
      0,
      equipmentWallLine.floorY + 14
    );
    contactShadow.addColorStop(0, "rgba(26, 15, 9, 0)");
    contactShadow.addColorStop(0.55, "rgba(26, 15, 9, 0.2)");
    contactShadow.addColorStop(1, "rgba(26, 15, 9, 0)");
    ctx.fillStyle = contactShadow;
    ctx.fillRect(
      equipmentWallLine.left,
      equipmentWallLine.floorY - 18,
      equipmentWallLine.right - equipmentWallLine.left,
      32
    );
    ctx.restore();

    equipmentLayout.forEach((item) => {
      const image = images.equipment[item.key];
      const c = item.crop;

      ctx.save();
      if (item.tone) {
        ctx.filter = item.tone[state.phase];
      }
      ctx.shadowColor =
        state.phase === "open"
          ? "rgba(0, 0, 0, 0.72)"
          : "rgba(74, 42, 20, 0.34)";
      ctx.shadowBlur = state.phase === "open" ? 10 : 6;
      ctx.shadowOffsetY = 5;

      const rotation = ((item.rotation || 0) * Math.PI) / 180;
      if (rotation) {
        ctx.translate(item.x + item.width / 2, item.y + item.height / 2);
        ctx.rotate(rotation);
      }

      ctx.drawImage(
        image,
        c.sx,
        c.sy,
        c.sw,
        c.sh,
        rotation ? -item.width / 2 : item.x,
        rotation ? -item.height / 2 : item.y,
        item.width,
        item.height
      );
      ctx.restore();
    });

    ctx.restore();
  }

  function drawSceneLighting() {
    ctx.save();

    if (state.phase === "prep") {
      const daylight = ctx.createLinearGradient(420, 260, 1080, 700);
      daylight.addColorStop(0, "rgba(255, 244, 207, 0.08)");
      daylight.addColorStop(0.52, "rgba(255, 229, 166, 0.045)");
      daylight.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = daylight;
      ctx.fillRect(250, 270, 1150, 450);
    } else {
      ctx.fillStyle = "rgba(8, 12, 24, 0.16)";
      ctx.fillRect(0, 275, VIEW_WIDTH, VIEW_HEIGHT - 275);

      const leftLamp = ctx.createRadialGradient(290, 120, 0, 290, 120, 285);
      leftLamp.addColorStop(0, "rgba(255, 176, 62, 0.16)");
      leftLamp.addColorStop(0.45, "rgba(255, 142, 40, 0.06)");
      leftLamp.addColorStop(1, "rgba(255, 122, 28, 0)");
      ctx.fillStyle = leftLamp;
      ctx.fillRect(0, 0, 620, 520);

      const rightLamp = ctx.createRadialGradient(1380, 120, 0, 1380, 120, 285);
      rightLamp.addColorStop(0, "rgba(255, 176, 62, 0.16)");
      rightLamp.addColorStop(0.45, "rgba(255, 142, 40, 0.06)");
      rightLamp.addColorStop(1, "rgba(255, 122, 28, 0)");
      ctx.fillStyle = rightLamp;
      ctx.fillRect(1050, 0, 622, 520);
    }

    ctx.restore();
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
    drawSceneLighting();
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
