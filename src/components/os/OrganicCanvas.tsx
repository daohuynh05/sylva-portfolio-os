"use client";

import { useEffect, useRef } from "react";

export interface OrganicBurstEventDetail {
  x: number;
  y: number;
  color?: string;
  intensity?: "normal" | "subtle";
}

export function triggerOrganicBurst(
  x: number,
  y: number,
  color = "#2dd4bf",
  intensity: "normal" | "subtle" = "normal"
) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<OrganicBurstEventDetail>("sylva-organic-burst", {
      detail: { x, y, color, intensity },
    })
  );
}

interface Firefly {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
  speed: number;
  hue: string;
}

interface Butterfly {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  wingPhase: number;
  wingSpeed: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  secondaryColor: string;
  curve: number;
}

interface BotanicalPetal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  vRot: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  kind: "leaf" | "spore";
}

interface RippleRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  color: string;
}

const AMBIENT_COLORS = ["#2dd4bf", "#34d399", "#a78bfa", "#38bdf8", "#6ee7b7"];

export function OrganicCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    // Ambient bioluminescent forest fireflies
    const fireflyCount = prefersReducedMotion ? 12 : 34;
    const fireflies: Firefly[] = Array.from({ length: fireflyCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.36,
      vy: -0.12 - Math.random() * 0.28,
      radius: 1.4 + Math.random() * 2.4,
      phase: Math.random() * Math.PI * 2,
      speed: 0.015 + Math.random() * 0.025,
      hue: AMBIENT_COLORS[i % AMBIENT_COLORS.length],
    }));

    const butterflies: Butterfly[] = [];
    const petals: BotanicalPetal[] = [];
    const ripples: RippleRing[] = [];

    const pointer = { x: -9999, y: -9999 };

    const spawnBurst = (
      originX: number,
      originY: number,
      accent = "#2dd4bf",
      intensity: "normal" | "subtle" = "normal"
    ) => {
      const butterflyCount = prefersReducedMotion
        ? 3
        : intensity === "subtle"
          ? 5
          : 12;
      const petalCount = prefersReducedMotion
        ? 6
        : intensity === "subtle"
          ? 10
          : 22;

      // Bioluminescent radial ripple
      ripples.push({
        x: originX,
        y: originY,
        radius: 10,
        maxRadius: intensity === "subtle" ? 130 : 240,
        life: 1,
        color: accent,
      });

      // Ethereal glowing butterflies fluttering radially outward
      for (let i = 0; i < butterflyCount; i++) {
        const baseAngle =
          (Math.PI * 2 * i) / butterflyCount + (Math.random() - 0.5) * 0.45;
        const speed = 1.6 + Math.random() * 2.6;
        const secondary =
          AMBIENT_COLORS[Math.floor(Math.random() * AMBIENT_COLORS.length)];
        butterflies.push({
          x: originX + (Math.random() - 0.5) * 14,
          y: originY + (Math.random() - 0.5) * 14,
          vx: Math.cos(baseAngle) * speed,
          vy: Math.sin(baseAngle) * speed - 0.65,
          angle: baseAngle,
          wingPhase: Math.random() * Math.PI * 2,
          wingSpeed: 0.24 + Math.random() * 0.14,
          size: 7.5 + Math.random() * 6.5,
          life: 1,
          maxLife: 88 + Math.random() * 56,
          color: i % 3 === 0 ? secondary : accent,
          secondaryColor: secondary,
          curve: (Math.random() - 0.5) * 0.045,
        });
      }

      // Drifting glowing botanical leaves & luminescent spores
      for (let i = 0; i < petalCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.1 + Math.random() * 3.8;
        petals.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.4,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.12,
          size: i % 2 === 0 ? 4 + Math.random() * 4.5 : 1.8 + Math.random() * 2.4,
          life: 1,
          maxLife: 62 + Math.random() * 48,
          color: i % 2 === 0 ? accent : AMBIENT_COLORS[i % AMBIENT_COLORS.length],
          kind: i % 2 === 0 ? "leaf" : "spore",
        });
      }
    };

    const handleBurst = (ev: Event) => {
      const custom = ev as CustomEvent<OrganicBurstEventDetail>;
      if (!custom.detail) return;
      spawnBurst(
        custom.detail.x,
        custom.detail.y,
        custom.detail.color || "#2dd4bf",
        custom.detail.intensity || "normal"
      );
    };

    const handlePointerMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    };

    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("sylva-organic-burst", handleBurst);
    window.addEventListener("pointermove", handlePointerMove, { passive: true });

    let animId = 0;

    const drawButterfly = (b: Butterfly) => {
      const flap = Math.abs(Math.sin(b.wingPhase));
      const wingSpread = 0.25 + flap * 0.85;
      const alpha = Math.min(1, b.life * 1.4);

      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(Math.atan2(b.vy, b.vx) + Math.PI / 2);
      ctx.globalAlpha = Math.max(0, alpha);

      // Soft bioluminescent aura
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 14;

      const s = b.size;

      // Left upper & lower wings
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.ellipse(-s * 0.55 * wingSpread, -s * 0.22, s * 0.65 * wingSpread, s * 0.45, -0.35, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = b.secondaryColor;
      ctx.beginPath();
      ctx.ellipse(-s * 0.42 * wingSpread, s * 0.3, s * 0.45 * wingSpread, s * 0.34, 0.3, 0, Math.PI * 2);
      ctx.fill();

      // Right upper & lower wings
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.ellipse(s * 0.55 * wingSpread, -s * 0.22, s * 0.65 * wingSpread, s * 0.45, 0.35, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = b.secondaryColor;
      ctx.beginPath();
      ctx.ellipse(s * 0.42 * wingSpread, s * 0.3, s * 0.45 * wingSpread, s * 0.34, -0.3, 0, Math.PI * 2);
      ctx.fill();

      // Luminous body core
      ctx.fillStyle = "#ecfdf5";
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.11, s * 0.44, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    const drawLeaf = (p: BotanicalPetal) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.globalAlpha = Math.max(0, p.life * 0.88);
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 10;
      ctx.fillStyle = p.color;

      if (p.kind === "leaf") {
        const s = p.size;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.quadraticCurveTo(s * 0.85, 0, 0, s);
        ctx.quadraticCurveTo(-s * 0.85, 0, 0, -s);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // 1. Ambient bioluminescent forest fireflies
      for (const f of fireflies) {
        f.phase += f.speed;
        f.x += f.vx + Math.sin(f.phase * 0.7) * 0.16;
        f.y += f.vy;

        // Subtle organic swirl near cursor
        const dx = pointer.x - f.x;
        const dy = pointer.y - f.y;
        const distSq = dx * dx + dy * dy;
        if (distSq < 18000 && distSq > 40) {
          const force = 0.008;
          f.x -= (dx / Math.sqrt(distSq)) * force * 6;
          f.y -= (dy / Math.sqrt(distSq)) * force * 6;
        }

        if (f.y < -12) {
          f.y = height + 12;
          f.x = Math.random() * width;
        }
        if (f.x < -12) f.x = width + 12;
        if (f.x > width + 12) f.x = -12;

        const pulse = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(f.phase));
        ctx.save();
        ctx.globalAlpha = pulse;
        ctx.shadowColor = f.hue;
        ctx.shadowBlur = 12;
        ctx.fillStyle = f.hue;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 2. Expanding organic ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.radius += (r.maxRadius - r.radius) * 0.095;
        r.life -= 0.026;
        if (r.life <= 0) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = r.life * 0.36;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 1.6;
        ctx.shadowColor = r.color;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 3. Drifting botanical leaves & glowing spores
      for (let i = petals.length - 1; i >= 0; i--) {
        const p = petals[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.975;
        p.vy = p.vy * 0.975 + 0.018;
        p.rotation += p.vRot;
        p.life -= 1 / p.maxLife;
        if (p.life <= 0) {
          petals.splice(i, 1);
          continue;
        }
        drawLeaf(p);
      }

      // 4. Glowing fluttering butterflies radiating outward from launch point
      for (let i = butterflies.length - 1; i >= 0; i--) {
        const b = butterflies[i];
        b.wingPhase += b.wingSpeed;
        // Organic curved flight path
        const cos = Math.cos(b.curve);
        const sin = Math.sin(b.curve);
        const nvx = b.vx * cos - b.vy * sin;
        const nvy = b.vx * sin + b.vy * cos;
        b.vx = nvx * 0.988 + Math.sin(b.wingPhase * 0.5) * 0.06;
        b.vy = nvy * 0.988 - 0.028;
        b.x += b.vx;
        b.y += b.vy;
        b.life -= 1 / b.maxLife;

        if (b.life <= 0) {
          butterflies.splice(i, 1);
          continue;
        }
        drawButterfly(b);
      }

      animId = window.requestAnimationFrame(render);
    };

    animId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("sylva-organic-burst", handleBurst);
      window.removeEventListener("pointermove", handlePointerMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50"
    />
  );
}
