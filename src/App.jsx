import React, { useCallback, useEffect, useRef, useState } from 'react';

const WIDTH = 960;
const HEIGHT = 540;
const WORLD_WIDTH = 3400;
const GRAVITY = 0.62;
const LEVEL = {
  platforms: [
    { x: 0, y: 480, w: 620, h: 80 }, { x: 710, y: 480, w: 500, h: 80 },
    { x: 1300, y: 480, w: 500, h: 80 }, { x: 1900, y: 480, w: 600, h: 80 },
    { x: 2600, y: 480, w: 800, h: 80 },
    { x: 280, y: 390, w: 130, h: 22 }, { x: 490, y: 320, w: 120, h: 22 },
    { x: 810, y: 390, w: 150, h: 22 }, { x: 1050, y: 320, w: 130, h: 22 },
    { x: 1430, y: 390, w: 150, h: 22 }, { x: 1650, y: 320, w: 130, h: 22 },
    { x: 2040, y: 390, w: 150, h: 22 }, { x: 2290, y: 325, w: 130, h: 22 },
    { x: 2740, y: 390, w: 150, h: 22 }, { x: 3000, y: 320, w: 150, h: 22 }
  ],
  coins: [
    [330,350],[540,280],[860,350],[1100,280],[1480,350],[1700,280],
    [2090,350],[2340,285],[2790,350],[3050,280],[950,440],[1850,440],
    [2450,440],[3150,440]
  ],
  enemies: [
    { x: 820, y: 448, min: 740, max: 1170, dir: 1 },
    { x: 1470, y: 448, min: 1320, max: 1760, dir: -1 },
    { x: 2080, y: 448, min: 1930, max: 2440, dir: 1 },
    { x: 2790, y: 448, min: 2630, max: 3300, dir: -1 }
  ]
};

function createGame() {
  return {
    player: { x: 70, y: 390, w: 34, h: 46, vx: 0, vy: 0, grounded: false, facing: 1, invuln: 0 },
    coins: LEVEL.coins.map(([x,y]) => ({ x, y, taken: false })),
    enemies: LEVEL.enemies.map(e => ({ ...e, w: 34, h: 30, alive: true })),
    camera: 0, score: 0, lives: 3, finished: false, gameOver: false
  };
}

function rects(a,b) {
  return a.x < b.x+b.w && a.x+a.w > b.x && a.y < b.y+b.h && a.y+a.h > b.y;
}

function App() {
  const canvasRef = useRef(null);
  const gameRef = useRef(createGame());
  const keysRef = useRef({});
  const [hud, setHud] = useState({ score: 0, lives: 3, finished: false, gameOver: false });
  const [muted, setMuted] = useState(true);

  const restart = useCallback(() => {
    gameRef.current = createGame();
    setHud({ score: 0, lives: 3, finished: false, gameOver: false });
  }, []);

  useEffect(() => {
    const down = e => {
      if (['ArrowLeft','ArrowRight','ArrowUp','Space'].includes(e.code)) e.preventDefault();
      keysRef.current[e.code] = true;
      if (e.code === 'KeyR') restart();
    };
    const up = e => { keysRef.current[e.code] = false; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [restart]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    let frame;
    let lastHud = 0;

    function drawCloud(x,y,s=1) {
      ctx.fillStyle = 'rgba(255,255,255,.88)';
      ctx.beginPath();
      ctx.arc(x,y,20*s,0,Math.PI*2); ctx.arc(x+22*s,y-10*s,25*s,0,Math.PI*2);
      ctx.arc(x+48*s,y,19*s,0,Math.PI*2); ctx.fill();
      ctx.fillRect(x-1*s,y,x+48*s-(x-1*s),16*s);
    }
    function draw() {
      const g = gameRef.current;
      const p = g.player;
      const keys = keysRef.current;
      ctx.clearRect(0,0,WIDTH,HEIGHT);

      const sky = ctx.createLinearGradient(0,0,0,HEIGHT);
      sky.addColorStop(0,'#69c8ff'); sky.addColorStop(1,'#d9f5ff');
      ctx.fillStyle = sky; ctx.fillRect(0,0,WIDTH,HEIGHT);

      // distant hills and clouds
      ctx.save(); ctx.translate(-g.camera*.25,0);
      for(let i=0;i<9;i++) {
        const x=i*440-80;
        ctx.fillStyle = i%2 ? '#83d69b' : '#9be3a6';
        ctx.beginPath(); ctx.arc(x+150,500,160,Math.PI,0); ctx.fill();
      }
      drawCloud(130,100,1); drawCloud(510,150,.8); drawCloud(920,80,1.1);
      drawCloud(1330,130,.9); drawCloud(1800,90,1); drawCloud(2350,140,.8); drawCloud(2900,90,1);
      ctx.restore();

      ctx.save(); ctx.translate(-g.camera,0);
      // ground and platforms
      LEVEL.platforms.forEach((pl,i) => {
        ctx.fillStyle = '#9b5b32'; ctx.fillRect(pl.x,pl.y,pl.w,pl.h);
        ctx.fillStyle = '#48b84e'; ctx.fillRect(pl.x,pl.y,pl.w,9);
        ctx.fillStyle = '#754126';
        for(let x=pl.x+12;x<pl.x+pl.w-8;x+=34) {
          ctx.fillRect(x,pl.y+22,20,5); ctx.fillRect(x+12,pl.y+45,18,5);
        }
        ctx.fillStyle = '#d18a4b';
        for(let x=pl.x+4;x<pl.x+pl.w-10;x+=68) ctx.fillRect(x,pl.y+12,5,4);
      });

      // coins
      g.coins.forEach(c => {
        if(c.taken) return;
        const bob = Math.sin(Date.now()/170+c.x)*3;
        ctx.fillStyle = '#ffcf33'; ctx.beginPath(); ctx.ellipse(c.x,c.y+bob,9,13,0,0,Math.PI*2); ctx.fill();
        ctx.strokeStyle = '#e18b13'; ctx.lineWidth=3; ctx.stroke();
        ctx.fillStyle = '#fff2a3'; ctx.fillRect(c.x-2,c.y-7+bob,3,7);
      });

      // enemies
      g.enemies.forEach(e => {
        if(!e.alive) return;
        ctx.fillStyle = '#9b4b31'; ctx.beginPath(); ctx.roundRect(e.x,e.y+7,e.w,e.h-7,9); ctx.fill();
        ctx.fillStyle = '#f6d7a4'; ctx.fillRect(e.x+6,e.y+15,7,7); ctx.fillRect(e.x+21,e.y+15,7,7);
        ctx.fillStyle = '#241c1a'; ctx.fillRect(e.x+9,e.y+17,3,4); ctx.fillRect(e.x+24,e.y+17,3,4);
        ctx.fillStyle = '#4a2921'; ctx.fillRect(e.x+5,e.y+27,10,4); ctx.fillRect(e.x+21,e.y+27,10,4);
      });

      // finish flag
      ctx.fillStyle='#f5f5f5'; ctx.fillRect(3290,270,7,210);
      ctx.fillStyle='#ff4f59'; ctx.beginPath(); ctx.moveTo(3297,275); ctx.lineTo(3360,295); ctx.lineTo(3297,315); ctx.fill();
      ctx.fillStyle='#e4a63b'; ctx.fillRect(3278,475,32,8);

      // player character
      if (p.invuln <= 0 || Math.floor(Date.now()/90)%2===0) {
        ctx.fillStyle='#263b91'; ctx.fillRect(p.x+5,p.y+25,25,20);
        ctx.fillStyle='#f5bd85'; ctx.fillRect(p.x+7,p.y+7,22,20);
        ctx.fillStyle='#e4473f'; ctx.fillRect(p.x+3,p.y,29,10);
        ctx.fillRect(p.x,p.y+7,35,5);
        ctx.fillStyle='#24213b'; ctx.fillRect(p.x+(p.facing>0?22:7),p.y+15,5,6);
        ctx.fillStyle='#493126'; ctx.fillRect(p.x+2,p.y+42,13,5); ctx.fillRect(p.x+20,p.y+42,13,5);
        ctx.fillStyle='#fff'; ctx.fillRect(p.x+8,p.y+28,5,5);
      }
      ctx.restore();

      // game state overlay
      if(g.finished || g.gameOver) {
        ctx.fillStyle='rgba(10,25,45,.62)'; ctx.fillRect(0,0,WIDTH,HEIGHT);
        ctx.textAlign='center'; ctx.fillStyle='#fff'; ctx.font='bold 48px system-ui';
        ctx.fillText(g.finished?'LEVEL COMPLETE!':'GAME OVER',WIDTH/2,HEIGHT/2-12);
        ctx.font='20px system-ui'; ctx.fillText('Press R or use the button below to play again',WIDTH/2,HEIGHT/2+30);
      }
    }

    function update() {
      const g = gameRef.current;
      const p = g.player;
      if(!g.finished && !g.gameOver) {
        const k = keysRef.current;
        const left = k.ArrowLeft || k.KeyA;
        const right = k.ArrowRight || k.KeyD;
        p.vx = left ? -4.2 : right ? 4.2 : 0;
        if(left) p.facing=-1; if(right) p.facing=1;
        if((k.Space || k.ArrowUp || k.KeyW) && p.grounded) { p.vy=-12.5; p.grounded=false; }
        p.vy = Math.min(p.vy+GRAVITY,14);
        const oldY=p.y;
        p.x = Math.max(0,Math.min(WORLD_WIDTH-p.w,p.x+p.vx));
        p.y += p.vy; p.grounded=false;

        LEVEL.platforms.forEach(pl => {
          if(p.x+p.w>pl.x && p.x<pl.x+pl.w) {
            if(oldY+p.h<=pl.y && p.y+p.h>=pl.y && p.vy>=0) {
              p.y=pl.y-p.h; p.vy=0; p.grounded=true;
            } else if(oldY>=pl.y+pl.h && p.y<pl.y+pl.h) {
              p.y=pl.y+pl.h; p.vy=1;
            }
          }
        });

        g.coins.forEach(c => {
          if(!c.taken && rects(p,{x:c.x-10,y:c.y-13,w:20,h:26})) { c.taken=true; g.score+=10; }
        });

        g.enemies.forEach(e => {
          if(!e.alive) return;
          e.x += e.dir*1.25;
          if(e.x<e.min || e.x+e.w>e.max) e.dir*=-1;
          if(rects(p,e)) {
            if(p.vy>1 && oldY+p.h<=e.y+12) { e.alive=false; p.vy=-7; g.score+=20; }
            else if(p.invuln<=0) {
              g.lives--; p.invuln=95; p.vy=-7; p.x += p.x<e.x?-35:35;
              if(g.lives<=0) g.gameOver=true;
            }
          }
        });
        if(p.invuln>0) p.invuln--;
        if(p.y>HEIGHT+100) {
          g.lives--; p.x=70; p.y=380; p.vy=0; p.invuln=100;
          if(g.lives<=0) g.gameOver=true;
        }
        if(p.x>3260) g.finished=true;
        g.camera=Math.max(0,Math.min(WORLD_WIDTH-WIDTH,p.x-WIDTH*.36));
      }
      draw();
      const now=Date.now();
      if(now-lastHud>120) {
        setHud({score:g.score,lives:g.lives,finished:g.finished,gameOver:g.gameOver});
        lastHud=now;
      }
      frame=requestAnimationFrame(update);
    }
    update();
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <main className="page">
      <header className="topbar">
        <div className="brand"><span className="brand-icon">✦</span><div><strong>PIXEL QUEST</strong><small> A tiny platform adventure</small></div></div>
        <div className="top-actions"><span className="pill">WORLD 1 — 1</span><button className="sound" onClick={()=>setMuted(!muted)}>{muted?'♫ Sound off':'♫ Sound on'}</button></div>
      </header>
      <section className="intro">
        <div><p className="eyebrow">READY, PLAYER ONE?</p><h1>Jump into the <span>adventure.</span></h1><p className="sub">Run, jump, collect coins and make it to the flag. Watch out for the little roamers!</p></div>
        <div className="controls-card"><strong>HOW TO PLAY</strong><div className="control-row"><span><kbd>←</kbd> <kbd>→</kbd> / <kbd>A</kbd> <kbd>D</kbd></span><small>Move</small></div><div className="control-row"><span><kbd>SPACE</kbd> / <kbd>↑</kbd></span><small>Jump</small></div><div className="control-row"><span><kbd>R</kbd></span><small>Restart</small></div></div>
      </section>
      <section className="game-shell">
        <div className="game-hud"><div className="hud-item"><span className="hud-symbol">🪙</span><div><small>COINS</small><b>{String(hud.score/10).padStart(2,'0')}</b></div></div><div className="hud-item"><span className="hud-symbol">♥</span><div><small>LIVES</small><b>{hud.lives}</b></div></div><div className="hud-item level"><small>MISSION</small><b>Reach the flag!</b></div><button className="restart" onClick={restart}>↻ Restart</button></div>
        <div className="canvas-wrap"><canvas ref={canvasRef} width={WIDTH} height={HEIGHT} aria-label="2D platform game" /></div>
        <div className="game-footer"><span><i className="live-dot"/> GAME RUNNING</span><span>Collect coins · Stomp enemies · Reach the flag</span></div>
      </section>
      <footer className="footer"><span>PIXEL QUEST</span><span>Built with React + HTML Canvas</span></footer>
    </main>
  );
}

export default App;
