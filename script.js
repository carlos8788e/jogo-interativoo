const body = document.body;
const toggleBtn = document.getElementById('toggleTheme');
const themeSelect = document.getElementById('themeSelect');

const startScreen = document.getElementById('startScreen');
const gameScreen = document.getElementById('gameScreen');
const endScreen = document.getElementById('endScreen');

const timerDisplay = document.getElementById('timer');
const scoreDisplay = document.getElementById('score');
const finalTimeDisplay = document.getElementById('finalTime');
const mazeContainer = document.getElementById('mazeContainer');
const phaseDisplay = document.getElementById('phaseDisplay'); // Adicione <div id="phaseDisplay"></div> no HTML

const moveSound = document.getElementById('moveSound');
const winSound = document.getElementById('winSound');
const failSound = document.getElementById('failSound');
const bgMusic = document.getElementById('bgMusic');

const canvas = document.getElementById('particleCanvas');
const ctx = canvas.getContext('2d');

const ROWS = 15;
const COLS = 15;
const CELL_SIZE = 40;

let maze = [];
let playerPos = { row: 1, col: 1 };
const goalPos = { row: ROWS - 2, col: COLS - 2 };

let timer = null;
let timeLeft = 60;
let score = 0;
let currentPhase = 0;
let particles = [];

let ranking = JSON.parse(localStorage.getItem('ranking')) || [];

toggleBtn.addEventListener('click', () => {
  body.classList.toggle('light');
});

themeSelect.addEventListener('change', () => {
  body.classList.remove('futurista', 'retro', 'cyberpunk');
  if (themeSelect.value !== 'light') {
    body.classList.add(themeSelect.value);
  }
});

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// === Todas as fases ===
const mazeTemplates = [
  [ // Fase 1
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    [1,0,0,0,1,0,0,0,0,0,1,0,0,0,1],
    [1,0,1,0,1,0,1,1,1,0,1,0,1,0,1],
    [1,0,1,0,0,0,0,0,1,0,1,0,1,0,1],
    [1,0,1,1,1,1,1,0,1,0,1,0,1,0,1],
    [1,0,0,0,0,0,1,0,0,0,1,0,1,0,1],
    [1,1,1,1,1,0,1,1,1,1,1,0,1,0,1],
    [1,0,0,0,1,0,0,0,0,0,0,0,1,0,1],
    [1,0,1,0,1,1,1,1,1,1,1,1,1,0,1],
    [1,0,1,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,1,1,1,1,1,1,1,1,1,1,1,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,1,0,1],
    [1,1,1,1,1,1,1,1,1,1,1,0,1,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
  ],
  [ // Fase 2 (exemplo - crie mais variações!)
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    [1,0,0,0,0,1,0,0,0,1,0,0,0,0,1],
    [1,0,1,1,0,1,0,1,0,1,0,1,1,0,1],
    [1,0,0,1,0,0,0,1,0,0,0,1,0,0,1],
    [1,1,0,1,1,1,0,1,1,1,0,1,0,1,1],
    [1,0,0,0,0,1,0,0,0,1,0,0,0,0,1],
    [1,0,1,1,0,1,1,1,0,1,1,1,1,0,1],
    [1,0,0,1,0,0,0,1,0,0,0,0,1,0,1],
    [1,1,0,1,1,1,0,1,1,1,1,0,1,1,1],
    [1,0,0,0,0,0,0,0,0,0,1,0,0,0,1],
    [1,0,1,1,1,1,1,1,1,0,1,1,1,0,1],
    [1,0,0,0,0,0,0,0,1,0,0,0,1,0,1],
    [1,1,1,1,1,1,1,0,1,1,1,0,1,1,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
  ]
];

// === Inicializar e desenhar labirinto ===
function initMaze() {
  maze = JSON.parse(JSON.stringify(mazeTemplates[currentPhase]));
  playerPos = { row: 1, col: 1 };
  timeLeft = 60;
  score = 0;
  timerDisplay.textContent = timeLeft;
  scoreDisplay.textContent = score;
  mazeContainer.innerHTML = '';
  if (phaseDisplay) phaseDisplay.textContent = `Fase ${currentPhase + 1}`;

  for(let r = 0; r < ROWS; r++) {
    for(let c = 0; c < COLS; c++) {
      const cell = document.createElement('div');
      cell.classList.add('cell');
      if(maze[r][c] === 1) cell.classList.add('wall');
      if(r === playerPos.row && c === playerPos.col) cell.classList.add('player');
      if(r === goalPos.row && c === goalPos.col) cell.classList.add('goal');
      cell.dataset.row = r;
      cell.dataset.col = c;
      cell.addEventListener('click', () => movePlayerTo(r, c));
      mazeContainer.appendChild(cell);
    }
  }
}

function updateMazeDisplay() {
  const cells = mazeContainer.querySelectorAll('.cell');
  cells.forEach(cell => {
    const r = +cell.dataset.row;
    const c = +cell.dataset.col;
    cell.classList.remove('player');
    if(r === playerPos.row && c === playerPos.col) {
      cell.classList.add('player');
    }
  });
}

function movePlayerTo(r, c) {
  const dr = Math.abs(r - playerPos.row);
  const dc = Math.abs(c - playerPos.col);
  if((dr === 1 && dc === 0) || (dc === 1 && dr === 0)) {
    if(maze[r][c] === 0) {
      playerPos = { row: r, col: c };
      moveSound.currentTime = 0;
      moveSound.play();
      score++;
      scoreDisplay.textContent = score;
      updateMazeDisplay();
      checkGoal();
      createStepParticles();
    } else {
      failSound.currentTime = 0;
      failSound.play();
       }
  }
}

function checkGoal() {
  if(playerPos.row === goalPos.row && playerPos.col === goalPos.col) {
    if (currentPhase < mazeTemplates.length - 1) {
      currentPhase++;
      initMaze();
    } else {
      endGame(true);
    }
  }
}

function startTimer() {
  clearInterval(timer);
  timer = setInterval(() => {
    timeLeft--;
    timerDisplay.textContent = timeLeft;
    if (timeLeft <= 0) endGame(false);
  }, 1000);
}

function endGame(won) {
  clearInterval(timer);
  bgMusic.pause();
  if (won) {
    winSound.currentTime = 0;
    winSound.play();
    confettiParticles();
    finalTimeDisplay.textContent = 60 - timeLeft;
    ranking.push({ score, time: 60 - timeLeft });
    localStorage.setItem('ranking', JSON.stringify(ranking));
    updateRanking();
    gameScreen.classList.remove('active');
    endScreen.querySelector('h2').textContent = '🏁 Parabéns, você venceu todas as fases!';
    endScreen.classList.add('active');
  } else {
    failSound.currentTime = 0;
    failSound.play();
    endScreen.querySelector('h2').textContent = '💥 Tempo esgotado! Você perdeu!';
    finalTimeDisplay.textContent = '—';
    gameScreen.classList.remove('active');
    endScreen.classList.add('active');
  }
}

function updateRanking() {
  const list = document.getElementById('rankingList');
  list.innerHTML = '';
  ranking.slice(-10).reverse().forEach(entry => {
    const li = document.createElement('li');
    li.textContent = `Pontos: ${entry.score}, Tempo: ${entry.time}s`;
    list.appendChild(li);
  });
}

function startGame() {
  currentPhase = 0;
  startScreen.classList.remove('active');
  gameScreen.classList.add('active');
  endScreen.classList.remove('active');
  initMaze();
  startTimer();
  bgMusic.currentTime = 0;
  bgMusic.play();
}

document.getElementById('startBtn').addEventListener('click', startGame);

document.getElementById('restartBtn').addEventListener('click', () => {
  startScreen.classList.add('active');
  gameScreen.classList.remove('active');
  endScreen.classList.remove('active');
});

startScreen.addEventListener('click', (e) => {
  if (e.target === startScreen) startGame();
});

window.addEventListener('keydown', (e) => {
  const key = e.key;
  let newRow = playerPos.row;
  let newCol = playerPos.col;

  if(key === 'ArrowUp') newRow--;
  else if(key === 'ArrowDown') newRow++;
  else if(key === 'ArrowLeft') newCol--;
  else if(key === 'ArrowRight') newCol++;

  if(newRow !== playerPos.row || newCol !== playerPos.col) {
    movePlayerTo(newRow, newCol);
  }
});

let touchStartX = 0;
let touchStartY = 0;

mazeContainer.addEventListener('touchstart', e => {
  const touch = e.touches[0];
  touchStartX = touch.clientX;
  touchStartY = touch.clientY;
});

mazeContainer.addEventListener('touchend', e => {
  const touch = e.changedTouches[0];
  const dx = touch.clientX - touchStartX;
  const dy = touch.clientY - touchStartY;
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);

  if(Math.max(absX, absY) > 30) {
    let newRow = playerPos.row;
    let newCol = playerPos.col;
    if(absX > absY) {
      if(dx > 0) newCol++;
      else newCol--;
    } else {
      if(dy > 0) newRow++;
      else newRow--;
    }
    movePlayerTo(newRow, newCol);
  }
});

function createStepParticles() {
  const mazeRect = mazeContainer.getBoundingClientRect();
  const cx = mazeRect.left + playerPos.col * (CELL_SIZE + 2) + CELL_SIZE / 2;
  const cy = mazeRect.top + playerPos.row * (CELL_SIZE + 2) + CELL_SIZE / 2;
  for(let i = 0; i < 10; i++) {
    particles.push({
      x: cx,
      y: cy,
      vx: (Math.random() - 0.5) * 2,
      vy: (Math.random() - 0.5) * 2,
      alpha: 1,
      size: Math.random() * 3 + 2,
      color: getComputedStyle(body).getPropertyValue('--player-color').trim()
    });
  }
}

function confettiParticles() {
  for(let i = 0; i < 100; i++) {
    particles.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 4,
      vy: (Math.random() - 0.5) * 4,
      alpha: 1,
      size: Math.random() * 6 + 4,
      color: `hsl(${Math.random() * 360}, 100%, 60%)`
    });
  }
}

function animate() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for(let i = particles.length - 1; i >= 0; i--) {
    let p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.alpha -= 0.02;
    if(p.alpha <= 0) {
      particles.splice(i, 1);
      continue;
    }
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  requestAnimationFrame(animate);
}
animate();

