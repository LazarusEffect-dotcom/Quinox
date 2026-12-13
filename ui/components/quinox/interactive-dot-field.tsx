"use client";

import { useEffect, useRef } from "react";

interface DotParticle {
  homeX: number;
  homeY: number;
  seed: number;
  size: number;
  driftAmp: number;
  driftSpeed: number;
  depth: number;
  phase: number;
}

interface RipplePulse {
  x: number;
  y: number;
  startTime: number;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function InteractiveDotField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let width = 0;
    let height = 0;
    let frameId = 0;
    let isTabVisible = !document.hidden;
    let particles: DotParticle[] = [];
    const pulses: RipplePulse[] = [];

    // Smoothed Antigravity-style ring focal center
    let hasPointer = false;
    let pointerActive = false;
    let pointerX = 0;
    let pointerY = 0;
    let focusX = 0;
    let focusY = 0;
    let velX = 0;
    let velY = 0;
    let lastTimestamp = performance.now();
    let elapsed = 0;

    const buildParticles = (w: number, h: number) => {
      const rand = mulberry32(42197);
      const cellSize = w < 640 ? 44 : w < 1024 ? 40 : 36;
      const bleed = cellSize;
      const cols = Math.ceil((w + bleed * 2) / cellSize);
      const rows = Math.ceil((h + bleed * 2) / cellSize);

      const next: DotParticle[] = [];
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const jitterX = (rand() - 0.5) * cellSize * 0.86;
          const jitterY = (rand() - 0.5) * cellSize * 0.86;
          next.push({
            homeX: col * cellSize - bleed + cellSize * 0.5 + jitterX,
            homeY: row * cellSize - bleed + cellSize * 0.5 + jitterY,
            seed: rand() * Math.PI * 2,
            size: 0.95 + rand() * 0.85,
            driftAmp: 4 + rand() * 9,
            driftSpeed: 0.35 + rand() * 0.55,
            depth: 0.45 + rand() * 0.55,
            phase: rand() * Math.PI * 2,
          });
        }
      }
      particles = next;
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (!hasPointer) {
        focusX = width * 0.54;
        focusY = height * 0.38;
        pointerX = focusX;
        pointerY = focusY;
      }

      buildParticles(width, height);
    };

    const drawFrame = (t: number, dt: number) => {
      if (!width || !height) return;

      // Target focal point: tracks cursor smoothly, or drifts gracefully when idle
      let targetX = pointerX;
      let targetY = pointerY;
      if (!pointerActive) {
        const idleCenterX = hasPointer ? pointerX : width * 0.54;
        const idleCenterY = hasPointer ? pointerY : height * 0.38;
        const orbitX = Math.min(width * 0.14, 150);
        const orbitY = Math.min(height * 0.1, 80);
        targetX = idleCenterX + Math.sin(t * 0.32) * orbitX;
        targetY = idleCenterY + Math.cos(t * 0.24) * orbitY;
      }

      // Frame-rate independent smooth inertia (matching the Antigravity OAuth lag)
      const followRate = pointerActive ? 4.4 : 1.8;
      const lerp = prefersReducedMotion ? 1 : 1 - Math.exp(-dt * followRate);
      const prevFocusX = focusX;
      const prevFocusY = focusY;
      focusX += (targetX - focusX) * lerp;
      focusY += (targetY - focusY) * lerp;

      const safeDt = Math.max(dt, 0.008);
      const instantVx = (focusX - prevFocusX) / safeDt;
      const instantVy = (focusY - prevFocusY) / safeDt;
      velX += (instantVx - velX) * Math.min(1, dt * 8);
      velY += (instantVy - velY) * Math.min(1, dt * 8);
      const speed = Math.min(Math.hypot(velX, velY), 1100);
      const speedNorm = speed / 1100;

      ctx.clearRect(0, 0, width, height);

      const minDim = Math.min(width, height);
      const baseRingRadius = Math.max(150, Math.min(minDim * 0.31, 310));
      const ringSigma = Math.max(95, baseRingRadius * 0.52);
      const invTwoSigmaSq = 1 / (2 * ringSigma * ringSigma);
      const innerClearRadius = baseRingRadius * 0.52;

      // Prune completed click pulses
      for (let i = pulses.length - 1; i >= 0; i--) {
        if (t - pulses[i].startTime > 1.25) {
          pulses.splice(i, 1);
        }
      }

      ctx.lineCap = "round";

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        // Gentle zero-gravity ambient float
        const driftX = prefersReducedMotion
          ? 0
          : Math.sin(t * p.driftSpeed + p.seed) * p.driftAmp;
        const driftY = prefersReducedMotion
          ? 0
          : Math.cos(t * p.driftSpeed * 0.82 + p.phase) * p.driftAmp;

        const bx = p.homeX + driftX;
        const by = p.homeY + driftY;

        const dx = bx - focusX;
        const dy = by - focusY;
        const dist = Math.hypot(dx, dy) || 0.001;
        const ux = dx / dist;
        const uy = dy / dist;
        const angle = Math.atan2(dy, dx);

        // Organic undulating ring contour (multi-harmonic antigravity wave)
        const waveRadius =
          baseRingRadius +
          Math.sin(angle * 3 + t * 0.85) * (baseRingRadius * 0.12) +
          Math.cos(angle * 5 - t * 0.62) * (baseRingRadius * 0.065) +
          Math.sin(t * 0.72) * 14;

        const distFromRing = dist - waveRadius;
        const ringWeight = Math.exp(
          -(distFromRing * distFromRing) * invTwoSigmaSq
        );

        // Soft magnetic clearing right around the pointer center
        const innerRatio =
          dist < innerClearRadius ? 1 - dist / innerClearRadius : 0;
        const innerPush = innerRatio * innerRatio * 26;

        // Radial breathing ripple along the ring crest
        const radialRipple =
          Math.sin(dist * 0.026 - t * 2.1 + p.seed * 0.5) * 10 * ringWeight;

        // Subtle click-wave impulse
        let pulseBoost = 0;
        let pulsePush = 0;
        for (let k = 0; k < pulses.length; k++) {
          const pulse = pulses[k];
          const age = t - pulse.startTime;
          const pulseDist = Math.hypot(bx - pulse.x, by - pulse.y);
          const waveFront = age * 460;
          const delta = pulseDist - waveFront;
          const w =
            Math.exp(-(delta * delta) / (2 * 52 * 52)) * (1 - age / 1.25);
          if (w > 0.01) {
            pulseBoost += w;
            pulsePush += w * 14;
          }
        }

        // Subtle tangential flow when pointer glides rapidly
        const swirl = (0.08 + speedNorm * 0.25) * ringWeight;
        const tx = -uy;
        const ty = ux;

        const px = bx + ux * (innerPush + radialRipple + pulsePush) + tx * swirl * 12;
        const py = by + uy * (innerPush + radialRipple + pulsePush) + ty * swirl * 12;

        // Skip particles far outside visible canvas
        if (px < -16 || px > width + 16 || py < -16 || py > height + 16) {
          continue;
        }

        const energy = Math.min(1, ringWeight + pulseBoost * 0.65);
        const shimmer =
          0.72 + 0.28 * Math.sin(t * 1.65 + p.seed * 2.1 + dist * 0.012);

        // Obsidian black ink opacity: subtle ambient dots + crisp active ring wave
        const ambientAlpha = (0.08 + p.depth * 0.07) * shimmer;
        const ringAlpha = energy * (0.28 + p.depth * 0.24) * shimmer;
        const centerFade = 1 - innerRatio * 0.78;
        const alpha = Math.min(0.62, (ambientAlpha + ringAlpha) * centerFade);

        if (alpha < 0.03) continue;

        const radius = p.size * (0.76 + energy * 0.44);
        const dashHalfLen =
          energy * (1.25 + p.depth * 1.85 + speedNorm * 1.75) * shimmer;

        ctx.fillStyle = `rgba(18, 19, 17, ${alpha.toFixed(3)})`;

        if (dashHalfLen < 0.85) {
          ctx.beginPath();
          ctx.arc(px, py, radius, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Elongate gently into crisp radial micro-dots along the Antigravity ring
          const orientAngle = angle + swirl * 0.55;
          const ox = Math.cos(orientAngle) * dashHalfLen;
          const oy = Math.sin(orientAngle) * dashHalfLen;

          ctx.strokeStyle = `rgba(18, 19, 17, ${alpha.toFixed(3)})`;
          ctx.lineWidth = Math.max(1.2, radius * 1.42);
          ctx.beginPath();
          ctx.moveTo(px - ox, py - oy);
          ctx.lineTo(px + ox, py + oy);
          ctx.stroke();
        }
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      hasPointer = true;
      pointerActive = true;
      pointerX = e.clientX;
      pointerY = e.clientY;
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (prefersReducedMotion) return;
      hasPointer = true;
      pointerActive = true;
      pointerX = e.clientX;
      pointerY = e.clientY;
      pulses.push({ x: e.clientX, y: e.clientY, startTime: elapsed });
      if (pulses.length > 3) pulses.shift();
    };

    const handlePointerLeave = () => {
      pointerActive = false;
    };

    const handleVisibilityChange = () => {
      isTabVisible = !document.hidden;
      if (isTabVisible) {
        lastTimestamp = performance.now();
      }
    };

    const handleResize = () => {
      resize();
      if (prefersReducedMotion) {
        drawFrame(0, 0.016);
      }
    };

    resize();
    window.addEventListener("resize", handleResize);
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerdown", handlePointerDown, { passive: true });
    document.addEventListener("mouseleave", handlePointerLeave);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    if (prefersReducedMotion) {
      drawFrame(0, 0.016);
    } else {
      const tick = (now: number) => {
        frameId = requestAnimationFrame(tick);
        if (!isTabVisible) return;
        const dt = Math.min((now - lastTimestamp) / 1000, 0.05);
        lastTimestamp = now;
        elapsed += dt;
        drawFrame(elapsed, dt);
      };
      lastTimestamp = performance.now();
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("mouseleave", handlePointerLeave);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      cancelAnimationFrame(frameId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 z-0 pointer-events-none select-none"
      aria-hidden="true"
    />
  );
}
