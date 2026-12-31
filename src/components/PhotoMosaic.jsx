import { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw, Sparkles, Eye } from 'lucide-react';
import { fetchPet } from '../services/petService';
import { soundEngine } from '../services/soundEngine';
import { statsService } from '../services/statsService';

const SHAPES = [
  { id: 'dot', icon: '●' },
  { id: 'tile', icon: '■' },
  { id: 'heart', icon: '♥' },
  { id: 'diamond', icon: '◆' },
];

function drawMiniHeart(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y + r * 0.45);
  ctx.bezierCurveTo(x - r, y - r * 0.2, x - r * 0.6, y - r * 1.1, x, y - r * 0.35);
  ctx.bezierCurveTo(x + r * 0.6, y - r * 1.1, x + r, y - r * 0.2, x, y + r * 0.45);
  ctx.fill();
}

// Playful interactive Photo → Living Art Mosaic!
// Swipe/move through a real cute cat or dog photo made of dots, tiles, hearts, or diamonds
// that scatter and spring magically back into place.
export function PhotoMosaic() {
  const canvasRef = useRef(null);
  const dotsRef = useRef([]);
  const pointerRef = useRef({ x: -999, y: -999, active: false });
  const imgRef = useRef(null);
  const boundsRef = useRef({ x: 0, y: 0, w: 0, h: 0 });

  const [pet, setPet] = useState(null);
  const [dotStep, setDotStep] = useState(7);
  const [shape, setShape] = useState('dot');
  const [ghost, setGhost] = useState(true);
  const [peekPhoto, setPeekPhoto] = useState(false);

  const dotStepRef = useRef(dotStep);
  const shapeRef = useRef(shape);
  const ghostRef = useRef(ghost);
  const peekRef = useRef(peekPhoto);
  useEffect(() => { dotStepRef.current = dotStep; }, [dotStep]);
  useEffect(() => { shapeRef.current = shape; }, [shape]);
  useEffect(() => { ghostRef.current = ghost; }, [ghost]);
  useEffect(() => { peekRef.current = peekPhoto; }, [peekPhoto]);

  const sampleImageToDots = useCallback((img) => {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const isMobile = W < 640;
    const maxW = isMobile ? W - 24 : W * 0.92;
    const maxH = isMobile ? Math.max(220, H - 230) : H * 0.78;
    const aspect = img.width / (img.height || 1);
    let drawW = maxW;
    let drawH = drawW / aspect;
    if (drawH > maxH) {
      drawH = maxH;
      drawW = drawH * aspect;
    }
    const offsetX = (W - drawW) / 2;
    const offsetY = isMobile ? 64 + (maxH - drawH) / 2 : (H - drawH) / 2 - 20;
    boundsRef.current = { x: offsetX, y: offsetY, w: drawW, h: drawH };

    const off = document.createElement('canvas');
    off.width = Math.max(1, Math.floor(drawW));
    off.height = Math.max(1, Math.floor(drawH));
    const octx = off.getContext('2d');

    try {
      octx.drawImage(img, 0, 0, off.width, off.height);
      const data = octx.getImageData(0, 0, off.width, off.height).data;
      // Keep particle count silky smooth even on huge 4K monitors
      const minStep = Math.max(dotStepRef.current, Math.ceil(Math.sqrt((off.width * off.height) / 5200)));
      const step = minStep;
      const dots = [];
      for (let y = 0; y < off.height; y += step) {
        for (let x = 0; x < off.width; x += step) {
          const i = (y * off.width + x) * 4;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          dots.push({
            tx: offsetX + x + step * 0.5,
            ty: offsetY + y + step * 0.5,
            x: offsetX + x + (Math.random() - 0.5) * 140,
            y: offsetY + y + (Math.random() - 0.5) * 140,
            vx: 0,
            vy: 0,
            r: step * 0.48,
            color: `rgb(${r},${g},${b})`,
          });
        }
      }
      dotsRef.current = dots;
    } catch {
      const colors = ['#ff8fab', '#f0ba92', '#c4b5fd', '#99f6e4', '#fcd34d'];
      const dots = [];
      for (let i = 0; i < 650; i++) {
        const a = Math.random() * Math.PI * 2;
        const d = Math.sqrt(Math.random()) * (Math.min(drawW, drawH) * 0.36);
        dots.push({
          tx: W / 2 + Math.cos(a) * d,
          ty: H / 2 + Math.sin(a) * d,
          x: W / 2 + (Math.random() - 0.5) * 260,
          y: H / 2 + (Math.random() - 0.5) * 260,
          vx: 0,
          vy: 0,
          r: 4 + Math.random() * 4,
          color: colors[i % colors.length],
        });
      }
      dotsRef.current = dots;
    }
  }, []);

  const loadNewPet = useCallback(async () => {
    const next = await fetchPet('both');
    setPet(next);
    setPeekPhoto(false);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imgRef.current = img;
      sampleImageToDots(img);
    };
    img.src = next.url;
    soundEngine.playBoop();
    statsService.track('mystery', { species: next.species, petName: next.name });
  }, [sampleImageToDots]);

  useEffect(() => {
    loadNewPet();
  }, [loadNewPet]);

  // Re-sample when dot size dial moves
  useEffect(() => {
    if (imgRef.current) sampleImageToDots(imgRef.current);
  }, [dotStep, sampleImageToDots]);

  const scatterAll = () => {
    soundEngine.playCelebration();
    dotsRef.current.forEach((d) => {
      const ang = Math.random() * Math.PI * 2;
      const force = 10 + Math.random() * 18;
      d.vx += Math.cos(ang) * force;
      d.vy += Math.sin(ang) * force;
    });
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let rafId;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (imgRef.current) sampleImageToDots(imgRef.current);
    };
    resize();
    window.addEventListener('resize', resize);

    const onMove = (e) => {
      if (e.target.closest('button') || e.target.closest('input')) return;
      pointerRef.current.x = e.clientX;
      pointerRef.current.y = e.clientY;
      pointerRef.current.active = true;
    };
    const onEnd = () => {
      pointerRef.current.active = false;
      pointerRef.current.x = -999;
      pointerRef.current.y = -999;
    };
    canvas.addEventListener('pointerdown', onMove);
    canvas.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
    window.addEventListener('pointerleave', onEnd);

    const loop = () => {
      const W = window.innerWidth;
      const H = window.innerHeight;
      ctx.clearRect(0, 0, W, H);

      const b = boundsRef.current;
      if (imgRef.current && (peekRef.current || ghostRef.current)) {
        ctx.save();
        ctx.globalAlpha = peekRef.current ? 1 : 0.34;
        ctx.beginPath();
        ctx.roundRect(b.x, b.y, b.w, b.h, 24);
        ctx.clip();
        ctx.drawImage(imgRef.current, b.x, b.y, b.w, b.h);
        ctx.restore();
      }

      if (!peekRef.current) {
        const ptr = pointerRef.current;
        const dots = dotsRef.current;
        const activeShape = shapeRef.current;
        for (let i = 0; i < dots.length; i++) {
          const d = dots[i];
          if (ptr.active) {
            const dx = d.x - ptr.x;
            const dy = d.y - ptr.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < 9000 && distSq > 1) {
              const dist = Math.sqrt(distSq);
              const f = (95 - dist) / 95;
              d.vx += (dx / dist) * f * 5.8;
              d.vy += (dy / dist) * f * 5.8;
            }
          }
          d.vx += (d.tx - d.x) * 0.09;
          d.vy += (d.ty - d.y) * 0.09;
          d.vx *= 0.82;
          d.vy *= 0.82;
          d.x += d.vx;
          d.y += d.vy;

          ctx.fillStyle = d.color;
          if (activeShape === 'dot') {
            ctx.beginPath();
            ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
            ctx.fill();
          } else if (activeShape === 'tile') {
            ctx.fillRect(d.x - d.r, d.y - d.r, d.r * 1.9, d.r * 1.9);
          } else if (activeShape === 'heart') {
            drawMiniHeart(ctx, d.x, d.y, d.r * 1.35);
          } else {
            ctx.beginPath();
            ctx.moveTo(d.x, d.y - d.r * 1.15);
            ctx.lineTo(d.x + d.r * 1.1, d.y);
            ctx.lineTo(d.x, d.y + d.r * 1.15);
            ctx.lineTo(d.x - d.r * 1.1, d.y);
            ctx.closePath();
            ctx.fill();
          }
        }
      }

      rafId = requestAnimationFrame(loop);
    };
    loop();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointerdown', onMove);
      canvas.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onEnd);
      window.removeEventListener('pointercancel', onEnd);
      window.removeEventListener('pointerleave', onEnd);
    };
  }, [sampleImageToDots]);

  return (
    <div className="playfield-root">
      <canvas ref={canvasRef} className="playfield-canvas" />

      <div className="floating-tool-dock">
        <div className="glass-cluster" role="group" aria-label="Shape">
          {SHAPES.map((s) => (
            <button
              key={s.id}
              className={`glyph-btn ${shape === s.id ? 'active' : ''}`}
              onClick={() => setShape(s.id)}
              title={s.id}
            >
              {s.icon}
            </button>
          ))}
        </div>

        <div className="glass-cluster dial-cluster" aria-label="Dot size">
          <span className="dial-icon">●</span>
          <input
            type="range"
            min="4"
            max="16"
            step="1"
            value={dotStep}
            onChange={(e) => setDotStep(Number(e.target.value))}
            className="mini-dial"
          />
          <span className="dial-icon large">●</span>
        </div>

        <div className="glass-cluster">
          <button
            className={`glyph-btn ${ghost ? 'active' : ''}`}
            onClick={() => setGhost((g) => !g)}
            title="Soft hint"
          >
            ◐
          </button>
          <button className="glyph-btn" onClick={scatterAll} aria-label="Scatter">
            <Sparkles size={18} />
          </button>
          <button
            className={`glyph-btn ${peekPhoto ? 'active' : ''}`}
            onClick={() => setPeekPhoto((p) => !p)}
            aria-label="Peek photo"
            title="Toggle photo"
          >
            <Eye size={18} />
          </button>
          <button className="glyph-btn" onClick={loadNewPet} aria-label="Next" disabled={!pet}>
            <RefreshCw size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
