import { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../services/soundEngine';
import { statsService } from '../services/statsService';

const STYLES = [
  { id: 'dots', icon: '●' },
  { id: 'lines', icon: '✦' },
  { id: 'shapes', icon: '◐' },
];

const TOYS = [
  { id: 'yarn', icon: '🧶' },
  { id: 'ball', icon: '🎾' },
  { id: 'butterfly', icon: '🦋' },
  { id: 'fish', icon: '🐟' },
  { id: 'bone', icon: '🦴' },
  { id: 'bubble', icon: '🫧' },
  { id: 'flower', icon: '🌸' },
  { id: 'heart', icon: '💗' },
];

const CAT_PALETTES = [
  ['#ff8fab', '#ff9ebb', '#ff7597', '#ffb3c6'],
  ['#c4b5fd', '#d8b4fe', '#a78bfa', '#e9d5ff'],
  ['#fda4af', '#fecdd3', '#fb7185', '#ffe4e6'],
  ['#99f6e4', '#5eead4', '#2dd4bf', '#ccfbf1'],
];

const DOG_PALETTES = [
  ['#e8a87c', '#f0ba92', '#c97e52', '#d99164'],
  ['#fcd34d', '#fde68a', '#d97706', '#f59e0b'],
  ['#d6b496', '#e6ccb2', '#b08968', '#ddb892'],
  ['#a8b5c9', '#cbd5e1', '#64748b', '#94a3b8'],
];

function createDotCloud(points, jitter = 1.6) {
  return points.map((p) => ({
    ...p,
    phase: Math.random() * Math.PI * 2,
    size: p.r || 2.8 + Math.random() * 2.5,
    jx: (Math.random() - 0.5) * jitter,
    jy: (Math.random() - 0.5) * jitter,
  }));
}

function sampleCircle(cx, cy, radius, count, slot) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const d = Math.sqrt(Math.random()) * radius;
    out.push({ x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d, slot });
  }
  return out;
}

function sampleEllipse(cx, cy, rx, ry, count, slot) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const d = Math.sqrt(Math.random());
    out.push({ x: cx + Math.cos(a) * rx * d, y: cy + Math.sin(a) * ry * d, slot });
  }
  return out;
}

function sampleTriangle(ax, ay, bx, by, cx, cy, count, slot) {
  const out = [];
  for (let i = 0; i < count; i++) {
    let r1 = Math.random();
    let r2 = Math.random();
    if (r1 + r2 > 1) { r1 = 1 - r1; r2 = 1 - r2; }
    out.push({
      x: ax + r1 * (bx - ax) + r2 * (cx - ax),
      y: ay + r1 * (by - ay) + r2 * (cy - ay),
      slot,
    });
  }
  return out;
}

const CAT_DOTS = createDotCloud([
  ...sampleEllipse(-10, 12, 34, 24, 90, 0),
  ...sampleCircle(22, -14, 24, 70, 1),
  ...sampleTriangle(6, -28, 12, -56, 26, -34, 20, 2),
  ...sampleTriangle(24, -30, 38, -56, 40, -24, 20, 2),
  ...sampleEllipse(-28, 34, 9, 10, 14, 3),
  ...sampleEllipse(8, 34, 9, 10, 14, 3),
]);

const DOG_DOTS = createDotCloud([
  ...sampleEllipse(-12, 14, 40, 27, 105, 0),
  ...sampleCircle(26, -12, 26, 78, 1),
  ...sampleEllipse(6, -2, 12, 24, 24, 2),
  ...sampleEllipse(38, 0, 11, 23, 24, 2),
  ...sampleEllipse(-34, 38, 10, 11, 14, 3),
  ...sampleEllipse(10, 38, 10, 11, 14, 3),
]);

function drawConstellation(ctx, nodes, edges, color, t) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.globalAlpha = 0.72;
  edges.forEach(([i, j]) => {
    const a = nodes[i];
    const b = nodes[j];
    if (!a || !b) return;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  });
  nodes.forEach((n, idx) => {
    const pulse = 1 + Math.sin(t * 4 + idx * 0.7) * 0.28;
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = n.c || color;
    ctx.beginPath();
    ctx.arc(n.x, n.y, (n.r || 3.4) * pulse, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function drawCat(ctx, pet, style, t, toy, scale) {
  const { x, y, facing, bounce, tailPhase, blink, palette } = pet;
  const speed = Math.hypot(pet.vx, pet.vy);
  const legSwing = Math.sin(t * 14 + pet.id) * Math.min(8, speed * 2.2);
  const tailWag = Math.sin(t * 4.5 + tailPhase) * 14;

  ctx.save();
  ctx.translate(x, y + bounce * scale);
  ctx.scale(facing * scale, scale);

  ctx.fillStyle = 'rgba(130, 75, 85, 0.11)';
  ctx.beginPath();
  ctx.ellipse(-4, 44 - bounce * 0.5, 42, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  if (style === 'dots') {
    for (let i = 0; i < 15; i++) {
      const f = i / 14;
      const tx = -42 - f * 32;
      const ty = 12 - Math.sin(f * Math.PI) * 32 + tailWag * f * 0.7;
      ctx.fillStyle = palette[2];
      ctx.beginPath();
      ctx.arc(tx, ty, 5.2 - f * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    CAT_DOTS.forEach((d) => {
      const breathe = Math.sin(t * 2.6 + d.phase) * 1.1;
      ctx.fillStyle = palette[d.slot];
      ctx.globalAlpha = 0.8 + Math.sin(t * 3 + d.phase) * 0.15;
      ctx.beginPath();
      ctx.arc(d.x + d.jx, d.y + d.jy + breathe, d.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  } else if (style === 'lines') {
    const nodes = [
      { x: -42, y: 12, r: 4 }, { x: -66, y: -12 + tailWag * 0.4, r: 3 },
      { x: -72, y: -38 + tailWag, r: 4.5, c: palette[2] },
      { x: -12, y: -8, r: 3.5 }, { x: 18, y: -2, r: 4 },
      { x: 6, y: -34, r: 3.5 }, { x: 12, y: -60, r: 4.5, c: palette[2] },
      { x: 24, y: -36, r: 3.5 }, { x: 38, y: -60, r: 4.5, c: palette[2] },
      { x: 44, y: -22, r: 4 }, { x: 34, y: 2, r: 4 },
      { x: -26, y: 38 - legSwing, r: 4 }, { x: 10, y: 38 + legSwing, r: 4 },
      { x: -12, y: 24, r: 3.5 },
    ];
    const edges = [
      [0, 1], [1, 2], [0, 3], [3, 4], [4, 5], [5, 6], [6, 7],
      [7, 8], [8, 9], [9, 10], [10, 4], [0, 11], [11, 13], [13, 12],
      [12, 4], [13, 3], [5, 7], [7, 9], [3, 10],
    ];
    drawConstellation(ctx, nodes, edges, palette[2], t);
  } else {
    ctx.strokeStyle = palette[0];
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-40, 14);
    ctx.quadraticCurveTo(-72, -6 + tailWag * 0.5, -62, -32 + tailWag);
    ctx.stroke();

    ctx.fillStyle = palette[3];
    ctx.beginPath();
    ctx.roundRect(-34, 24 - legSwing, 16, 20, 8);
    ctx.roundRect(2, 24 + legSwing, 16, 20, 8);
    ctx.fill();

    ctx.fillStyle = palette[0];
    ctx.beginPath();
    ctx.ellipse(-10, 12, 36, 25, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(4, -26); ctx.lineTo(12, -58); ctx.lineTo(28, -32); ctx.closePath();
    ctx.moveTo(22, -26); ctx.lineTo(38, -58); ctx.lineTo(44, -22); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = palette[3];
    ctx.beginPath();
    ctx.moveTo(9, -30); ctx.lineTo(13, -49); ctx.lineTo(23, -33); ctx.closePath();
    ctx.moveTo(26, -29); ctx.lineTo(36, -49); ctx.lineTo(40, -26); ctx.closePath();
    ctx.fill();

    ctx.fillStyle = palette[1];
    ctx.beginPath();
    ctx.arc(24, -14, 26, 0, Math.PI * 2);
    ctx.fill();
  }

  const eyeY = -16;
  ctx.fillStyle = '#3a2229';
  if (blink) {
    ctx.strokeStyle = '#3a2229';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(16, eyeY); ctx.quadraticCurveTo(20, eyeY + 3, 24, eyeY);
    ctx.moveTo(31, eyeY); ctx.quadraticCurveTo(35, eyeY + 3, 39, eyeY);
    ctx.stroke();
  } else {
    const look = toy ? Math.max(-2, Math.min(2, (toy.y - y) * 0.015)) : 0;
    ctx.beginPath();
    ctx.arc(20, eyeY + look, 3.8, 0, Math.PI * 2);
    ctx.arc(36, eyeY + look, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(21.2, eyeY - 1.3 + look, 1.3, 0, Math.PI * 2);
    ctx.arc(37.2, eyeY - 1.3 + look, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(255, 82, 120, 0.34)';
  ctx.beginPath();
  ctx.ellipse(15, -9, 5, 3, 0, 0, Math.PI * 2);
  ctx.ellipse(41, -9, 5, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = palette[2];
  ctx.beginPath();
  ctx.moveTo(29, -10); ctx.lineTo(35, -10); ctx.lineTo(32, -6); ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(58, 34, 41, 0.52)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(42, -10); ctx.lineTo(58, -14);
  ctx.moveTo(42, -7); ctx.lineTo(58, -6);
  ctx.moveTo(14, -10); ctx.lineTo(-2, -14);
  ctx.moveTo(14, -7); ctx.lineTo(-2, -6);
  ctx.stroke();

  ctx.restore();
}

function drawDog(ctx, pet, style, t, toy, scale) {
  const { x, y, facing, bounce, tailPhase, blink, palette } = pet;
  const speed = Math.hypot(pet.vx, pet.vy);
  const legSwing = Math.sin(t * 15 + 1.2 + pet.id) * Math.min(9, speed * 2.5);
  const tailWag = Math.sin(t * 11 + tailPhase) * (12 + speed * 4);

  ctx.save();
  ctx.translate(x, y + bounce * scale);
  ctx.scale(facing * scale, scale);

  ctx.fillStyle = 'rgba(120, 75, 45, 0.12)';
  ctx.beginPath();
  ctx.ellipse(-4, 48 - bounce * 0.5, 48, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  if (style === 'dots') {
    for (let i = 0; i < 12; i++) {
      const f = i / 11;
      const tx = -48 - f * 24;
      const ty = 4 - f * 18 + tailWag * f * 0.65;
      ctx.fillStyle = palette[2];
      ctx.beginPath();
      ctx.arc(tx, ty, 5.4 - f * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    DOG_DOTS.forEach((d) => {
      const breathe = Math.sin(t * 2.8 + d.phase) * 1.1;
      ctx.fillStyle = palette[d.slot];
      ctx.globalAlpha = 0.82 + Math.sin(t * 2.8 + d.phase) * 0.15;
      ctx.beginPath();
      ctx.arc(d.x + d.jx, d.y + d.jy + breathe, d.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  } else if (style === 'lines') {
    const nodes = [
      { x: -46, y: 10, r: 4 }, { x: -70, y: -16 + tailWag * 0.8, r: 4.5, c: palette[2] },
      { x: -12, y: -12, r: 3.5 }, { x: 20, y: -4, r: 4 },
      { x: 24, y: -36, r: 4 }, { x: 5, y: 18 + Math.sin(t * 9) * 3, r: 4, c: palette[2] },
      { x: 56, y: -8, r: 4.5, c: '#3a2621' }, { x: 40, y: 8, r: 3.5 },
      { x: -32, y: 42 - legSwing, r: 4 }, { x: 12, y: 42 + legSwing, r: 4 },
      { x: -12, y: 28, r: 3.5 },
    ];
    const edges = [
      [0, 1], [0, 2], [2, 3], [3, 4], [4, 5], [4, 6], [6, 7],
      [7, 3], [5, 3], [0, 8], [8, 10], [10, 9], [9, 3], [10, 2], [2, 4],
    ];
    drawConstellation(ctx, nodes, edges, palette[2], t);
  } else {
    ctx.strokeStyle = palette[2];
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-46, 8);
    ctx.quadraticCurveTo(-66, -12, -62, -24 + tailWag * 0.7);
    ctx.stroke();

    ctx.fillStyle = palette[3];
    ctx.beginPath();
    ctx.roundRect(-38, 26 - legSwing, 18, 22, 9);
    ctx.roundRect(4, 26 + legSwing, 18, 22, 9);
    ctx.fill();

    ctx.fillStyle = palette[0];
    ctx.beginPath();
    ctx.ellipse(-12, 14, 42, 28, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = palette[1];
    ctx.beginPath();
    ctx.arc(28, -12, 28, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff3ea';
    ctx.beginPath();
    ctx.ellipse(48, -5, 14, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    const earBounce = Math.sin(t * 10 + pet.id) * Math.min(5, speed * 1.4);
    ctx.fillStyle = palette[2];
    ctx.beginPath();
    ctx.ellipse(8, -2 + earBounce, 11, 24, 0.25, 0, Math.PI * 2);
    ctx.fill();
  }

  const eyeY = -16;
  ctx.fillStyle = '#362218';
  if (blink) {
    ctx.strokeStyle = '#362218';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(22, eyeY); ctx.quadraticCurveTo(26, eyeY + 3, 30, eyeY);
    ctx.moveTo(35, eyeY); ctx.quadraticCurveTo(39, eyeY + 3, 43, eyeY);
    ctx.stroke();
  } else {
    const look = toy ? Math.max(-2, Math.min(2, (toy.y - y) * 0.015)) : 0;
    ctx.beginPath();
    ctx.arc(26, eyeY + look, 4, 0, Math.PI * 2);
    ctx.arc(40, eyeY + look, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(27.2, eyeY - 1.3 + look, 1.4, 0, Math.PI * 2);
    ctx.arc(41.2, eyeY - 1.3 + look, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#362218';
  ctx.beginPath();
  ctx.ellipse(54, -8, 6.2, 4.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.arc(52.5, -9.5, 1.8, 0, Math.PI * 2);
  ctx.fill();

  if (speed > 1.2) {
    ctx.fillStyle = '#ff6b8b';
    ctx.beginPath();
    ctx.ellipse(48, 2, 4.2, 5.5, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function makePet(index, W, H) {
  const species = index % 2 === 0 ? 'cat' : 'dog';
  const palette = species === 'cat'
    ? CAT_PALETTES[Math.floor(index / 2) % CAT_PALETTES.length]
    : DOG_PALETTES[Math.floor(index / 2) % DOG_PALETTES.length];
  return {
    id: index,
    species,
    palette,
    x: W * (0.2 + Math.random() * 0.6),
    y: H * (0.25 + Math.random() * 0.45),
    vx: (Math.random() - 0.5) * 2,
    vy: (Math.random() - 0.5) * 2,
    facing: index % 2 === 0 ? 1 : -1,
    bounce: 0,
    tailPhase: Math.random() * Math.PI * 2,
    blink: false,
    blinkTimer: 1.5 + Math.random() * 3,
    angleOffset: (index * Math.PI * 2) / 6,
  };
}

export function ArtPlayfield() {
  const canvasRef = useRef(null);
  const [style, setStyle] = useState('dots');
  const [toyType, setToyType] = useState('butterfly');
  const [sizeScale, setSizeScale] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth < 640 ? 0.82 : 1.25
  );
  const [petCount, setPetCount] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth < 640 ? 2 : 4
  );

  const styleRef = useRef(style);
  const toyTypeRef = useRef(toyType);
  const sizeRef = useRef(sizeScale);
  const countRef = useRef(petCount);

  useEffect(() => { styleRef.current = style; }, [style]);
  useEffect(() => { toyTypeRef.current = toyType; }, [toyType]);
  useEffect(() => { sizeRef.current = sizeScale; }, [sizeScale]);
  useEffect(() => { countRef.current = petCount; }, [petCount]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let rafId;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const w0 = window.innerWidth;
    const h0 = window.innerHeight;
    const pets = Array.from({ length: 12 }, (_, i) => makePet(i, w0, h0));

    const toy = { x: w0 * 0.5, y: h0 * 0.45, vx: 2.2, vy: -1.3 };
    const particles = [];
    const pawPrints = [];
    let lastCuddle = 0;
    let lastPaw = 0;

    const spawnBurst = (x, y, emojis = ['💖', '✨', '🐾'], count = 6) => {
      for (let i = 0; i < count; i++) {
        particles.push({
          x, y,
          vx: (Math.random() - 0.5) * 4,
          vy: -1.8 - Math.random() * 3.2,
          life: 1,
          size: 16 + Math.random() * 14,
          emoji: emojis[Math.floor(Math.random() * emojis.length)],
        });
      }
    };

    const onPointerDown = (e) => {
      if (e.target.closest('button') || e.target.closest('input') || e.target.closest('.floating-tool-dock') || e.target.closest('.bottom-mode-dock') || e.target.closest('.minimal-hud')) {
        return;
      }
      toy.x = e.clientX;
      toy.y = e.clientY;
      toy.vx = (Math.random() - 0.5) * 3.2;
      toy.vy = -4.2;
      const activeToy = TOYS.find((t) => t.id === toyTypeRef.current) || TOYS[0];
      soundEngine.playBoop();
      spawnBurst(e.clientX, e.clientY, [activeToy.icon, '✨', '💗'], 6);
      statsService.track('boop', { species: 'both', petName: 'Squad' });
    };

    window.addEventListener('pointerdown', onPointerDown);
    let prevTime = performance.now();

    const animate = (now) => {
      const dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;
      const t = now * 0.001;
      const W = window.innerWidth;
      const H = window.innerHeight;
      const activeCount = Math.max(2, Math.min(12, countRef.current));
      const scale = sizeRef.current;

      ctx.clearRect(0, 0, W, H);

      // Toy motion
      if (toyTypeRef.current === 'butterfly' || toyTypeRef.current === 'bubble') {
        toy.vx += Math.sin(t * 2.3) * 0.16;
        toy.vy += Math.cos(t * 2.9) * 0.14;
        toy.vx *= 0.96;
        toy.vy *= 0.96;
      } else {
        toy.vx *= 0.985;
        toy.vy *= 0.985;
      }
      toy.x += toy.vx;
      toy.y += toy.vy;

      const pad = W < 640 ? 44 : 70;
      const bottomLimit = W < 640 ? H - 175 : H - 150;
      if (toy.x < pad) { toy.x = pad; toy.vx = Math.abs(toy.vx) * 0.9; }
      if (toy.x > W - pad) { toy.x = W - pad; toy.vx = -Math.abs(toy.vx) * 0.9; }
      if (toy.y < 76) { toy.y = 76; toy.vy = Math.abs(toy.vy) * 0.9; }
      if (toy.y > bottomLimit) { toy.y = bottomLimit; toy.vy = -Math.abs(toy.vy) * 0.85; }

      const activePets = pets.slice(0, activeCount);

      // Move pets
      activePets.forEach((pet, idx) => {
        const orbitR = (42 + (idx % 3) * 28) * Math.min(1.4, scale);
        const targetX = toy.x + Math.cos(t * 0.75 + pet.angleOffset + idx * 0.6) * orbitR;
        const targetY = toy.y + Math.sin(t * 0.75 + pet.angleOffset + idx * 0.6) * (orbitR * 0.65);
        const dx = targetX - pet.x;
        const dy = targetY - pet.y;
        const dist = Math.hypot(dx, dy) || 1;
        const maxSpd = pet.species === 'dog' ? 3.5 : 3.2;

        if (dist > 28) {
          pet.vx += (dx / dist) * maxSpd * 0.075;
          pet.vy += (dy / dist) * maxSpd * 0.075;
        }
        pet.vx *= 0.92;
        pet.vy *= 0.92;
        pet.x += pet.vx;
        pet.y += pet.vy;

        if (Math.abs(pet.vx) > 0.25) pet.facing = pet.vx > 0 ? 1 : -1;
        const spd = Math.hypot(pet.vx, pet.vy);
        pet.bounce = -Math.abs(Math.sin(t * (spd > 1 ? 11 : 3.2) + pet.id)) * (spd > 1 ? 9 : 3);

        pet.blinkTimer -= dt;
        if (pet.blinkTimer <= 0) {
          pet.blink = !pet.blink;
          pet.blinkTimer = pet.blink ? 0.14 : 2.2 + Math.random() * 2.5;
        }

        const td = Math.hypot(toy.x - pet.x, toy.y - pet.y);
        if (td < 58 * scale) {
          const ang = Math.atan2(toy.y - pet.y, toy.x - pet.x);
          toy.vx += Math.cos(ang) * 1.9 + (Math.random() - 0.5) * 1.2;
          toy.vy += Math.sin(ang) * 1.9 - 0.6;
        }
      });

      // Soft separation so pets play nicely without piling
      const minDist = 96 * scale;
      for (let i = 0; i < activePets.length; i++) {
        for (let j = i + 1; j < activePets.length; j++) {
          const a = activePets[i];
          const b = activePets[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d < minDist) {
            const push = (minDist - d) * 0.055;
            a.x -= (dx / d) * push;
            a.y -= (dy / d) * push;
            b.x += (dx / d) * push;
            b.y += (dy / d) * push;
            if (now - lastCuddle > 2800 && a.species !== b.species) {
              lastCuddle = now;
              spawnBurst((a.x + b.x) / 2, (a.y + b.y) / 2 - 24 * scale, ['💖', '💕', '✨'], 4);
            }
          }
        }
      }

      // Paw prints
      if (now - lastPaw > 320) {
        lastPaw = now;
        activePets.forEach((p) => {
          if (Math.hypot(p.vx, p.vy) > 1.3 && pawPrints.length < 40) {
            pawPrints.push({
              x: p.x,
              y: p.y + 38 * scale,
              life: 0.6,
              color: p.species === 'cat' ? 'rgba(255,117,151,0.24)' : 'rgba(201,126,82,0.22)',
            });
          }
        });
      }

      for (let i = pawPrints.length - 1; i >= 0; i--) {
        const p = pawPrints[i];
        p.life -= 0.01;
        if (p.life <= 0) { pawPrints.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
        ctx.arc(p.x - 3.5, p.y - 4.5, 2, 0, Math.PI * 2);
        ctx.arc(p.x, p.y - 6, 2, 0, Math.PI * 2);
        ctx.arc(p.x + 3.5, p.y - 4.5, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Friendship dashed thread between first cat & dog
      if (activePets.length >= 2) {
        const a = activePets[0];
        const b = activePets[1];
        if (Math.hypot(a.x - b.x, a.y - b.y) < 300 * scale) {
          ctx.save();
          ctx.strokeStyle = 'rgba(255, 107, 139, 0.25)';
          ctx.setLineDash([5, 7]);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y - 6 * scale);
          ctx.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 - 42 * scale, b.x, b.y - 6 * scale);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Sort by Y for cute depth layering
      activePets.slice().sort((a, b) => a.y - b.y).forEach((pet) => {
        if (pet.species === 'cat') drawCat(ctx, pet, styleRef.current, t, toy, scale);
        else drawDog(ctx, pet, styleRef.current, t, toy, scale);
      });

      // Toy
      const activeToy = TOYS.find((x) => x.id === toyTypeRef.current) || TOYS[0];
      ctx.save();
      ctx.translate(toy.x, toy.y);
      ctx.rotate(Math.sin(t * 4) * 0.18);
      ctx.font = `${Math.round(34 + scale * 8)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(activeToy.icon, 0, 0);
      ctx.restore();

      // Particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.04;
        p.life -= 0.017;
        if (p.life <= 0) { particles.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.font = `${p.size}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.emoji, p.x, p.y);
        ctx.restore();
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, []);

  return (
    <div className="playfield-root">
      <canvas ref={canvasRef} className="playfield-canvas" />

      <div className="floating-tool-dock">
        <div className="dock-row">
          {/* Style Switcher */}
          <div className="glass-cluster" role="group" aria-label="Style">
            {STYLES.map((s) => (
              <button
                key={s.id}
                className={`glyph-btn ${style === s.id ? 'active' : ''}`}
                onClick={() => setStyle(s.id)}
              >
                {s.icon}
              </button>
            ))}
          </div>

          {/* Size Dial */}
          <div className="glass-cluster dial-cluster" role="group" aria-label="Size">
            <span className="dial-icon">●</span>
            <input
              type="range"
              min="0.65"
              max="2.1"
              step="0.05"
              value={sizeScale}
              onChange={(e) => setSizeScale(Number(e.target.value))}
              className="mini-dial"
              aria-label="Pet size"
            />
            <span className="dial-icon large">●</span>
          </div>

          {/* Pet Count +/- */}
          <div className="glass-cluster count-cluster" role="group" aria-label="Count">
            <button
              className="glyph-btn small"
              onClick={() => setPetCount((c) => Math.max(2, c - 1))}
              aria-label="Fewer pets"
            >
              −
            </button>
            <span className="count-num">{petCount}</span>
            <button
              className="glyph-btn small"
              onClick={() => {
                setPetCount((c) => Math.min(12, c + 1));
                soundEngine.playHeart();
              }}
              aria-label="More pets"
            >
              +
            </button>
          </div>
        </div>

        {/* 8 Interactive Toys */}
        <div className="glass-cluster toys-cluster" role="group" aria-label="Toys">
          {TOYS.map((t) => (
            <button
              key={t.id}
              className={`glyph-btn ${toyType === t.id ? 'active' : ''}`}
              onClick={() => {
                setToyType(t.id);
                soundEngine.playBoop();
              }}
            >
              {t.icon}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
