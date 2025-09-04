const screens = {
  menu: document.getElementById('menu'),
  character: document.getElementById('character'),
  game: document.getElementById('gameWrap'),
  over: document.getElementById('gameover'),
};
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const hudHp = document.getElementById('hudHp');
const hudRound = document.getElementById('hudRound');
const hudLeft = document.getElementById('hudLeft');

let currentChar = 'guerrero';
const characters = {
  guerrero: { hp: 140, speed: 2.3, fireDelay: 420, bulletSpeed: 6, color: '#5cff7a' },
  arquero:  { hp: 100, speed: 2.6, fireDelay: 250, bulletSpeed: 7.5, color: '#66a3ff' },
  mago:     { hp: 90,  speed: 3.0, fireDelay: 360, bulletSpeed: 8.2, color: '#d677ff' },
};
let player, enemies, bullets, round, lastFire, keys = {};
let running = false;
let shootPressed = false;

function show(id) {
  for (const key in screens) screens[key].classList.remove('visible');
  screens[id].classList.add('visible');
}

function pickCharacter(id) {
  currentChar = id;
  document.querySelectorAll('.char').forEach(btn => {
    btn.style.borderColor = (btn.dataset.id === id) ? '#3a7afe' : '#272737';
  });
}

function initPlayer() {
  const c = characters[currentChar];
  player = {
    x: canvas.width/2, y: canvas.height/2,
    r: 14, hp: c.hp, maxHp: c.hp,
    speed: c.speed, color: c.color,
  };
}

function startGame() {
  round = 1;
  initPlayer();
  enemies = [];
  bullets = [];
  lastFire = 0;
  running = true;
  spawnRound();
  show('game');
  loop();
}

function spawnRound() {
  enemies.length = 0;
  const count = 4 + Math.min(12, Math.floor(round * 1.5));
  for (let i=0;i<count;i++) {
    let ex = Math.random() < .5 ? -40 : canvas.width + 40;
    let ey = Math.random() * canvas.height;
    enemies.push({ x: ex, y: ey, r: 12, hp: 20 + round*5, speed: 1.2 + Math.min(1.5, round*0.08), color:'#ff5c5c' });
  }
  updateHUD();
}

function updateHUD() {
  hudHp.textContent = `❤ ${Math.max(0, Math.ceil(player.hp))}`;
  hudRound.textContent = `Ronda ${round}`;
  hudLeft.textContent  = `Enemigos: ${enemies.length}`;
}

function endGame(victory=false) {
  running = false;
  show('over');
  const overTitle = document.getElementById('overTitle');
  const overDesc = document.getElementById('overDesc');
  overTitle.textContent = victory ? '¡Ronda superada!' : 'Fin de la partida';
  overDesc.textContent = victory
    ? `Sobreviviste la ronda ${round}. ¿Listo para la siguiente?`
    : `Llegaste a la ronda ${round}. ¡Intenta superar tu marca!`;
}

function nextRound() {
  round++;
  initPlayer();
  bullets = [];
  spawnRound();
  running = true;
  show('game');
  lastTime = performance.now();
  requestAnimationFrame(loop);
}

window.addEventListener('keydown', e => { keys[e.key] = true; });
window.addEventListener('keyup',   e => { keys[e.key] = false; });

document.querySelectorAll('.mv').forEach(btn=>{
  const dx = parseFloat(btn.dataset.dx), dy = parseFloat(btn.dataset.dy);
  const start = () => { btn.classList.add('pressed'); btn._dx=dx; btn._dy=dy; };
  const end = () => { btn.classList.remove('pressed'); btn._dx=0; btn._dy=0; };
  btn.addEventListener('touchstart', (e)=>{ e.preventDefault(); start(); }, {passive:false});
  btn.addEventListener('touchend',   (e)=>{ e.preventDefault(); end(); },   {passive:false});
  btn.addEventListener('mousedown', start);
  btn.addEventListener('mouseup', end);
});
document.getElementById('shootBtn').addEventListener('touchstart', e=>{ e.preventDefault(); shootPressed = true; }, {passive:false});
document.getElementById('shootBtn').addEventListener('touchend',   e=>{ e.preventDefault(); shootPressed = false; }, {passive:false});
document.getElementById('shootBtn').addEventListener('mousedown', ()=> shootPressed = true);
document.getElementById('shootBtn').addEventListener('mouseup',   ()=> shootPressed = false);

document.getElementById('btnPlay').onclick = ()=> { show('game'); startGame(); };
document.getElementById('btnCharacters').onclick = ()=> show('character');
document.getElementById('btnBackMenu').onclick = ()=> show('menu');
document.getElementById('btnStartFromChars').onclick = ()=> { show('game'); startGame(); };
document.getElementById('btnRetry').onclick = ()=> { const t=document.getElementById('overTitle').textContent.toLowerCase(); if(t.includes('ronda superada')) nextRound(); else startGame(); };
document.getElementById('btnMenu').onclick = ()=> show('menu');

document.querySelectorAll('.char').forEach(btn=>{
  btn.addEventListener('click', ()=> pickCharacter(btn.dataset.id));
});
pickCharacter('guerrero');

let lastTime = performance.now();
let enemies, bullets, player, round, lastFire, running;
let keys = {}; // ensure keys exists in this scope too
function loop(ts) {
  if (!running) return;
  const dt = (ts - lastTime) / 16.666;
  lastTime = ts;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

function update(dt) {
  let mx = 0, my = 0;
  if (keys['ArrowLeft'] || keys['a'] || keys['A']) mx -= 1;
  if (keys['ArrowRight']|| keys['d'] || keys['D']) mx += 1;
  if (keys['ArrowUp']   || keys['w'] || keys['W']) my -= 1;
  if (keys['ArrowDown'] || keys['s'] || keys['S']) my += 1;

  document.querySelectorAll('.mv').forEach(b=>{ mx += b._dx||0; my += b._dy||0; });

  const len = Math.hypot(mx,my);
  if (len>0) { mx/=len; my/=len; }

  player.x += mx * player.speed * dt * 2.4;
  player.y += my * player.speed * dt * 2.4;
  player.x = Math.max(player.r, Math.min(canvas.width - player.r, player.x));
  player.y = Math.max(player.r, Math.min(canvas.height - player.r, player.y));

  const target = nearestEnemy();
  const canFire = (performance.now() - lastFire) > characters[currentChar].fireDelay;
  if ((shootPressed || target) && canFire && target) {
    const ang = Math.atan2(target.y - player.y, target.x - player.x);
    bullets.push({ x: player.x, y: player.y, vx: Math.cos(ang) * characters[currentChar].bulletSpeed, vy: Math.sin(ang) * characters[currentChar].bulletSpeed, r: 4, color:'#ffd84d' });
    lastFire = performance.now();
  }

  bullets.forEach(b=>{ b.x += b.vx; b.y += b.vy; });
  bullets = bullets.filter(b => b.x>-20 && b.x<canvas.width+20 && b.y>-20 && b.y<canvas.height+20);

  enemies.forEach(en=>{
    const ang = Math.atan2(player.y - en.y, player.x - en.x);
    en.x += Math.cos(ang) * en.speed * dt * 1.6;
    en.y += Math.sin(ang) * en.speed * dt * 1.6;
  });

  for (let i=enemies.length-1;i>=0;i--) {
    const en = enemies[i];
    for (let j=bullets.length-1;j>=0;j--) {
      const b = bullets[j];
      if (circleHit(en.x,en.y,en.r, b.x,b.y,b.r)) {
        en.hp -= 20;
        bullets.splice(j,1);
        if (en.hp<=0) { enemies.splice(i,1); break; }
      }
    }
  }

  enemies.forEach(en=>{
    if (circleHit(en.x,en.y,en.r, player.x,player.y,player.r)) player.hp -= 0.35 * dt;
  });

  hudHp.textContent = `❤ ${Math.max(0, Math.ceil(player.hp))}`;
  hudRound.textContent = `Ronda ${round}`;
  hudLeft.textContent  = `Enemigos: ${enemies.length}`;

  if (player.hp<=0) endGame(false);
  else if (enemies.length===0) endGame(true);
}

function draw() {
  ctx.fillStyle = '#0c0f18';
  ctx.fillRect(0,0,canvas.width, canvas.height);

  for (let i=0;i<50;i++){
    const x = (i*97 % canvas.width);
    const y = (i*53 % canvas.height);
    ctx.fillStyle = i%7? '#1a2240':'#233055';
    ctx.fillRect((x + performance.now()/50) % canvas.width, y, 2, 2);
  }

  ctx.beginPath();
  ctx.fillStyle = characters[currentChar].color;
  ctx.arc(player.x, player.y, player.r, 0, Math.PI*2);
  ctx.fill();

  enemies.forEach(en=>{
    ctx.beginPath();
    ctx.fillStyle = en.color;
    ctx.arc(en.x, en.y, en.r, 0, Math.PI*2);
    ctx.fill();
  });

  bullets.forEach(b=>{
    ctx.beginPath();
    ctx.fillStyle = b.color;
    ctx.arc(b.x, b.y, b.r, 0, Math.PI*2);
    ctx.fill();
  });

  const w = 120, h = 10;
  const hpPct = Math.max(0, player.hp / player.maxHp);
  ctx.fillStyle = '#222b3f';
  ctx.fillRect(player.x - w/2, player.y - player.r - 18, w, h);
  ctx.fillStyle = '#4cff77';
  ctx.fillRect(player.x - w/2, player.y - player.r - 18, w*hpPct, h);
  ctx.strokeStyle = '#101622';
  ctx.strokeRect(player.x - w/2, player.y - player.r - 18, w, h);
}

function circleHit(x1,y1,r1, x2,y2,r2){
  const dx=x1-x2, dy=y1-y2;
  return (dx*dx + dy*dy) <= (r1+r2)*(r1+r2);
}
function nearestEnemy() {
  if (!enemies.length) return null;
  let minD=1e9, sel=null;
  enemies.forEach(e=>{
    const d = (e.x-player.x)**2 + (e.y-player.y)**2;
    if (d<minD){minD=d; sel=e;}
  });
  return sel;
}
