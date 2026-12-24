import React, { useEffect, useRef } from 'react';

interface Snowflake {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  alpha: number;
  layer: 0 | 1 | 2;
}

interface Star {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
  gold: boolean;
}

interface TrailParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  r: number;
  color: string;
}

/**
 * Animated storybook twilight overlay for the Home / Title Screen:
 * - Multi-layer live falling snow with gentle wind sway
 * - Twinkling stars & subtle emerald/gold aurora shimmer
 * - Santa Claus flying across the sky in his ornate sleigh pulled by 3 animated reindeer (with glowing Rudolph!)
 * - Sparkling golden stardust trail drifting behind the runners
 * Strictly pointer-events-none so every button and QR card stays 100% clickable.
 */
export const HomeSkyAnimation: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = Math.max(320, window.innerWidth);
      height = Math.max(320, window.innerHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    // Build 3 parallax snow layers
    const flakeCount = width < 640 ? 95 : 155;
    const flakes: Snowflake[] = Array.from({ length: flakeCount }, (_, i) => {
      const layer = (i % 6 === 0 ? 2 : i % 3 === 0 ? 1 : 0) as 0 | 1 | 2;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r: layer === 2 ? 2.6 + Math.random() * 2.1 : layer === 1 ? 1.5 + Math.random() * 1.3 : 0.7 + Math.random() * 0.9,
        vy: layer === 2 ? 52 + Math.random() * 28 : layer === 1 ? 32 + Math.random() * 20 : 16 + Math.random() * 12,
        vx: layer === 2 ? 18 + Math.random() * 14 : 8 + Math.random() * 10,
        swayAmp: layer === 2 ? 26 : layer === 1 ? 18 : 10,
        swayFreq: 0.6 + Math.random() * 1.1,
        phase: Math.random() * Math.PI * 2,
        alpha: layer === 2 ? 0.85 : layer === 1 ? 0.62 : 0.36,
        layer,
      };
    });

    // Subtle twinkling stars in upper half of sky
    const stars: Star[] = Array.from({ length: 42 }, (_, i) => ({
      x: (i * 197.3) % 1,
      y: 0.03 + ((i * 73.1) % 34) / 100,
      r: 0.9 + (i % 3) * 0.55,
      phase: Math.random() * Math.PI * 2,
      speed: 1.2 + Math.random() * 1.8,
      gold: i % 4 === 0,
    }));

    const trail: TrailParticle[] = [];

    // Sleigh flight state (starts already visible entering from upper-left sky!)
    let sleighPass = 0;
    let sleighProgress = 0.24; // Immediately visible when home page opens!
    let trailAccum = 0;

    const drawReindeer = (
      x: number,
      y: number,
      scale: number,
      stridePhase: number,
      isRudolph: boolean
    ) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);

      const gallop = Math.sin(stridePhase);
      const backLeg = Math.sin(stridePhase + Math.PI);
      const bob = Math.abs(Math.cos(stridePhase)) * -2.2;
      ctx.translate(0, bob);

      // Soft warm shadow under belly
      ctx.fillStyle = isRudolph ? 'rgba(220, 38, 38, 0.08)' : 'rgba(246, 212, 131, 0.06)';
      ctx.beginPath();
      ctx.ellipse(0, 6, 19, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rear legs
      ctx.strokeStyle = '#5C3A23';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-10, 4);
      ctx.lineTo(-14 - backLeg * 8, 12 + backLeg * 3);
      ctx.lineTo(-18 - backLeg * 10, 17 + backLeg * 2);
      ctx.moveTo(-7, 4);
      ctx.lineTo(-10 + gallop * 6, 13 - gallop * 2);
      ctx.stroke();

      // Front legs
      ctx.beginPath();
      ctx.moveTo(9, 4);
      ctx.lineTo(15 + gallop * 9, 10 - gallop * 3);
      ctx.lineTo(20 + gallop * 11, 14 - gallop * 2);
      ctx.moveTo(11, 4);
      ctx.lineTo(14 - backLeg * 7, 12 + backLeg * 2);
      ctx.stroke();

      // Body
      ctx.fillStyle = '#7A4E30';
      ctx.beginPath();
      ctx.ellipse(0, 0, 15, 7.5, -0.06, 0, Math.PI * 2);
      ctx.fill();

      // Fluffy cream tail
      ctx.fillStyle = '#EFE7D8';
      ctx.beginPath();
      ctx.ellipse(-15, -3, 3.8, 2.6, -0.4, 0, Math.PI * 2);
      ctx.fill();

      // Chest fur
      ctx.fillStyle = '#D9B996';
      ctx.beginPath();
      ctx.ellipse(11, 1, 5.5, 4.8, 0.25, 0, Math.PI * 2);
      ctx.fill();

      // Neck & head
      ctx.fillStyle = '#7A4E30';
      ctx.beginPath();
      ctx.moveTo(9, -3);
      ctx.lineTo(16, -15);
      ctx.lineTo(22, -13);
      ctx.lineTo(15, 2);
      ctx.closePath();
      ctx.fill();

      // Snout
      ctx.beginPath();
      ctx.ellipse(22.5, -13.5, 6.2, 4.1, 0.08, 0, Math.PI * 2);
      ctx.fill();

      // Ear
      ctx.beginPath();
      ctx.ellipse(15.5, -18, 2.4, 4.2, -0.55, 0, Math.PI * 2);
      ctx.fill();

      // Antlers
      ctx.strokeStyle = '#C9A473';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(17, -17);
      ctx.lineTo(15, -27);
      ctx.lineTo(10, -31);
      ctx.moveTo(15, -24);
      ctx.lineTo(19, -29);
      ctx.moveTo(18.5, -17.5);
      ctx.lineTo(22, -26);
      ctx.lineTo(27, -28.5);
      ctx.moveTo(21, -23.5);
      ctx.lineTo(25, -22.5);
      ctx.stroke();

      // Festive red collar & gold bell
      ctx.strokeStyle = '#B91C1C';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(9.5, -2.5);
      ctx.lineTo(16.5, -6.5);
      ctx.stroke();
      ctx.fillStyle = '#F6D483';
      ctx.beginPath();
      ctx.arc(15.5, -2.2, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Eye
      ctx.fillStyle = '#1C1410';
      ctx.beginPath();
      ctx.arc(20.5, -14.8, 1.15, 0, Math.PI * 2);
      ctx.fill();

      // Nose (Rudolph glows bright crimson!)
      if (isRudolph) {
        const noseGlow = ctx.createRadialGradient(28.5, -13.2, 0.8, 28.5, -13.2, 14);
        noseGlow.addColorStop(0, 'rgba(255, 92, 92, 0.95)');
        noseGlow.addColorStop(0.38, 'rgba(220, 38, 38, 0.45)');
        noseGlow.addColorStop(1, 'rgba(220, 38, 38, 0)');
        ctx.fillStyle = noseGlow;
        ctx.beginPath();
        ctx.arc(28.5, -13.2, 14, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FF4D4D';
        ctx.beginPath();
        ctx.arc(28.5, -13.2, 2.6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#2A1D17';
        ctx.beginPath();
        ctx.arc(28, -13.2, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    };

    const drawSantaSleigh = (
      x: number,
      y: number,
      scale: number,
      timeSec: number,
      facingRight: boolean
    ) => {
      ctx.save();
      ctx.translate(x, y);
      if (!facingRight) ctx.scale(-scale, scale);
      else ctx.scale(scale, scale);

      // Soft celestial aura behind the whole sleigh
      const halo = ctx.createRadialGradient(22, -6, 10, 22, -6, 145);
      halo.addColorStop(0, 'rgba(246, 212, 131, 0.16)');
      halo.addColorStop(0.55, 'rgba(246, 212, 131, 0.05)');
      halo.addColorStop(1, 'rgba(246, 212, 131, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.ellipse(22, -6, 145, 58, 0, 0, Math.PI * 2);
      ctx.fill();

      // Reindeer team coordinates (relative to sleigh center at 0,0)
      const leadX = 148;
      const midX = 104;
      const backX = 62;
      const leadY = -8 + Math.sin(timeSec * 5.2) * 3.5;
      const midY = -5 + Math.sin(timeSec * 5.2 + 1.1) * 3.2;
      const backY = -2 + Math.sin(timeSec * 5.2 + 2.2) * 2.8;

      // Golden reins connecting Santa's hands to all 3 reindeer
      ctx.strokeStyle = 'rgba(230, 191, 106, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-2, -16);
      ctx.quadraticCurveTo(32, -8, backX + 14, backY - 5);
      ctx.quadraticCurveTo(84, -4, midX + 14, midY - 5);
      ctx.quadraticCurveTo(126, -6, leadX + 14, leadY - 5);
      ctx.stroke();

      // Draw back → mid → Rudolph front reindeer
      drawReindeer(backX, backY, 0.9, timeSec * 8.4 + 2.0, false);
      drawReindeer(midX, midY, 0.94, timeSec * 8.4 + 1.0, false);
      drawReindeer(leadX, leadY, 1.02, timeSec * 8.4, true);

      // Sleigh runners (ornate curled gold)
      ctx.strokeStyle = '#E6BF6A';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-58, 17);
      ctx.lineTo(14, 17);
      ctx.quadraticCurveTo(30, 17, 32, 6);
      ctx.quadraticCurveTo(33, 0, 27, 0);
      ctx.stroke();

      // Runner struts
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-42, 17);
      ctx.lineTo(-38, 7);
      ctx.moveTo(-16, 17);
      ctx.lineTo(-14, 8);
      ctx.moveTo(8, 17);
      ctx.lineTo(11, 8);
      ctx.stroke();

      // Toy sack & colorful wrapped gifts peeking behind Santa
      ctx.fillStyle = '#7C2D12';
      ctx.beginPath();
      ctx.ellipse(-34, -8, 16, 14, -0.25, 0, Math.PI * 2);
      ctx.fill();
      // Little gift boxes sticking out of sack
      ctx.fillStyle = '#17493D';
      ctx.fillRect(-44, -22, 9, 9);
      ctx.fillStyle = '#E6BF6A';
      ctx.fillRect(-40.5, -22, 2, 9);
      ctx.fillStyle = '#2563A8';
      ctx.fillRect(-34, -24, 8, 10);
      ctx.fillStyle = '#FAF6EE';
      ctx.fillRect(-31, -24, 2, 10);

      // Santa Claus body
      ctx.fillStyle = '#B91C1C';
      ctx.beginPath();
      ctx.roundRect(-18, -21, 22, 22, 6);
      ctx.fill();

      // Santa white fur trim & gold belt
      ctx.fillStyle = '#FAF6EE';
      ctx.fillRect(-19, -4, 24, 4);
      ctx.fillStyle = '#1F1B18';
      ctx.fillRect(-18, -10, 22, 3.2);
      ctx.fillStyle = '#E6BF6A';
      ctx.fillRect(-9, -11, 4.5, 5);

      // Santa waving left arm
      const wave = Math.sin(timeSec * 6.5) * 0.35;
      ctx.save();
      ctx.translate(-14, -18);
      ctx.rotate(-0.9 + wave);
      ctx.fillStyle = '#B91C1C';
      ctx.beginPath();
      ctx.roundRect(-3, -13, 6, 13, 3);
      ctx.fill();
      ctx.fillStyle = '#FAF6EE';
      ctx.beginPath();
      ctx.arc(0, -14, 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Santa head
      ctx.fillStyle = '#F7C9A9';
      ctx.beginPath();
      ctx.arc(-6, -27, 7, 0, Math.PI * 2);
      ctx.fill();

      // Fluffy white beard
      ctx.fillStyle = '#FAF6EE';
      ctx.beginPath();
      ctx.ellipse(-4, -22, 7.5, 6.2, 0.12, 0, Math.PI * 2);
      ctx.fill();

      // Red Santa hat with swaying pom-pom
      ctx.fillStyle = '#B91C1C';
      ctx.beginPath();
      ctx.moveTo(-13, -31);
      ctx.lineTo(-1, -31);
      ctx.lineTo(-11 - Math.sin(timeSec * 5) * 2.5, -42);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FAF6EE';
      ctx.fillRect(-13.5, -33, 13.5, 3.6);
      ctx.beginPath();
      ctx.arc(-13 - Math.sin(timeSec * 5) * 2.5, -42, 2.8, 0, Math.PI * 2);
      ctx.fill();

      // Curved Crimson Sleigh Body
      const sleighGrad = ctx.createLinearGradient(-56, -12, 24, 12);
      sleighGrad.addColorStop(0, '#7F1D1D');
      sleighGrad.addColorStop(0.55, '#B91C1C');
      sleighGrad.addColorStop(1, '#DC2626');
      ctx.fillStyle = sleighGrad;
      ctx.beginPath();
      ctx.moveTo(-54, -10);
      ctx.quadraticCurveTo(-52, 10, -34, 10);
      ctx.lineTo(14, 10);
      ctx.quadraticCurveTo(26, 10, 26, -4);
      ctx.quadraticCurveTo(24, -10, 17, -6);
      ctx.lineTo(12, -2);
      ctx.lineTo(-26, -2);
      ctx.quadraticCurveTo(-40, -2, -46, -14);
      ctx.closePath();
      ctx.fill();

      // Gold trim along sleigh crest
      ctx.strokeStyle = '#E6BF6A';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Glowing bow lantern
      const lanternGlow = ctx.createRadialGradient(26, -2, 0.5, 26, -2, 16);
      lanternGlow.addColorStop(0, 'rgba(255, 232, 150, 0.95)');
      lanternGlow.addColorStop(0.45, 'rgba(230, 191, 106, 0.35)');
      lanternGlow.addColorStop(1, 'rgba(230, 191, 106, 0)');
      ctx.fillStyle = lanternGlow;
      ctx.beginPath();
      ctx.arc(26, -2, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFF5C2';
      ctx.beginPath();
      ctx.arc(26, -2, 2.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    const drawAurora = (timeSec: number) => {
      ctx.save();
      const grad = ctx.createLinearGradient(0, 0, width, height * 0.32);
      grad.addColorStop(0, 'rgba(82, 214, 166, 0)');
      grad.addColorStop(0.32, 'rgba(82, 214, 166, 0.14)');
      grad.addColorStop(0.65, 'rgba(230, 191, 106, 0.09)');
      grad.addColorStop(1, 'rgba(98, 224, 193, 0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = height < 600 ? 34 : 58;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let x = -40; x <= width + 40; x += 48) {
        const y =
          height * 0.15 +
          Math.sin(x * 0.0034 + timeSec * 0.35) * 28 +
          Math.cos(x * 0.006 - timeSec * 0.22) * 14;
        if (x === -40) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    };

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += prefersReduced ? dt * 0.1 : dt;

      ctx.clearRect(0, 0, width, height);

      // 1. Subtle breathing aurora ribbon
      drawAurora(elapsed);

      // 2. Twinkling upper-sky stars
      for (const s of stars) {
        const twinkle = 0.28 + 0.72 * (0.5 + 0.5 * Math.sin(elapsed * s.speed + s.phase));
        ctx.fillStyle = s.gold
          ? `rgba(246, 212, 131, ${twinkle * 0.85})`
          : `rgba(250, 246, 238, ${twinkle * 0.75})`;
        ctx.beginPath();
        ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Santa & Reindeer Sleigh gliding across sky with golden stardust trail
      const passDuration = width < 640 ? 11.5 : 16.5;
      sleighProgress += (prefersReduced ? dt * 0.05 : dt) / passDuration;
      if (sleighProgress > 1.24) {
        sleighProgress = -0.26;
        sleighPass += 1;
      }

      const goingRight = sleighPass % 2 === 0;
      const baseSpan = width + 360;
      const sleighX = goingRight
        ? -200 + (sleighProgress + 0.24) * (baseSpan / 1.48)
        : width + 200 - (sleighProgress + 0.24) * (baseSpan / 1.48);
      const baseAlt = goingRight ? height * 0.2 : height * 0.15;
      const sleighY =
        baseAlt +
        Math.sin(elapsed * 0.95) * (height < 640 ? 14 : 22) -
        Math.sin((sleighProgress + 0.24) * Math.PI * 0.7) * 18;
      const sleighScale =
        width < 640
          ? goingRight
            ? 0.62
            : 0.54
          : goingRight
            ? 0.94
            : 0.8;

      // Spawn warm stardust sparkles behind sleigh runners
      trailAccum += dt;
      if (!prefersReduced && trailAccum > 0.045) {
        trailAccum = 0;
        const emitX = sleighX + (goingRight ? -48 * sleighScale : 48 * sleighScale);
        const emitY = sleighY + 12 * sleighScale;
        for (let k = 0; k < 2; k++) {
          trail.push({
            x: emitX + (Math.random() - 0.5) * 12,
            y: emitY + (Math.random() - 0.5) * 10,
            vx: (goingRight ? -1 : 1) * (12 + Math.random() * 24),
            vy: -8 + Math.random() * 22,
            life: 0,
            maxLife: 0.9 + Math.random() * 0.9,
            r: 1.3 + Math.random() * 2.2,
            color: k === 0 ? '#F6D483' : '#FAF6EE',
          });
        }
      }

      // Draw fading golden stardust trail behind sleigh
      for (let i = trail.length - 1; i >= 0; i--) {
        const p = trail[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          trail.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const fade = 1 - p.life / p.maxLife;
        ctx.globalAlpha = fade * 0.85;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * fade, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      drawSantaSleigh(sleighX, sleighY, sleighScale, elapsed, goingRight);

      // 4. Live parallax snowfall across the entire home screen
      for (const f of flakes) {
        if (!prefersReduced) {
          f.y += f.vy * dt;
          f.x += (f.vx + Math.sin(elapsed * f.swayFreq + f.phase) * f.swayAmp) * dt;
          if (f.y > height + 10) {
            f.y = -10;
            f.x = Math.random() * width;
          }
          if (f.x > width + 16) f.x = -12;
          if (f.x < -16) f.x = width + 12;
        }

        if (f.layer === 2) {
          const glow = ctx.createRadialGradient(f.x, f.y, 0.4, f.x, f.y, f.r * 1.9);
          glow.addColorStop(0, `rgba(255, 255, 255, ${f.alpha})`);
          glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r * 1.9, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = `rgba(244, 247, 250, ${f.alpha})`;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[1] h-full w-full"
    />
  );
};
