"use client";

import { useEffect, useRef, useState } from "react";

const WIDTH = 600;
const HEIGHT = 200;
const GROUND_Y = 160;

type ObstacleType = "cactus" | "bird";

interface Obstacle {
  type: ObstacleType;
  x: number;
  y: number;
  w: number;
  h: number;
  wingFrame: number;
}

interface Cloud {
  x: number;
  y: number;
}

type GameState = "ready" | "running" | "over";

export default function DinoGame() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [scoreText, setScoreText] = useState("HI 00000   00000");
  const [message, setMessage] = useState("Press SPACE or tap to start");

    
  const gameRef = useRef({
    state: "ready" as GameState,
    frame: 0,
    score: 0,
    bestScore: 0,
    speed: 6,
    dino: {
      x: 50,
      y: GROUND_Y - 47,
      w: 44,
      h: 47,
      vy: 0,
      gravity: 0.6,
      jumpForce: -11,
      grounded: true,
      ducking: false,
    },
    obstacles: [] as Obstacle[],
    obstacleTimer: 0,
    clouds: [
      { x: Math.random() * WIDTH, y: 20 + Math.random() * 50 },
      { x: Math.random() * WIDTH, y: 20 + Math.random() * 50 },
      { x: Math.random() * WIDTH, y: 20 + Math.random() * 50 },
    ] as Cloud[],
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const g = gameRef.current;
    let rafId: number;

    function reset() {
      g.dino.y = GROUND_Y - 47;
      g.dino.vy = 0;
      g.dino.grounded = true;
      g.dino.ducking = false;
      g.obstacles = [];
      g.obstacleTimer = 0;
      g.frame = 0;
      g.score = 0;
      g.speed = 6;
      g.state = "running";
      setMessage("");
    }

    function jump() {
      if (g.state === "ready" || g.state === "over") {
        reset();
        return;
      }
      if (g.dino.grounded) {
        g.dino.vy = g.dino.jumpForce;
        g.dino.grounded = false;
      }
    }

    function duck(on: boolean) {
      if (g.state !== "running") return;
      g.dino.ducking = on && g.dino.grounded;
    }

    function spawnObstacle() {
      const isBird = g.score > 300 && Math.random() < 0.3;
      if (isBird) {
        const height = Math.random() < 0.5 ? GROUND_Y - 70 : GROUND_Y - 30;
        g.obstacles.push({
          type: "bird",
          x: WIDTH + 20,
          y: height,
          w: 34,
          h: 24,
          wingFrame: 0,
        });
      } else {
        const clusterSize = Math.random() < 0.25 ? 2 : 1;
        let offsetX = 0;
        for (let i = 0; i < clusterSize; i++) {
          const w = 18 + Math.random() * 10;
          const h = 35 + Math.random() * 15;
          g.obstacles.push({
            type: "cactus",
            x: WIDTH + 20 + offsetX,
            y: GROUND_Y - h,
            w,
            h,
            wingFrame: 0,
          });
          offsetX += w + 8;
        }
      }
    }

    function rectsOverlap(
      a: { x: number; y: number; w: number; h: number },
      b: { x: number; y: number; w: number; h: number }
    ) {
      const pad = 6; // forgiving hitbox
      return (
        a.x + pad < b.x + b.w - pad &&
        a.x + a.w - pad > b.x + pad &&
        a.y + pad < b.y + b.h - pad &&
        a.y + a.h - pad > b.y + pad
      );
    }

    function update() {
      if (g.state !== "running") return;
      g.frame++;
      g.score += 0.1 * (g.speed / 6);
      if (g.frame % 200 === 0) g.speed += 0.4;

      const h = g.dino.ducking ? 26 : 47;
      if (!g.dino.grounded) {
        g.dino.vy += g.dino.gravity;
        g.dino.y += g.dino.vy;
        if (g.dino.y >= GROUND_Y - h) {
          g.dino.y = GROUND_Y - h;
          g.dino.vy = 0;
          g.dino.grounded = true;
        }
      } else {
        g.dino.y = GROUND_Y - h;
      }
      g.dino.h = h;

      g.obstacleTimer--;
      if (g.obstacleTimer <= 0) {
        spawnObstacle();
        g.obstacleTimer = Math.max(35, 60 + Math.random() * 60 - g.speed * 3);
      }

      for (const ob of g.obstacles) {
        ob.x -= g.speed;
        if (ob.type === "bird") ob.wingFrame = (ob.wingFrame + 1) % 30;
      }
      g.obstacles = g.obstacles.filter((ob) => ob.x + ob.w > -10);

      const dinoBox = {
        x: g.dino.x,
        y: g.dino.y,
        w: g.dino.ducking ? 56 : g.dino.w,
        h: g.dino.h,
      };
      for (const ob of g.obstacles) {
        if (rectsOverlap(dinoBox, ob)) {
          g.state = "over";
          g.bestScore = Math.max(g.bestScore, Math.floor(g.score));
          setMessage("GAME OVER — Press SPACE to restart");
        }
      }

      for (const c of g.clouds) {
        c.x -= g.speed * 0.2;
        if (c.x < -60) {
          c.x = WIDTH + 20;
          c.y = 20 + Math.random() * 50;
        }
      }
    }

    function drawDino() {
      ctx!.fillStyle = "#535353";
      const d = g.dino;
      if (d.ducking) {
        ctx!.fillRect(d.x, d.y + 10, 56, 20);
        ctx!.fillRect(d.x + 40, d.y, 16, 16);
      } else {
        ctx!.fillRect(d.x + 8, d.y, 22, 30);
        ctx!.fillRect(d.x, d.y + 14, 30, 20);
        ctx!.fillRect(d.x + 20, d.y - 6, 20, 20);
        ctx!.fillStyle = "#fff";
        ctx!.fillRect(d.x + 33, d.y - 2, 3, 3);
        ctx!.fillStyle = "#535353";
        const legFrame = Math.floor(g.frame / 6) % 2;
        if (d.grounded && g.state === "running") {
          if (legFrame === 0) {
            ctx!.fillRect(d.x + 6, d.y + 34, 8, 13);
            ctx!.fillRect(d.x + 20, d.y + 34, 8, 9);
          } else {
            ctx!.fillRect(d.x + 6, d.y + 34, 8, 9);
            ctx!.fillRect(d.x + 20, d.y + 34, 8, 13);
          }
        } else {
          ctx!.fillRect(d.x + 6, d.y + 34, 8, 13);
          ctx!.fillRect(d.x + 20, d.y + 34, 8, 13);
        }
        ctx!.fillRect(d.x - 6, d.y + 6, 10, 8);
      }
    }

    function drawObstacles() {
      ctx!.fillStyle = "#535353";
      for (const ob of g.obstacles) {
        if (ob.type === "cactus") {
          ctx!.fillRect(ob.x, ob.y, ob.w, ob.h);
          ctx!.fillRect(ob.x - 5, ob.y + 8, 6, 10);
          ctx!.fillRect(ob.x + ob.w - 1, ob.y + 14, 6, 10);
        } else {
          const wingUp = ob.wingFrame < 15;
          ctx!.fillRect(ob.x + 8, ob.y + 8, 20, 8);
          if (wingUp) {
            ctx!.fillRect(ob.x, ob.y, 16, 6);
            ctx!.fillRect(ob.x + 18, ob.y, 16, 6);
          } else {
            ctx!.fillRect(ob.x, ob.y + 14, 16, 6);
            ctx!.fillRect(ob.x + 18, ob.y + 14, 16, 6);
          }
        }
      }
    }

    function drawGround() {
      ctx!.strokeStyle = "#535353";
      ctx!.lineWidth = 2;
      ctx!.beginPath();
      ctx!.moveTo(0, GROUND_Y);
      ctx!.lineTo(WIDTH, GROUND_Y);
      ctx!.stroke();
      ctx!.fillStyle = "#535353";
      const dashOffset = (g.frame * g.speed) % 40;
      for (let x = -dashOffset; x < WIDTH; x += 40) {
        ctx!.fillRect(x, GROUND_Y + 4, 20, 2);
      }
    }

    function drawClouds() {
      ctx!.fillStyle = "#e0e0e0";
      for (const c of g.clouds) {
        ctx!.fillRect(c.x, c.y, 30, 8);
        ctx!.fillRect(c.x + 8, c.y - 6, 20, 8);
      }
    }

    function render() {
      ctx!.clearRect(0, 0, WIDTH, HEIGHT);
      drawClouds();
      drawGround();
      drawObstacles();
      drawDino();
      const cur = Math.floor(g.score).toString().padStart(5, "0");
      const hi = g.bestScore.toString().padStart(5, "0");
      setScoreText(`HI ${hi}   ${cur}`);
    }

    function loop() {
      update();
      render();
      rafId = requestAnimationFrame(loop);
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.code === "Space" || e.code === "ArrowUp") {
        e.preventDefault();
        jump();
      } else if (e.code === "ArrowDown") {
        e.preventDefault();
        duck(true);
      }
    }
    function handleKeyUp(e: KeyboardEvent) {
      if (e.code === "ArrowDown") duck(false);
    }
    function handlePointerDown() {
      jump();
    }
    function handleTouchStart(e: TouchEvent) {
      e.preventDefault();
      jump();
    }

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("keyup", handleKeyUp);
    canvas.addEventListener("mousedown", handlePointerDown);
    canvas.addEventListener("touchstart", handleTouchStart, { passive: false });

    render();
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("keyup", handleKeyUp);
      canvas.removeEventListener("mousedown", handlePointerDown);
      canvas.removeEventListener("touchstart", handleTouchStart);
    };
  }, []);

  return (
    <div style={{ textAlign: "center" }}>
      <div style={{ fontSize: 20, marginBottom: 8, letterSpacing: 2 }}>
        {scoreText}
      </div>
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        style={{ background: "#fff", borderBottom: "2px solid #535353", display: "block" }}
      />
      <div style={{ marginTop: 10, fontSize: 16, minHeight: 24 }}>{message}</div>
      <div style={{ fontSize: 12, color: "#999", marginTop: 4 }}>
        Space / ↑ / Tap = jump &nbsp;&nbsp;|&nbsp;&nbsp; ↓ = duck
      </div>
    </div>
  );
}
