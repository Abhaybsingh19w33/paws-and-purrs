import { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../services/soundEngine';
import { statsService } from '../services/statsService';

const STYLES = [
  { id: 'dots', icon: '●', title: 'Dots' },
  { id: 'lines', icon: '✦', title: 'Lines' },
  { id: 'shapes', icon: '◐', title: 'Shapes' },
];

const TOYS = [
  { id: 'yarn', icon: '🧶' },
  { id: 'ball', icon: '🎾' },
  { id: 'butterfly', icon: '🦋' },
  { id: 'heart', icon: '💗' },
];

function createDotCloud(points, jitter = 1.6) {
  return points.map((p) => ({
    ...p,
    phase: Math.random() * Math.PI * 2,
    size: p.r || 2.8 + Math.random() * 2.6,
    jx: (Math.random() - 0.5) * jitter,
    jy: (Math.random() - 0.5) * jitter,
  }));
}

function sampleCircle(cx, cy, radius, count, color) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const d = Math.sqrt(Math.random()) * radius;
    out.push({ x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d, color });
  }
  return out;
}

function sampleEllipse(cx, cy, rx, ry, count, color) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const d = Math.sqrt(Math.random());
    out.push({ x: cx + Math.cos(a) * rx * d, y: cy + Math.sin(a) * ry * d, color });
  }
  return out;
}

function sampleTriangle(ax, ay, bx, by, cx, cy, count, color) {
  const out = [];
  for (let i = 0; i < count; i++) {
    let r1 = Math.random();
    let r2 = Math.random();
    if (r1 + r2 > 1) {
      r1 = 1 - r1;
      r2 = 1 - r2;
    }
    out.push({
      x: ax + r1 * (bx - ax) + r2 * (cx - ax),
      y: ay + r1 * (by - ay) + r2 * (cy - ay),
      color,
    });
  }
  return out;
}

const CAT_DOTS = createDotCloud([
  ...sampleEllipse(-10, 12, 34, 24, 95, '#ff8fab'),
  ...sampleCircle(22, -14, 24, 75, '#ff9ebb'),
  ...sampleTriangle(6, -28, 12, -56, 26, -34, 22, '#ff7597'),
  ...sampleTriangle(24, -30, 38, -56, 40, -24, 22, '#ff7597'),
  ...sampleEllipse(-28, 34, 9, 10, 16, '#ffb3c6'),
  ...sampleEllipse(8, 34, 9, 10, 16, '#ffb3c6'),
]);

const DOG_DOTS = createDotCloud([
  ...sampleEllipse(-12, 14, 40, 27, 115, '#e8a87c'),
  ...sampleCircle(26, -12, 26, 85, '#f0ba92'),
  ...sampleEllipse(6, -2, 12, 24, 28, '#c97e52'), // floppy ear back
  ...sampleEllipse(38, 0, 11, 23, 28, '#c97e52'), // floppy ear front
  ...sampleEllipse(46, -6, 12, 9, 20, '#fff0e6'), // snout
  ...sampleEllipse(-34, 38, 10, 11, 16, '#d99164'),
  ...sampleEllipse(10, 38, 10, 11, 16, '#d99164'),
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

function drawCat(ctx, pet, style, t, toy) {
  const { x, y, facing, bounce, tailPhase, blink } = pet;
  const speed = Math.hypot(pet.vx, pet.vy);
  const legSwing = Math.sin(t * 14) * Math.min(8, speed * 2.2);
  const tailWag = Math.sin(t * 4.5 + tailPhase) * 14;

  ctx.save();
  ctx.translate(x, y + bounce);
  ctx.scale(facing, 1);

  // Soft shadow on floor
  ctx.fillStyle = 'rgba(130, 75, 85, 0.12)';
  ctx.beginPath();
  ctx.ellipse(-4, 44 - bounce * 0.6, 42, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  if (style === 'dots') {
    // Graceful swaying tail dots
    for (let i = 0; i < 16; i++) {
      const f = i / 15;
      const tx = -42 - f * 32;
      const ty = 12 - Math.sin(f * Math.PI) * 32 + tailWag * f * 0.7;
      ctx.fillStyle = '#ff7597';
      ctx.beginPath();
      ctx.arc(tx, ty, 5.2 - f * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    CAT_DOTS.forEach((d) => {
      const breathe = Math.sin(t * 2.6 + d.phase) * 1.2;
      ctx.fillStyle = d.color;
      ctx.globalAlpha = 0.78 + Math.sin(t * 3 + d.phase) * 0.18;
      ctx.beginPath();
      ctx.arc(d.x + d.jx, d.y + d.jy + breathe, d.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  } else if (style === 'lines') {
    const nodes = [
      { x: -42, y: 12, r: 4 }, // 0 hip
      { x: -66, y: -12 + tailWag * 0.4, r: 3 }, // 1 tail mid
      { x: -72, y: -38 + tailWag, r: 4.5, c: '#ff4d7d' }, // 2 tail tip
      { x: -12, y: -8, r: 3.5 }, // 3 back
      { x: 18, y: -2, r: 4 }, // 4 shoulder
      { x: 6, y: -34, r: 3.5 }, // 5 ear L base
      { x: 12, y: -60, r: 4.5, c: '#ff4d7d' }, // 6 ear L tip
      { x: 24, y: -36, r: 3.5 }, // 7 head top
      { x: 38, y: -60, r: 4.5, c: '#ff4d7d' }, // 8 ear R tip
      { x: 44, y: -22, r: 4 }, // 9 cheek
      { x: 34, y: 2, r: 4 }, // 10 chin
      { x: -26, y: 38 - legSwing, r: 4 }, // 11 back paw
      { x: 10, y: 38 + legSwing, r: 4 }, // 12 front paw
      { x: -12, y: 24, r: 3.5 }, // 13 belly
    ];
    const edges = [
      [0, 1], [1, 2], [0, 3], [3, 4], [4, 5], [5, 6], [6, 7],
      [7, 8], [8, 9], [9, 10], [10, 4], [0, 11], [11, 13], [13, 12],
      [12, 4], [13, 3], [5, 7], [7, 9], [3, 10],
    ];
    drawConstellation(ctx, nodes, edges, '#ff6b91', t);
  } else {
    // Cozy Paper-Cut Shapes
    ctx.strokeStyle = '#ff8fab';
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-40, 14);
    ctx.quadraticCurveTo(-72, -6 + tailWag * 0.5, -62, -32 + tailWag);
    ctx.stroke();

    // Paws
    ctx.fillStyle = '#ffb3c6';
    ctx.beginPath();
    ctx.roundRect(-34, 24 - legSwing, 16, 20, 8);
    ctx.roundRect(2, 24 + legSwing, 16, 20, 8);
    ctx.fill();

    // Body
    ctx.fillStyle = '#ff8fab';
    ctx.beginPath();
    ctx.ellipse(-10, 12, 36, 25, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ears
    ctx.beginPath();
    ctx.moveTo(4, -26); ctx.lineTo(12, -58); ctx.lineTo(28, -32); ctx.closePath();
    ctx.moveTo(22, -26); ctx.lineTo(38, -58); ctx.lineTo(44, -22); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffc8dd';
    ctx.beginPath();
    ctx.moveTo(9, -30); ctx.lineTo(13, -49); ctx.lineTo(23, -33); ctx.closePath();
    ctx.moveTo(26, -29); ctx.lineTo(36, -49); ctx.lineTo(40, -26); ctx.closePath();
    ctx.fill();

    // Head
    ctx.fillStyle = '#ff9ebb';
    ctx.beginPath();
    ctx.arc(24, -14, 26, 0, Math.PI * 2);
    ctx.fill();
  }

  // Always draw cute expressive eyes, nose, whiskers so silhouette reads instantly!
  const eyeX = 32;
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

  // Rosy cheeks
  ctx.fillStyle = 'rgba(255, 82, 120, 0.35)';
  ctx.beginPath();
  ctx.ellipse(15, -9, 5, 3, 0, 0, Math.PI * 2);
  ctx.ellipse(41, -9, 5, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tiny nose + whiskers
  ctx.fillStyle = '#ff4d7d';
  ctx.beginPath();
  ctx.moveTo(eyeX - 3, -10);
  ctx.lineTo(eyeX + 3, -10);
  ctx.lineTo(eyeX, -6);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(58, 34, 41, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(42, -10); ctx.lineTo(58, -14);
  ctx.moveTo(42, -7); ctx.lineTo(58, -6);
  ctx.moveTo(14, -10); ctx.lineTo(-2, -14);
  ctx.moveTo(14, -7); ctx.lineTo(-2, -6);
  ctx.stroke();

  ctx.restore();
}

function drawDog(ctx, pet, style, t, toy) {
  const { x, y, facing, bounce, tailPhase, blink } = pet;
  const speed = Math.hypot(pet.vx, pet.vy);
  const legSwing = Math.sin(t * 15 + 1.2) * Math.min(9, speed * 2.5);
  const tailWag = Math.sin(t * 11 + tailPhase) * (12 + speed * 4);

  ctx.save();
  ctx.translate(x, y + bounce);
  ctx.scale(facing, 1);

  // Floor shadow
  ctx.fillStyle = 'rgba(120, 75, 45, 0.13)';
  ctx.beginPath();
  ctx.ellipse(-4, 48 - bounce * 0.6, 48, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  if (style === 'dots') {
    for (let i = 0; i < 12; i++) {
      const f = i / 11;
      const tx = -48 - f * 24;
      const ty = 4 - f * 18 + tailWag * f * 0.65;
      ctx.fillStyle = '#c97e52';
      ctx.beginPath();
      ctx.arc(tx, ty, 5.4 - f * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    DOG_DOTS.forEach((d) => {
      const breathe = Math.sin(t * 2.8 + d.phase) * 1.2;
      ctx.fillStyle = d.color;
      ctx.globalAlpha = 0.8 + Math.sin(t * 2.8 + d.phase) * 0.16;
      ctx.beginPath();
      ctx.arc(d.x + d.jx, d.y + d.jy + breathe, d.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  } else if (style === 'lines') {
    const nodes = [
      { x: -46, y: 10, r: 4 }, // 0 hip
      { x: -70, y: -16 + tailWag * 0.8, r: 4.5, c: '#c97e52' }, // 1 tail tip
      { x: -12, y: -12, r: 3.5 }, // 2 back
      { x: 20, y: -4, r: 4 }, // 3 neck
      { x: 24, y: -36, r: 4 }, // 4 head top
      { x: 5, y: 18 + Math.sin(t * 9) * 3, r: 4, c: '#c97e52' }, // 5 floppy ear
      { x: 56, y: -8, r: 4.5, c: '#3a2621' }, // 6 nose
      { x: 40, y: 8, r: 3.5 }, // 7 jaw
      { x: -32, y: 42 - legSwing, r: 4 }, // 8 back paw
      { x: 12, y: 42 + legSwing, r: 4 }, // 9 front paw
      { x: -12, y: 28, r: 3.5 }, // 10 belly
    ];
    const edges = [
      [0, 1], [0, 2], [2, 3], [3, 4], [4, 5], [4, 6], [6, 7],
      [7, 3], [5, 3], [0, 8], [8, 10], [10, 9], [9, 3], [10, 2], [2, 4],
    ];
    drawConstellation(ctx, nodes, edges, '#d98a5f', t);
  } else {
    // Cozy Paper-Cut Shapes
    ctx.strokeStyle = '#c97e52';
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-46, 8);
    ctx.quadraticCurveTo(-66, -12, -62, -24 + tailWag * 0.7);
    ctx.stroke();

    // Paws
    ctx.fillStyle = '#d99164';
    ctx.beginPath();
    ctx.roundRect(-38, 26 - legSwing, 18, 22, 9);
    ctx.roundRect(4, 26 + legSwing, 18, 22, 9);
    ctx.fill();

    // Body
    ctx.fillStyle = '#e8a87c';
    ctx.beginPath();
    ctx.ellipse(-12, 14, 42, 28, 0, 0, Math.PI * 2);
    ctx.fill();

    // Head
    ctx.fillStyle = '#f0ba92';
    ctx.beginPath();
    ctx.arc(28, -12, 28, 0, Math.PI * 2);
    ctx.fill();

    // Snout
    ctx.fillStyle = '#fff0e6';
    ctx.beginPath();
    ctx.ellipse(48, -5, 14, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Floppy Ears
    const earBounce = Math.sin(t * 10) * Math.min(5, speed * 1.4);
    ctx.fillStyle = '#c97e52';
    ctx.beginPath();
    ctx.ellipse(8, -2 + earBounce, 11, 24, 0.25, 0, Math.PI * 2);
    ctx.fill();
  }

  // Eyes & happy snout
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

  // Big boopable dog nose
  ctx.fillStyle = '#362218';
  ctx.beginPath();
  ctx.ellipse(54, -8, 6.2, 4.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.arc(52.5, -9.5, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // Happy tiny tongue when moving
  if (speed > 1.2) {
    ctx.fillStyle = '#ff6b8b';
    ctx.beginPath();
    ctx.ellipse(48, 2, 4.2, 5.5, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function ArtPlayfield() {
  const canvasRef = useRef(null);
  const [style, setStyle] = useState('dots');
  const [toyType, setToyType] = useState('yarn');
  const styleRef = useRef(style);
  const toyTypeRef = useRef(toyType);

  useEffect(() => { styleRef.current = style; }, [style]);
  useEffect(() => { toyTypeRef.current = toyType; }, [toyType]);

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

    const cat = {
      x: w0 * 0.34, y: h0 * 0.56, vx: 0, vy: 0, facing: 1,
      bounce: 0, tailPhase: 0, blink: false, blinkTimer: 2,
    };
    const dog = {
      x: w0 * 0.66, y: h0 * 0.56, vx: 0, vy: 0, facing: -1,
      bounce: 0, tailPhase: 1.5, blink: false, blinkTimer: 3.1,
    };

    const toy = {
      x: w0 * 0.5, y: h0 * 0.45, vx: 2.2, vy: -1.4,
      icon: '🧶',
    };

    const particles = [];
    const pawPrints = [];
    const pointer = { active: false, x: w0 * 0.5, y: h0 * 0.5 };
    let lastCuddle = 0;
    let lastPaw = 0;

    const spawnBurst = (x, y, emojis = ['💖', '✨', '🐾'], count = 7) => {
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

    const onPointerMove = (e) => {
      pointer.active = true;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    };

    const onPointerDown = (e) => {
      if (e.target.closest('button')) return;
      toy.x = e.clientX;
      toy.y = e.clientY;
      toy.vx = (Math.random() - 0.5) * 3;
      toy.vy = -4.2;
      const activeToy = TOYS.find((t) => t.id === toyTypeRef.current) || TOYS[0];
      toy.icon = activeToy.icon;
      soundEngine.playBoop();
      spawnBurst(e.clientX, e.clientY, [toy.icon, '✨', '💗'], 6);
      statsService.track('boop', { species: 'both', petName: 'Cat & Dog' });
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerdown', onPointerDown);

    let prevTime = performance.now();

    const animate = (now) => {
      const dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;
      const t = now * 0.001;
      const W = window.innerWidth;
      const H = window.innerHeight;

      ctx.clearRect(0, 0, W, H);

      // Update toy physics
      const activeToy = TOYS.find((x) => x.id === toyTypeRef.current) || TOYS[0];
      toy.icon = activeToy.icon;

      if (toyTypeRef.current === 'butterfly') {
        toy.vx += Math.sin(t * 2.4) * 0.16;
        toy.vy += Math.cos(t * 3.1) * 0.14;
        toy.vx *= 0.96;
        toy.vy *= 0.96;
      } else {
        toy.vx *= 0.985;
        toy.vy *= 0.985;
      }

      toy.x += toy.vx;
      toy.y += toy.vy;

      const pad = 70;
      if (toy.x < pad) { toy.x = pad; toy.vx = Math.abs(toy.vx) * 0.9; }
      if (toy.x > W - pad) { toy.x = W - pad; toy.vx = -Math.abs(toy.vx) * 0.9; }
      if (toy.y < 90) { toy.y = 90; toy.vy = Math.abs(toy.vy) * 0.9; }
      if (toy.y > H - 110) { toy.y = H - 110; toy.vy = -Math.abs(toy.vy) * 0.85; }

      // Guide cat & dog playfully around toy (and subtly notice pointer)
      const updatePet = (pet, speedMax, offsetAngle) => {
        const targetX = toy.x + Math.cos(t * 0.8 + offsetAngle) * 34;
        const targetY = toy.y + Math.sin(t * 0.8 + offsetAngle) * 24;
        const dx = targetX - pet.x;
        const dy = targetY - pet.y;
        const dist = Math.hypot(dx, dy) || 1;

        if (dist > 34) {
          pet.vx += (dx / dist) * speedMax * 0.08;
          pet.vy += (dy / dist) * speedMax * 0.08;
        }
        pet.vx *= 0.92;
        pet.vy *= 0.92;
        pet.x += pet.vx;
        pet.y += pet.vy;

        if (Math.abs(pet.vx) > 0.25) pet.facing = pet.vx > 0 ? 1 : -1;
        const spd = Math.hypot(pet.vx, pet.vy);
        pet.bounce = -Math.abs(Math.sin(t * (spd > 1 ? 11 : 3.2) + offsetAngle)) * (spd > 1 ? 10 : 3);

        // Blinking
        pet.blinkTimer -= dt;
        if (pet.blinkTimer <= 0) {
          pet.blink = !pet.blink;
          pet.blinkTimer = pet.blink ? 0.14 : 2.2 + Math.random() * 2.5;
        }

        // Bat the toy when close!
        const td = Math.hypot(toy.x - pet.x, toy.y - pet.y);
        if (td < 62) {
          const ang = Math.atan2(toy.y - pet.y, toy.x - pet.x);
          toy.vx += Math.cos(ang) * 2.6 + (Math.random() - 0.5) * 1.4;
          toy.vy += Math.sin(ang) * 2.6 - 0.8;
        }
      };

      updatePet(cat, 3.3, 0);
      updatePet(dog, 3.6, Math.PI);

      // Keep them from overlapping completely & trigger Cuddle Heart Burst!
      const cdx = dog.x - cat.x;
      const cdy = dog.y - cat.y;
      const cdist = Math.hypot(cdx, cdy) || 1;
      if (cdist < 118) {
        const push = (118 - cdist) * 0.06;
        cat.x -= (cdx / cdist) * push;
        cat.y -= (cdy / cdist) * push;
        dog.x += (cdx / cdist) * push;
        dog.y += (cdy / cdist) * push;

        if (now - lastCuddle > 2600) {
          lastCuddle = now;
          spawnBurst((cat.x + dog.x) / 2, (cat.y + dog.y) / 2 - 28, ['💖', '💕', '✨'], 5);
        }
      }

      // Soft trailing paw prints
      if (now - lastPaw > 260) {
        lastPaw = now;
        if (Math.hypot(cat.vx, cat.vy) > 1.2) {
          pawPrints.push({ x: cat.x, y: cat.y + 38, life: 0.7, color: 'rgba(255, 117, 151, 0.28)' });
        }
        if (Math.hypot(dog.vx, dog.vy) > 1.2) {
          pawPrints.push({ x: dog.x, y: dog.y + 42, life: 0.7, color: 'rgba(201, 126, 82, 0.25)' });
        }
      }

      // Draw paw prints
      for (let i = pawPrints.length - 1; i >= 0; i--) {
        const p = pawPrints[i];
        p.life -= 0.009;
        if (p.life <= 0) { pawPrints.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
        ctx.arc(p.x - 4, p.y - 5, 2.2, 0, Math.PI * 2);
        ctx.arc(p.x, p.y - 7, 2.2, 0, Math.PI * 2);
        ctx.arc(p.x + 4, p.y - 5, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Delicate thread connecting cat & dog when close (cute friendship bond!)
      if (cdist < 260) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 107, 139, 0.28)';
        ctx.setLineDash([5, 7]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cat.x, cat.y - 8);
        ctx.quadraticCurveTo((cat.x + dog.x) / 2, (cat.y + dog.y) / 2 - 42, dog.x, dog.y - 8);
        ctx.stroke();
        ctx.restore();
      }

      // Draw Cat & Dog
      drawCat(ctx, cat, styleRef.current, t, toy);
      drawDog(ctx, dog, styleRef.current, t, toy);

      // Draw Toy
      ctx.save();
      ctx.translate(toy.x, toy.y);
      ctx.rotate(Math.sin(t * 4) * 0.18);
      ctx.font = '36px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(toy.icon, 0, 0);
      ctx.restore();

      // Draw Floating Hearts & Sparkles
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
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, []);

  return (
    <div className="playfield-root">
      <canvas ref={canvasRef} className="playfield-canvas" />

      <div className="floating-tool-dock">
        <div className="glass-cluster" role="group" aria-label="Art style">
          {STYLES.map((s) => (
            <button
              key={s.id}
              className={`glyph-btn ${style === s.id ? 'active' : ''}`}
              onClick={() => setStyle(s.id)}
              title={s.title}
            >
              {s.icon}
            </button>
          ))}
        </div>

        <div className="glass-cluster" role="group" aria-label="Toys">
          {TOYS.map((t) => (
            <button
              key={t.id}
              className={`glyph-btn ${toyType === t.id ? 'active' : ''}`}
              onClick={() => {
                setToyType(t.id);
                soundEngine.playBoop();
              }}
              title={t.id}
            >
              {t.icon}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
