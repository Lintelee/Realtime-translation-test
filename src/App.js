import React, { useEffect, useRef, useState } from 'react';
import './App.css';

const ARENA_WIDTH = 960;
const ARENA_HEIGHT = 540;
const PLAYER_RADIUS = 18;
const BOSS_RADIUS = 54;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

const makeImage = (src) => {
  const image = new Image();
  image.src = src;
  return image;
};

function App() {
  const canvasRef = useRef(null);
  const animationFrameRef = useRef(null);
  const keysRef = useRef(new Set());
  const mouseRef = useRef({ x: ARENA_WIDTH / 2, y: ARENA_HEIGHT / 2, down: false });

  const [status, setStatus] = useState('Fight!');
  const [hud, setHud] = useState({ playerHp: 8, bossHp: 220, rollReady: true, score: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    const assets = {
      player: makeImage('/assets/player-gunslinger.svg'),
      boss: makeImage('/assets/iron-overseer-boss.svg'),
      playerBullet: makeImage('/assets/player-bullet.svg'),
      enemyBullet: makeImage('/assets/enemy-bullet.svg'),
      floor: makeImage('/assets/arena-floor.svg'),
      rollFx: makeImage('/assets/roll-effect.svg')
    };

    const game = {
      running: true,
      player: {
        x: ARENA_WIDTH / 2,
        y: ARENA_HEIGHT - 110,
        vx: 0,
        vy: 0,
        speed: 245,
        hp: 8,
        shootCooldown: 0,
        rollCooldown: 0,
        rollTimer: 0,
        invincible: false,
        heading: 0
      },
      boss: {
        x: ARENA_WIDTH / 2,
        y: 105,
        hp: 220,
        moveDir: 1,
        moveSpeed: 95,
        fireTimer: 1.1,
        spiralTimer: 2.4,
        spiralAngle: 0
      },
      playerBullets: [],
      enemyBullets: [],
      score: 0,
      lastTs: performance.now(),
      hudTicker: 0,
      state: 'running'
    };

    const spawnEnemyBullet = (x, y, dx, dy, speed = 170, radius = 10) => {
      game.enemyBullets.push({ x, y, dx, dy, speed, radius });
    };

    const spawnPlayerBullet = () => {
      const dx = mouseRef.current.x - game.player.x;
      const dy = mouseRef.current.y - game.player.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = dx / len;
      const ny = dy / len;
      game.player.heading = Math.atan2(ny, nx);
      game.playerBullets.push({
        x: game.player.x + nx * 22,
        y: game.player.y + ny * 22,
        dx: nx,
        dy: ny,
        speed: 550,
        radius: 8,
        damage: 2
      });
    };

    const onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
        e.preventDefault();
      }
      keysRef.current.add(e.code);
      if (e.code === 'Space' && game.player.rollCooldown <= 0 && game.player.rollTimer <= 0 && game.state === 'running') {
        const up = keysRef.current.has('KeyW') || keysRef.current.has('ArrowUp');
        const down = keysRef.current.has('KeyS') || keysRef.current.has('ArrowDown');
        const left = keysRef.current.has('KeyA') || keysRef.current.has('ArrowLeft');
        const right = keysRef.current.has('KeyD') || keysRef.current.has('ArrowRight');
        const dirX = (right ? 1 : 0) - (left ? 1 : 0);
        const dirY = (down ? 1 : 0) - (up ? 1 : 0);
        const len = Math.hypot(dirX, dirY) || 1;

        game.player.vx = (dirX / len) * 560;
        game.player.vy = (dirY / len) * 560;
        game.player.rollTimer = 0.34;
        game.player.rollCooldown = 0.95;
        game.player.invincible = true;
      }
    };

    const onKeyUp = (e) => keysRef.current.delete(e.code);

    const onMouseMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      const sx = ARENA_WIDTH / rect.width;
      const sy = ARENA_HEIGHT / rect.height;
      mouseRef.current.x = (e.clientX - rect.left) * sx;
      mouseRef.current.y = (e.clientY - rect.top) * sy;
    };

    const onMouseDown = () => {
      mouseRef.current.down = true;
    };

    const onMouseUp = () => {
      mouseRef.current.down = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvas.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);

    const update = (dt) => {
      if (game.state !== 'running') return;

      const player = game.player;
      const boss = game.boss;

      player.shootCooldown = Math.max(0, player.shootCooldown - dt);
      player.rollCooldown = Math.max(0, player.rollCooldown - dt);

      if (player.rollTimer > 0) {
        player.rollTimer -= dt;
        player.invincible = true;
        player.vx *= 0.95;
        player.vy *= 0.95;
      } else {
        player.invincible = false;
        const up = keysRef.current.has('KeyW') || keysRef.current.has('ArrowUp');
        const down = keysRef.current.has('KeyS') || keysRef.current.has('ArrowDown');
        const left = keysRef.current.has('KeyA') || keysRef.current.has('ArrowLeft');
        const right = keysRef.current.has('KeyD') || keysRef.current.has('ArrowRight');
        const dirX = (right ? 1 : 0) - (left ? 1 : 0);
        const dirY = (down ? 1 : 0) - (up ? 1 : 0);
        const len = Math.hypot(dirX, dirY) || 1;

        player.vx = (dirX / len) * player.speed;
        player.vy = (dirY / len) * player.speed;
      }

      player.x = clamp(player.x + player.vx * dt, PLAYER_RADIUS, ARENA_WIDTH - PLAYER_RADIUS);
      player.y = clamp(player.y + player.vy * dt, PLAYER_RADIUS, ARENA_HEIGHT - PLAYER_RADIUS);

      const aimX = mouseRef.current.x - player.x;
      const aimY = mouseRef.current.y - player.y;
      if (Math.hypot(aimX, aimY) > 0.001) {
        player.heading = Math.atan2(aimY, aimX);
      }

      if (mouseRef.current.down && player.shootCooldown <= 0) {
        spawnPlayerBullet();
        player.shootCooldown = 0.12;
      }

      boss.x += boss.moveDir * boss.moveSpeed * dt;
      if (boss.x > ARENA_WIDTH - 130) {
        boss.x = ARENA_WIDTH - 130;
        boss.moveDir = -1;
      }
      if (boss.x < 130) {
        boss.x = 130;
        boss.moveDir = 1;
      }

      boss.fireTimer -= dt;
      if (boss.fireTimer <= 0) {
        boss.fireTimer = 1.15;
        const towardX = player.x - boss.x;
        const towardY = player.y - boss.y;
        const base = Math.atan2(towardY, towardX);

        for (let i = -2; i <= 2; i += 1) {
          const angle = base + i * 0.16;
          spawnEnemyBullet(boss.x, boss.y + 20, Math.cos(angle), Math.sin(angle), 190, 10);
        }
      }

      boss.spiralTimer -= dt;
      if (boss.spiralTimer <= 0) {
        boss.spiralTimer = 2.7;
        for (let i = 0; i < 20; i += 1) {
          const angle = boss.spiralAngle + (Math.PI * 2 * i) / 20;
          spawnEnemyBullet(boss.x, boss.y, Math.cos(angle), Math.sin(angle), 145, 11);
        }
        boss.spiralAngle += 0.35;
      }

      game.playerBullets = game.playerBullets.filter((bullet) => {
        bullet.x += bullet.dx * bullet.speed * dt;
        bullet.y += bullet.dy * bullet.speed * dt;

        const hitBoss = Math.hypot(bullet.x - boss.x, bullet.y - boss.y) < BOSS_RADIUS;
        if (hitBoss) {
          boss.hp -= bullet.damage;
          game.score += 10;
          return false;
        }

        return bullet.x > -20 && bullet.x < ARENA_WIDTH + 20 && bullet.y > -20 && bullet.y < ARENA_HEIGHT + 20;
      });

      game.enemyBullets = game.enemyBullets.filter((bullet) => {
        bullet.x += bullet.dx * bullet.speed * dt;
        bullet.y += bullet.dy * bullet.speed * dt;

        const hitPlayer = Math.hypot(bullet.x - player.x, bullet.y - player.y) < PLAYER_RADIUS + bullet.radius - 4;
        if (hitPlayer && !player.invincible) {
          player.hp -= 1;
          player.invincible = true;
          player.rollTimer = Math.max(player.rollTimer, 0.4);
          if (player.hp <= 0) {
            game.state = 'lost';
            setStatus('You were defeated. Press refresh to rematch.');
          }
          return false;
        }

        return bullet.x > -20 && bullet.x < ARENA_WIDTH + 20 && bullet.y > -20 && bullet.y < ARENA_HEIGHT + 20;
      });

      if (boss.hp <= 0 && game.state === 'running') {
        game.state = 'won';
        setStatus('Boss defeated! Bullet hell cleared.');
      }

      game.hudTicker += dt;
      if (game.hudTicker > 0.05) {
        game.hudTicker = 0;
        setHud({
          playerHp: player.hp,
          bossHp: Math.max(0, Math.ceil(boss.hp)),
          rollReady: player.rollCooldown <= 0,
          score: game.score
        });
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

      if (assets.floor.complete) {
        ctx.drawImage(assets.floor, 0, 0, ARENA_WIDTH, ARENA_HEIGHT);
      } else {
        ctx.fillStyle = '#191822';
        ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
      }

      ctx.strokeStyle = '#4b4b60';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, ARENA_WIDTH - 4, ARENA_HEIGHT - 4);

      const boss = game.boss;
      if (assets.boss.complete) {
        ctx.drawImage(assets.boss, boss.x - 72, boss.y - 72, 144, 144);
      } else {
        ctx.fillStyle = '#b24343';
        ctx.beginPath();
        ctx.arc(boss.x, boss.y, BOSS_RADIUS, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const bullet of game.enemyBullets) {
        if (assets.enemyBullet.complete) {
          ctx.drawImage(assets.enemyBullet, bullet.x - 12, bullet.y - 12, 24, 24);
        } else {
          ctx.fillStyle = '#ff6d5e';
          ctx.beginPath();
          ctx.arc(bullet.x, bullet.y, bullet.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      for (const bullet of game.playerBullets) {
        if (assets.playerBullet.complete) {
          ctx.drawImage(assets.playerBullet, bullet.x - 8, bullet.y - 8, 16, 16);
        } else {
          ctx.fillStyle = '#71d3ff';
          ctx.beginPath();
          ctx.arc(bullet.x, bullet.y, bullet.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const player = game.player;
      ctx.save();
      ctx.translate(player.x, player.y);
      ctx.rotate(player.heading + Math.PI / 2);

      if (assets.player.complete) {
        const alpha = player.invincible ? 0.72 + 0.25 * Math.sin(performance.now() / 45) : 1;
        ctx.globalAlpha = alpha;
        ctx.drawImage(assets.player, -36, -36, 72, 72);
      } else {
        ctx.fillStyle = '#56c4ff';
        ctx.beginPath();
        ctx.arc(0, 0, PLAYER_RADIUS, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      if (player.rollTimer > 0 && assets.rollFx.complete) {
        ctx.globalAlpha = 0.65;
        ctx.drawImage(assets.rollFx, player.x - 40, player.y - 40, 80, 80);
        ctx.globalAlpha = 1;
      }

      ctx.strokeStyle = 'rgba(120, 222, 255, 0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(player.x, player.y);
      ctx.lineTo(mouseRef.current.x, mouseRef.current.y);
      ctx.stroke();
    };

    const loop = (now) => {
      if (!game.running) return;
      const dt = Math.min((now - game.lastTs) / 1000, 0.033);
      game.lastTs = now;

      update(dt);
      draw();

      animationFrameRef.current = requestAnimationFrame(loop);
    };

    animationFrameRef.current = requestAnimationFrame(loop);

    return () => {
      game.running = false;
      cancelAnimationFrame(animationFrameRef.current);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, []);

  return (
    <div className="app-shell">
      <div className="hud">
        <div>Player HP: {hud.playerHp}</div>
        <div>Boss HP: {hud.bossHp}</div>
        <div>Score: {hud.score}</div>
        <div>Roll: {hud.rollReady ? 'Ready' : 'Cooling Down'}</div>
      </div>

      <canvas ref={canvasRef} width={ARENA_WIDTH} height={ARENA_HEIGHT} className="game-canvas" />

      <div className="controls">
        <span>Move: WASD / Arrow keys</span>
        <span>Shoot: Hold Left Mouse</span>
        <span>Dodge Roll (invincible): Space</span>
      </div>

      <p className="status">{status}</p>
    </div>
  );
}

export default App;
