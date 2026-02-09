(() => {
  const canvas = document.getElementById("c");
  const ctx = canvas.getContext("2d");
  const scoreEl = document.getElementById("score");
  const bestEl = document.getElementById("best");
  const restartBtn = document.getElementById("restart");

  const W = canvas.width, H = canvas.height;

  const bestKey = "mini_game_best";
  let best = Number(localStorage.getItem(bestKey) || 0);
  bestEl.textContent = best;

  const player = { x: W/2, y: H-42, w: 90, h: 16, vx: 0, speed: 520 };
  let balls = [];
  let lastSpawn = 0;
  let spawnEvery = 700; // ms
  let tPrev = performance.now();
  let score = 0;
  let alive = true;

  const keys = new Set();
  addEventListener("keydown", e => {
    if (["ArrowLeft","ArrowRight","a","d","A","D"].includes(e.key)) e.preventDefault();
    keys.add(e.key);
    if (!alive && e.key === "Enter") reset();
  }, { passive:false });
  addEventListener("keyup", e => keys.delete(e.key));

  restartBtn.onclick = () => reset();

  function reset(){
    balls = [];
    lastSpawn = 0;
    score = 0;
    alive = true;
    player.x = W/2;
    spawnEvery = 700;
    tPrev = performance.now();
    scoreEl.textContent = "0";
  }

  function spawnBall(){
    const r = 10 + Math.random()*10;
    const x = r + Math.random()*(W - r*2);
    const vy = 160 + Math.random()*220 + Math.min(score, 200)*1.4;
    balls.push({ x, y: -r, r, vy });
  }

  function rectCircleCollide(rx, ry, rw, rh, cx, cy, cr){
    const nx = Math.max(rx, Math.min(cx, rx + rw));
    const ny = Math.max(ry, Math.min(cy, ry + rh));
    const dx = cx - nx, dy = cy - ny;
    return (dx*dx + dy*dy) <= cr*cr;
  }

  function update(dtMs){
    const dt = dtMs / 1000;

    // input
    let dir = 0;
    if (keys.has("ArrowLeft") || keys.has("a") || keys.has("A")) dir -= 1;
    if (keys.has("ArrowRight") || keys.has("d") || keys.has("D")) dir += 1;
    player.vx = dir * player.speed;

    player.x += player.vx * dt;
    player.x = Math.max(player.w/2, Math.min(W - player.w/2, player.x));

    // spawn
    lastSpawn += dtMs;
    while (lastSpawn >= spawnEvery){
      lastSpawn -= spawnEvery;
      spawnBall();
    }
    // difficulty
    spawnEvery = Math.max(260, 700 - score*2.2);

    // balls
    for (const b of balls) b.y += b.vy * dt;

    // collisions
    const rx = player.x - player.w/2, ry = player.y - player.h/2;
    for (const b of balls){
      if (rectCircleCollide(rx, ry, player.w, player.h, b.x, b.y, b.r)){
        alive = false;
        if (score > best){
          best = score;
          localStorage.setItem(bestKey, String(best));
          bestEl.textContent = best;
        }
        break;
      }
    }

    // cleanup + score
    const before = balls.length;
    balls = balls.filter(b => b.y < H + b.r + 5);
    const passed = before - balls.length;
    if (alive){
      score += passed;
      scoreEl.textContent = String(score);
    }
  }

  function draw(){
    ctx.clearRect(0,0,W,H);

    // bg grid
    ctx.globalAlpha = 0.14;
    ctx.strokeStyle = "#7aa2ff";
    ctx.lineWidth = 1;
    for (let x=0; x<=W; x+=60){ ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,H); ctx.stroke(); }
    for (let y=0; y<=H; y+=60){ ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(W,y); ctx.stroke(); }
    ctx.globalAlpha = 1;

    // player
    ctx.fillStyle = alive ? "#7aa2ff" : "#ff6b6b";
    ctx.fillRect(player.x - player.w/2, player.y - player.h/2, player.w, player.h);

    // balls
    ctx.fillStyle = "#e6e6e6";
    for (const b of balls){
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI*2);
      ctx.fill();
    }

    if (!alive){
      ctx.fillStyle = "rgba(0,0,0,0.55)";
      ctx.fillRect(0,0,W,H);
      ctx.fillStyle = "#ffffff";
      ctx.font = "700 28px system-ui";
      ctx.fillText("GAME OVER", W/2 - 95, H/2 - 10);
      ctx.font = "500 14px system-ui";
      ctx.fillText("Enter 또는 Restart로 재시작", W/2 - 95, H/2 + 18);
    }
  }

  function loop(now){
    const dt = now - tPrev;
    tPrev = now;
    if (alive) update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  reset();
  requestAnimationFrame(loop);
})();
