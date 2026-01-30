// Simple Pong game
// Left paddle: player (mouse + arrow keys)
// Right paddle: simple AI
// Canvas rendering, collision detection, scoreboard

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const leftScoreEl = document.getElementById('left-score');
const rightScoreEl = document.getElementById('right-score');
const restartBtn = document.getElementById('restartBtn');

const W = canvas.width;
const H = canvas.height;

// Game objects
const paddle = {
  width: 12,
  height: 100,
  left: 20,
  right: W - 20 - 12,
  speed: 6,
};

const leftPaddle = {
  x: paddle.left,
  y: (H - paddle.height) / 2,
  vy: 0
};

const rightPaddle = {
  x: paddle.right,
  y: (H - paddle.height) / 2,
  vy: 0
};

const ball = {
  x: W / 2,
  y: H / 2,
  r: 8,
  speed: 5,
  vx: 5,
  vy: 2
};

let scores = { left: 0, right: 0 };
let running = true;

// Keyboard state
const keys = { ArrowUp: false, ArrowDown: false };

// Mouse control
let mouseY = null;
canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  mouseY = e.clientY - rect.top;
  // center paddle on mouse
  leftPaddle.y = clamp(mouseY - paddle.height / 2, 0, H - paddle.height);
});

// Keyboard events
window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    keys[e.key] = true;
    e.preventDefault();
  }
});
window.addEventListener('keyup', (e) => {
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    keys[e.key] = false;
    e.preventDefault();
  }
});

restartBtn.addEventListener('click', resetGame);

// Utilities
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function randSign(){ return Math.random() < 0.5 ? -1 : 1; }

// Initialize ball with random direction toward a player
function resetBall(towardLeft = null) {
  ball.x = W / 2;
  ball.y = H / 2;
  ball.speed = 5;
  const angle = (Math.random() * Math.PI / 4) - (Math.PI / 8); // small angle
  let signX;
  if (towardLeft === null) signX = randSign();
  else signX = towardLeft ? -1 : 1;
  ball.vx = signX * ball.speed * Math.cos(angle);
  ball.vy = ball.speed * Math.sin(angle);
}

// Reset full game
function resetGame() {
  scores.left = 0;
  scores.right = 0;
  leftScoreEl.textContent = scores.left;
  rightScoreEl.textContent = scores.right;
  leftPaddle.y = rightPaddle.y = (H - paddle.height) / 2;
  resetBall();
  running = true;
}

// Collision detection: ball against paddle
function ballHitsPaddle(ball, p) {
  // p: paddle object with x,y,width,height
  return (
    ball.x - ball.r < p.x + paddle.width &&
    ball.x + ball.r > p.x &&
    ball.y - ball.r < p.y + paddle.height &&
    ball.y + ball.r > p.y
  );
}

// Main update loop
function update() {
  if (!running) return;
  // Player paddle by keys if mouse not moved recently
  if (mouseY === null) {
    if (keys.ArrowUp) leftPaddle.y -= paddle.speed;
    if (keys.ArrowDown) leftPaddle.y += paddle.speed;
  } else {
    // mouse has priority but allow subtle keyboard nudges when mouse is present:
    if (keys.ArrowUp) leftPaddle.y -= 1.5;
    if (keys.ArrowDown) leftPaddle.y += 1.5;
  }

  // clamp paddles
  leftPaddle.y = clamp(leftPaddle.y, 0, H - paddle.height);

  // Simple AI for right paddle: follow ball with max speed and a little reaction lag
  const aiSpeed = 4.0;
  // Predictive factor: if ball moving toward right paddle, follow faster
  const predictFactor = ball.vx > 0 ? 1.1 : 0.6;
  const targetY = ball.y - paddle.height / 2;
  if (rightPaddle.y + paddle.height / 2 < targetY - 6) {
    rightPaddle.y += aiSpeed * predictFactor;
  } else if (rightPaddle.y + paddle.height / 2 > targetY + 6) {
    rightPaddle.y -= aiSpeed * predictFactor;
  }
  rightPaddle.y = clamp(rightPaddle.y, 0, H - paddle.height);

  // Move ball
  ball.x += ball.vx;
  ball.y += ball.vy;

  // Top/bottom wall collision
  if (ball.y - ball.r <= 0) {
    ball.y = ball.r;
    ball.vy *= -1;
  } else if (ball.y + ball.r >= H) {
    ball.y = H - ball.r;
    ball.vy *= -1;
  }

  // Left/right paddle collision check
  const leftPRect = { x: leftPaddle.x, y: leftPaddle.y, width: paddle.width, height: paddle.height };
  const rightPRect = { x: rightPaddle.x, y: rightPaddle.y, width: paddle.width, height: paddle.height };

  // Left paddle collision
  if (ballHitsPaddle(ball, leftPRect) && ball.vx < 0) {
    // place ball outside paddle to avoid sticking
    ball.x = leftPaddle.x + paddle.width + ball.r;
    // reflect vx and slightly increase speed
    const relativeIntersectY = (leftPaddle.y + paddle.height / 2) - ball.y;
    const normalizedRelativeIntersectionY = relativeIntersectY / (paddle.height / 2);
    const bounceAngle = normalizedRelativeIntersectionY * (Math.PI / 4); // max 45 degrees
    ball.speed *= 1.05;
    const direction = 1; // to the right
    ball.vx = direction * ball.speed * Math.cos(bounceAngle);
    ball.vy = -ball.speed * Math.sin(bounceAngle);
  }

  // Right paddle collision
  if (ballHitsPaddle(ball, rightPRect) && ball.vx > 0) {
    ball.x = rightPaddle.x - ball.r;
    const relativeIntersectY = (rightPaddle.y + paddle.height / 2) - ball.y;
    const normalizedRelativeIntersectionY = relativeIntersectY / (paddle.height / 2);
    const bounceAngle = normalizedRelativeIntersectionY * (Math.PI / 4);
    ball.speed *= 1.05;
    const direction = -1; // to the left
    ball.vx = direction * ball.speed * Math.cos(bounceAngle);
    ball.vy = -ball.speed * Math.sin(bounceAngle);
  }

  // Score when ball exits left or right
  if (ball.x - ball.r <= 0) {
    // Right player scores
    scores.right += 1;
    rightScoreEl.textContent = scores.right;
    resetBall(false); // send ball toward right scorer? keep it simple: send to scorer's side opposite
  } else if (ball.x + ball.r >= W) {
    // Left player scores
    scores.left += 1;
    leftScoreEl.textContent = scores.left;
    resetBall(true);
  }
}

// Render scene
function drawNet() {
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  const dashH = 12;
  const gap = 8;
  let y = 10;
  const cx = W / 2 - 0.5;
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  while (y < H) {
    ctx.fillRect(cx, y, 2, dashH);
    y += dashH + gap;
  }
  ctx.restore();
}

function render() {
  // clear
  ctx.clearRect(0, 0, W, H);

  // background gradient (subtle)
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#05232d");
  g.addColorStop(1, "#02131a");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // net
  drawNet();

  // paddles
  ctx.fillStyle = '#00d1ff';
  // left
  roundRect(ctx, leftPaddle.x, leftPaddle.y, paddle.width, paddle.height, 4);
  // right
  roundRect(ctx, rightPaddle.x, rightPaddle.y, paddle.width, paddle.height, 4);

  // ball
  ctx.beginPath();
  ctx.fillStyle = '#ffd166';
  ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
  ctx.fill();

  // nice glow around ball
  ctx.beginPath();
  ctx.fillStyle = 'rgba(255,209,102,0.08)';
  ctx.arc(ball.x, ball.y, ball.r * 4, 0, Math.PI * 2);
  ctx.fill();

  // HUD: scores are shown in HTML, but show small center text
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.font = '12px Inter, Arial';
  ctx.textAlign = 'center';
  ctx.fillText('First to 10 wins (edit code to change)', W / 2, 18);
}

// helper to draw rounded rectangle quickly
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fill();
}

// main loop
function loop() {
  update();
  render();
  requestAnimationFrame(loop);
}

// Start
resetBall();
loop();