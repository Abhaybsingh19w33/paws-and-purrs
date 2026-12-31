import { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw, Sparkles, Eye } from 'lucide-react';
import { fetchPet } from '../services/petService';
import { soundEngine } from '../services/soundEngine';
import { statsService } from '../services/statsService';

// Playful interactive Photo → Living Dots Mosaic!
// Swipe/move through a real cute cat or dog photo made of glowing sand dots
// that scatter and spring magically back into place.
export function PhotoMosaic() {
  const canvasRef = useRef(null);
  const dotsRef = useRef([]);
  const pointerRef = useRef({ x: -999, y: -999, active: false });
  const imgRef = useRef(null);

  const [pet, setPet] = useState(null);
  const [dotStep, setDotStep] = useState(11);
  const [peekPhoto, setPeekPhoto] = useState(false);

  const dotStepRef = useRef(dotStep);
  const peekRef = useRef(peekPhoto);
  useEffect(() => { dotStepRef.current = dotStep; }, [dotStep]);
  useEffect(() => { peekRef.current = peekPhoto; }, [peekPhoto]);

  const sampleImageToDots = useCallback((img) => {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const maxSize = Math.min(W * 0.88, H * 0.72, 680);
    const aspect = img.width / (img.height || 1);
    const drawW = aspect >= 1 ? maxSize : maxSize * aspect;
    const drawH = aspect >= 1 ? maxSize / aspect : maxSize;
    const offsetX = (W - drawW) / 2;
    const offsetY = (H - drawH) / 2 - 14;

    const off = document.createElement('canvas');
    off.width = Math.max(1, Math.floor(drawW));
    off.height = Math.max(1, Math.floor(drawH));
    const octx = off.getContext('2d');

    try {
      octx.drawImage(img, 0, 0, off.width, off.height);
      const data = octx.getImageData(0, 0, off.width, off.height).data;
      const step = dotStepRef.current;
      const dots = [];
      for (let y = 0; y < off.height; y += step) {
        for (let x = 0; x < off.width; x += step) {
          const i = (y * off.width + x) * 4;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          dots.push({
            tx: offsetX + x,
            ty: offsetY + y,
            x: offsetX + x + (Math.random() - 0.5) * 160,
            y: offsetY + y + (Math.random() - 0.5) * 160,
            vx: 0,
            vy: 0,
            r: step * 0.44,
            color: `rgb(${r},${g},${b})`,
          });
        }
      }
      dotsRef.current = dots;
    } catch {
      // Fallback pastel dots if CORS blocks pixel sampling
      const colors = ['#ff8fab', '#f0ba92', '#c4b5fd', '#99f6e4', '#fcd34d'];
      const dots = [];
      for (let i = 0; i < 650; i++) {
        const a = Math.random() * Math.PI * 2;
        const d = Math.sqrt(Math.random()) * (maxSize * 0.36);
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
      pointerRef.current.x = e.clientX;
      pointerRef.current.y = e.clientY;
      pointerRef.current.active = true;
    };
    const onLeave = () => { pointerRef.current.active = false; };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerleave', onLeave);

    const loop = () => {
      const W = window.innerWidth;
      const H = window.innerHeight;
      ctx.clearRect(0, 0, W, H);

      if (peekRef.current && imgRef.current) {
        const img = imgRef.current;
        const maxSize = Math.min(W * 0.88, H * 0.72, 680);
        const aspect = img.width / (img.height || 1);
        const dw = aspect >= 1 ? maxSize : maxSize * aspect;
        const dh = aspect >= 1 ? maxSize / aspect : maxSize;
        ctx.save();
        ctx.beginPath();
        ctx.roundRect((W - dw) / 2, (H - dh) / 2 - 14, dw, dh, 28);
        ctx.clip();
        ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2 - 14, dw, dh);
        ctx.restore();
      } else {
        const ptr = pointerRef.current;
        const dots = dotsRef.current;
        for (let i = 0; i < dots.length; i++) {
          const d = dots[i];
          if (ptr.active) {
            const dx = d.x - ptr.x;
            const dy = d.y - ptr.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < 8100 && distSq > 1) {
              const dist = Math.sqrt(distSq);
              const f = (90 - dist) / 90;
              d.vx += (dx / dist) * f * 5.2;
              d.vy += (dy / dist) * f * 5.2;
            }
          }
          d.vx += (d.tx - d.x) * 0.08;
          d.vy += (d.ty - d.y) * 0.08;
          d.vx *= 0.82;
          d.vy *= 0.82;
          d.x += d.vx;
          d.y += d.vy;

          ctx.fillStyle = d.color;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(loop);
    };
    loop();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerleave', onLeave);
    };
  }, [sampleImageToDots]);

  return (
    <div className="playfield-root">
      <canvas ref={canvasRef} className="playfield-canvas" />

      <div className="floating-tool-dock">
        <div className="glass-cluster dial-cluster" aria-label="Dot size">
          <span className="dial-icon">●</span>
          <input
            type="range"
            min="7"
            max="18"
            step="1"
            value={dotStep}
            onChange={(e) => setDotStep(Number(e.target.value))}
            className="mini-dial"
          />
          <span className="dial-icon large">●</span>
        </div>

        <div className="glass-cluster">
          <button className="glyph-btn" onClick={scatterAll} aria-label="Scatter">
            <Sparkles size={18} />
          </button>
          <button
            className={`glyph-btn ${peekPhoto ? 'active' : ''}`}
            onPointerDown={() => setPeekPhoto(true)}
            onPointerUp={() => setPeekPhoto(false)}
            onPointerLeave={() => setPeekPhoto(false)}
            onClick={() => setPeekPhoto((p) => !p)}
            aria-label="Peek photo"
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
