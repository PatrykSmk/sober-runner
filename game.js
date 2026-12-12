(() => {
  'use strict';

  const W = 960;
  const H = 300;
  const SCALE = 0.5;
  const FLOOR_Y = 238;
  const PLAYER_X = 92;
  const PLAYER_W = 44;
  const PLAYER_H = 47;

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const overlay = document.getElementById('overlay');
  const overlayKicker = document.getElementById('overlay-kicker');
  const overlayTitle = document.getElementById('overlay-title');
  const overlayCopy = document.getElementById('overlay-copy');
  const startButton = document.getElementById('start-button');
  const startPanel = document.getElementById('start-panel');
  const gameoverPanel = document.getElementById('gameover-panel');
  const finalScoreEl = document.getElementById('final-score');
  const nicknameInput = document.getElementById('nickname');
  const submitStatus = document.getElementById('submit-status');
  const restartButton = document.getElementById('restart-button');
  const scoreEl = document.getElementById('score');
  const bestEl = document.getElementById('best');
  const submitButton = document.getElementById('submit-score');

  // Public Supabase project settings. The publishable key is intended for browser use.
  const SUPABASE_URL = 'https://kujkippikxrblbhjdwnp.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_J-GOiaI5N4d4tSIeb3J_ow_pSFS-I55';
  const SUBMIT_SCORE_URL = `${SUPABASE_URL}/functions/v1/submit-score`;

  const files = {
    ride1: 'assets/character/Jazda_1.webp',
    ride2: 'assets/character/Jazda_2.webp',
    crouch: 'assets/character/Kucanie.webp',
    jump: Array.from({length: 7}, (_, i) => `assets/character/Skok${i + 1}.webp`),
    cloud: 'assets/environment/Chmura.webp',
    ground: 'assets/environment/Podloze.webp',
    bag: 'assets/environment/Torebka_Pterodaktyl.webp',
    obstacles: [
      { src: 'assets/obstacles/Maly_Hydrant.webp', w: 17, h: 35, minSpeed: 0, type: 'small' },
      { src: 'assets/obstacles/Maly_Hydrant_Podwojny.webp', w: 34, h: 35, minSpeed: 0, type: 'small' },
      { src: 'assets/obstacles/Maly_Lawka_Potrojny.webp', w: 51, h: 35, minSpeed: 0, type: 'small' },
      { src: 'assets/obstacles/Duza_Skrzynka.webp', w: 25, h: 50, minSpeed: 4.5, type: 'large' },
      { src: 'assets/obstacles/Duza_Skrzynka2.webp', w: 50, h: 50, minSpeed: 4.5, type: 'large' },
      { src: 'assets/obstacles/Duza_Smietnik_Potrojne.webp', w: 75, h: 50, minSpeed: 4.5, type: 'large' }
    ]
  };

  const images = {};
  const allPaths = [files.ride1, files.ride2, files.crouch, ...files.jump,
    files.cloud, files.ground, files.bag, ...files.obstacles.map(o => o.src)];
  let loaded = 0;
  let loadFailed = false;
  allPaths.forEach(path => {
    const img = new Image();
    img.onload = () => { loaded++; if (loaded === allPaths.length) draw(); };
    img.onerror = () => { loadFailed = true; loaded++; if (loaded === allPaths.length) draw(); };
    img.src = path;
    images[path] = img;
  });

  const image = path => images[path];
  const drawImage = (path, x, y, width, height) => {
    const img = image(path);
    if (img && img.complete && img.naturalWidth) {
      ctx.drawImage(img, Math.round(x), Math.round(y), Math.round(width), Math.round(height));
    }
  };

  let state = 'ready';
  let lastTime = 0;
  let elapsed = 0;
  let score = 0;
  let scoreSubmitting = false;
  let scoreSubmitted = false;
  let best = Number(localStorage.getItem('soberRunnerBest') || 0);
  let speed = 360;
  let groundOffset = 0;
  let cloudOffset = 0;
  let spawnTimer = 1.15;
  let obstacles = [];
  let particles = [];
  let player = { jumpY: 0, velocityY: 0, jumping: false, crouching: false, jumpTime: 0, rideFrame: 0 };
  bestEl.textContent = formatScore(best);

  function formatScore(value) { return String(Math.floor(value)).padStart(5, '0'); }
  function random(min, max) { return min + Math.random() * (max - min); }

  function startGame() {
    if (loaded < allPaths.length) return;
    state = 'running';
    score = 0;
    speed = 360;
    elapsed = 0;
    groundOffset = 0;
    cloudOffset = 0;
    spawnTimer = 1.0;
    obstacles = [];
    particles = [];
    player = { jumpY: 0, velocityY: 0, jumping: false, crouching: false, jumpTime: 0, rideFrame: 0 };
    overlay.classList.add('hidden');
    startPanel.hidden = false;
    gameoverPanel.hidden = true;
    submitStatus.textContent = 'ENTER YOUR NICKNAME TO SUBMIT YOUR SCORE';
    nicknameInput.value = '';
    scoreSubmitting = false;
    scoreSubmitted = false;
    submitButton.disabled = false;
    submitButton.textContent = 'SUBMIT SCORE';
    lastTime = performance.now();
    requestAnimationFrame(loop);
  }

  function endGame() {
    state = 'gameover';
    if (score > best) {
      best = Math.floor(score);
      localStorage.setItem('soberRunnerBest', String(best));
      bestEl.textContent = formatScore(best);
    }
    finalScoreEl.textContent = `YOUR SCORE: ${formatScore(score)}  ·  BEST: ${formatScore(best)}`;
    startPanel.hidden = true;
    gameoverPanel.hidden = false;
    overlay.classList.remove('hidden');
    submitStatus.textContent = 'ENTER YOUR NICKNAME TO SUBMIT YOUR SCORE';
    nicknameInput.value = '';
    scoreSubmitting = false;
    scoreSubmitted = false;
    submitButton.disabled = false;
    submitButton.textContent = 'SUBMIT SCORE';
    window.setTimeout(() => nicknameInput.focus(), 60);
  }

  function jump() {
    if (state !== 'running' || player.jumping) return;
    player.crouching = false;
    player.jumping = true;
    player.velocityY = -650;
    player.jumpTime = 0;
  }

  // Pressing DOWN in the air cancels the upward/floaty part of the jump
  // and sends the skater quickly back toward the ground.
  function fastFall() {
    if (state !== 'running' || !player.jumping) return;
    player.velocityY = Math.max(player.velocityY, 1050);
    // Move the flip animation toward its final/landing frames.
    player.jumpTime = Math.max(player.jumpTime, 0.58);
  }

  function chooseObstacle() {
    const eligible = files.obstacles.filter(o => speed / 100 >= o.minSpeed);
    return eligible[Math.floor(Math.random() * eligible.length)];
  }

  function spawnObstacle() {
    const useFlyer = elapsed > 12 && Math.random() < 0.13;
    if (useFlyer) {
      const y = FLOOR_Y - random(72, 105);
      obstacles.push({ flyer: true, x: W + 12, y, w: 46, h: 40, src: files.bag });
      return;
    }
    const spec = chooseObstacle();
    obstacles.push({ ...spec, flyer: false, x: W + 12, y: FLOOR_Y - spec.h });
  }

  function playerSprite() {
    if (player.crouching && !player.jumping) return files.crouch;
    if (player.jumping) {
      const index = Math.min(6, Math.floor((player.jumpTime / 0.72) * 7));
      return files.jump[index];
    }
    return player.rideFrame < 0.11 ? files.ride1 : files.ride2;
  }

  function update(dt) {
    elapsed += dt;
    speed = Math.min(620, 360 + elapsed * 8);
    score += dt * speed * 0.045;
    scoreEl.textContent = formatScore(score);

    if (player.jumping) {
      player.jumpTime += dt;
      player.velocityY += 1650 * dt;
      player.jumpY -= player.velocityY * dt;
      if (player.jumpY <= 0) {
        player.jumpY = 0;
        player.velocityY = 0;
        player.jumping = false;
        player.jumpTime = 0;
      }
    }
    player.rideFrame = (player.rideFrame + dt) % 0.22;
    player.crouching = keys.down && !player.jumping;

    groundOffset = (groundOffset + speed * dt) % 600;
    cloudOffset = (cloudOffset + speed * 0.12 * dt) % 520;

    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnObstacle();
      spawnTimer = random(1.05, 1.65) * (360 / speed);
      spawnTimer = Math.max(0.78, spawnTimer);
    }

    obstacles.forEach(o => { o.x -= speed * dt; });
    obstacles = obstacles.filter(o => o.x + o.w > -30);

    const ducking = player.crouching;
    const px = PLAYER_X + (ducking ? 8 : 8);
    const py = FLOOR_Y - (ducking ? 25 : 39) - player.jumpY;
    const pw = ducking ? 43 : 30;
    const ph = ducking ? 21 : 31;

    for (const o of obstacles) {
      const ox = o.x + (o.flyer ? 4 : 2);
      const oy = o.y + (o.flyer ? 5 : 3);
      const ow = o.w - (o.flyer ? 8 : 4);
      const oh = o.h - (o.flyer ? 10 : 5);
      if (px < ox + ow && px + pw > ox && py < oy + oh && py + ph > oy) {
        endGame();
        return;
      }
    }
  }

  function drawBackground() {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, W, H);

    // Distant clouds, scrolling slowly.
    const cloudW = 46, cloudH = 14;
    for (let i = 0; i < 3; i++) {
      const x = ((i * 390 + 180 - cloudOffset) % (W + 100) + (W + 100)) % (W + 100) - 30;
      drawImage(files.cloud, x, 48 + (i % 2) * 35, cloudW, cloudH);
    }

    // Repeating ground texture; the supplied strip is 2x and shown at half size.
    for (let x = -groundOffset; x < W; x += 600) {
      drawImage(files.ground, x, FLOOR_Y - 4, 600, 12);
    }
  }

  function drawPlayer() {
    const path = playerSprite();
    const isCrouch = path === files.crouch;
    const w = isCrouch ? 59 : 44;
    const h = isCrouch ? 25 : 47;
    const x = isCrouch ? PLAYER_X - 7 : PLAYER_X;
    const y = FLOOR_Y - h - player.jumpY;
    drawImage(path, x, y, w, h);
  }

  function drawObstacles() {
    for (const o of obstacles) {
      drawImage(o.src, o.x, o.y, o.w, o.h);
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    drawBackground();
    drawObstacles();
    drawPlayer();
    if (loadFailed) {
      ctx.fillStyle = '#b00020';
      ctx.font = '12px monospace';
      ctx.fillText('Some assets failed to load. Check the assets folder.', 18, 22);
    }
  }

  function loop(now) {
    if (state !== 'running') return;
    const dt = Math.min((now - lastTime) / 1000, 0.032);
    lastTime = now;
    update(dt);
    draw();
    if (state === 'running') requestAnimationFrame(loop);
  }

  const keys = { down: false };
  window.addEventListener('keydown', event => {
    if (['Space', 'ArrowUp', 'ArrowDown'].includes(event.code)) event.preventDefault();
    if (event.code === 'Space' || event.code === 'ArrowUp') {
      if (state !== 'running') startGame();
      else jump();
    }
    if (event.code === 'ArrowDown') {
      keys.down = true;
      if (!event.repeat) fastFall();
    }
    if (event.code === 'KeyR' && state === 'running') startGame();
  });
  window.addEventListener('keyup', event => {
    if (event.code === 'ArrowDown') keys.down = false;
  });
  window.addEventListener('blur', () => { keys.down = false; });
  let touchStart = null;
  canvas.addEventListener('pointerdown', event => {
    touchStart = { x: event.clientX, y: event.clientY, time: performance.now() };
    if (state !== 'running') startGame();
  });
  canvas.addEventListener('pointerup', event => {
    if (!touchStart || state !== 'running') {
      touchStart = null;
      return;
    }
    const dx = event.clientX - touchStart.x;
    const dy = event.clientY - touchStart.y;
    if (dy < -24) {
      jump();                 // swipe up = jump
    } else if (dy > 24) {
      keys.down = true;
      fastFall();             // swipe down = fast-fall / duck
      window.setTimeout(() => { keys.down = false; }, 180);
    } else if (Math.abs(dx) < 24 && Math.abs(dy) < 24) {
      jump();                 // tap = jump
    }
    touchStart = null;
  });
  canvas.addEventListener('pointercancel', () => { touchStart = null; });

  const jumpButton = document.getElementById('touch-jump');
  const duckButton = document.getElementById('touch-duck');

  jumpButton.addEventListener('pointerdown', event => {
    event.preventDefault();
    if (state !== 'running') startGame();
    else jump();
  });
  duckButton.addEventListener('pointerdown', event => {
    event.preventDefault();
    keys.down = true;
    fastFall();
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(type => {
    duckButton.addEventListener(type, () => { keys.down = false; });
  });
  startButton.addEventListener('click', startGame);
  restartButton.addEventListener('click', startGame);

  gameoverPanel.addEventListener('submit', async event => {
    event.preventDefault();

    if (scoreSubmitting || scoreSubmitted) return;

    const nickname = nicknameInput.value.trim().replace(/\s+/g, ' ');
    if (!nickname) {
      submitStatus.textContent = 'PLEASE ENTER A NICKNAME FIRST.';
      nicknameInput.focus();
      return;
    }

    if (nickname.length > 16 || !/^[\p{L}\p{N} _.-]+$/u.test(nickname)) {
      submitStatus.textContent = 'USE 1–16 LETTERS, NUMBERS, SPACES, _ . OR -.';
      nicknameInput.focus();
      return;
    }

    scoreSubmitting = true;
    submitButton.disabled = true;
    submitButton.textContent = 'SUBMITTING...';
    submitStatus.textContent = 'SENDING YOUR SCORE...';

    try {
      const response = await fetch(SUBMIT_SCORE_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': SUPABASE_PUBLISHABLE_KEY
        },
        body: JSON.stringify({
          nickname,
          score: Math.floor(score)
        })
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.success) {
        throw new Error(result.error || `Request failed (${response.status})`);
      }

      scoreSubmitted = true;
      submitButton.textContent = 'SCORE SUBMITTED';
      submitStatus.textContent = `THANKS, ${nickname.toUpperCase()}! SCORE SUBMITTED FOR REVIEW.`;
    } catch (error) {
      console.error('Score submission failed:', error);
      submitButton.disabled = false;
      submitButton.textContent = 'TRY AGAIN';
      submitStatus.textContent = 'SUBMISSION FAILED. CHECK YOUR CONNECTION AND TRY AGAIN.';
    } finally {
      scoreSubmitting = false;
    }
  });

  function initialDrawWhenReady() {
    if (loaded === allPaths.length) draw();
    else requestAnimationFrame(initialDrawWhenReady);
  }
  initialDrawWhenReady();
})();
