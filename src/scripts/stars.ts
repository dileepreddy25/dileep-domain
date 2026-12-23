/**
 * Twinkling stars with an occasional shooting star, and a short warp-speed burst on the way to My Orbit.
 * Skipped for visitors who prefer reduced motion.
 */
import { navigate } from 'astro:transitions/client';
import { onPage } from './on-page';

const canvas = document.querySelector<HTMLCanvasElement>('[data-stars]');
const context = canvas?.getContext('2d');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const FRAME_MS = 1000 / 30;
const SHOOTING_STAR_MS = 900;
const WARP_MS = 850;
const WARP_PAGE_CHANGE_MS = 380; // The next page appears while the stars are still streaking.

interface Star {
  x: number;
  y: number;
  radius: number;
  speed: number;
  phase: number;
}

if (canvas && context) {
  let stars: Star[] = [];
  let lastFrame = 0;
  let frame = 0;
  let shot = { start: performance.now() + 3000, x: 0.3, y: 0.15 };

  const resize = () => {
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = innerWidth * ratio;
    canvas.height = innerHeight * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    stars = Array.from({ length: Math.min(110, Math.round((innerWidth * innerHeight) / 9000)) }, () => ({
      x: Math.random() * innerWidth,
      y: Math.random() * innerHeight,
      radius: 0.5 + Math.random() * 1.1,
      speed: 0.6 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
    }));
  };

  const drawShootingStar = (now: number) => {
    const progress = (now - shot.start) / SHOOTING_STAR_MS;
    if (progress < 0) return;
    if (progress > 1) {
      shot = { start: now + 7000 + Math.random() * 9000, x: Math.random() * 0.7, y: Math.random() * 0.35 };
      return;
    }
    const x = shot.x * innerWidth + progress * 380;
    const y = shot.y * innerHeight + progress * 170;
    const tail = context.createLinearGradient(x, y, x - 110, y - 49);
    tail.addColorStop(0, `rgba(255, 255, 255, ${Math.sin(progress * Math.PI) * 0.9})`);
    tail.addColorStop(1, 'rgba(255, 255, 255, 0)');
    context.strokeStyle = tail;
    context.lineWidth = 1.8;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x - 110, y - 49);
    context.stroke();
  };

  let warpStart = -Infinity;
  let streaks: { angle: number; distance: number; speed: number; width: number }[] = [];

  /** Stars bursting outward from the middle: they stretch, then fade. Not too bright or dense, to be easy on the eyes. */
  const drawWarp = (progress: number) => {
    const reach = Math.hypot(innerWidth, innerHeight) / 2;
    const strength = Math.sin(Math.PI * progress ** 0.8);
    context.lineCap = 'round';
    for (const { angle, distance, speed, width } of streaks) {
      const from = distance + progress ** 1.5 * speed;
      const to = from + 0.01 + 0.24 * strength * from;
      const x = Math.cos(angle) * reach;
      const y = Math.sin(angle) * reach;
      context.globalAlpha = 0.7 * strength * Math.min(1, from * 2);
      context.strokeStyle = '#c7d2fe';
      context.lineWidth = width;
      context.beginPath();
      context.moveTo(innerWidth / 2 + x * from, innerHeight / 2 + y * from);
      context.lineTo(innerWidth / 2 + x * to, innerHeight / 2 + y * to);
      context.stroke();
    }
    context.globalAlpha = 1;
  };

  const draw = (now: number) => {
    frame = requestAnimationFrame(draw);
    const warp = (now - warpStart) / WARP_MS;
    if (warp >= 0 && warp < 1) {
      context.clearRect(0, 0, innerWidth, innerHeight);
      return drawWarp(warp);
    }
    if (now - lastFrame < FRAME_MS) return;
    lastFrame = now;
    context.clearRect(0, 0, innerWidth, innerHeight);
    context.fillStyle = '#fff';
    for (const star of stars) {
      context.globalAlpha = 0.12 + 0.68 * (0.5 + 0.5 * Math.sin((now / 1000) * star.speed + star.phase)) ** 2;
      context.beginPath();
      context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
    drawShootingStar(now);
  };

  const update = () => {
    cancelAnimationFrame(frame);
    context.clearRect(0, 0, innerWidth, innerHeight);
    if (!reducedMotion.matches) frame = requestAnimationFrame(draw);
  };

  onPage(() => {
    const link = document.querySelector<HTMLAnchorElement>('[data-warp]');
    link?.addEventListener('click', (event) => {
      // Leave "open in a new tab" clicks alone.
      if (reducedMotion.matches || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const page = document.documentElement;
      if ('warping' in page.dataset) return;
      page.dataset.warping = ''; // Cleared by the page change.
      streaks = Array.from({ length: 170 }, () => ({
        angle: Math.random() * Math.PI * 2,
        distance: 0.12 + Math.random() * 0.8,
        speed: 0.3 + Math.random() * 0.35,
        width: 0.8 + Math.random() * 0.9,
      }));
      warpStart = performance.now();
      setTimeout(() => navigate(link.href), WARP_PAGE_CHANGE_MS);
    });
  });

  resize();
  update();
  addEventListener('resize', resize);
  reducedMotion.addEventListener('change', update);
}
