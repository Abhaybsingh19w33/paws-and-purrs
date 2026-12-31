import { useEffect, useRef, useState } from 'react';
import { Heart, RefreshCw, Sparkles, Bookmark, ImageDown } from 'lucide-react';
import { soundEngine } from '../services/soundEngine';
import { statsService } from '../services/statsService';
import { REACTION_POPS } from '../services/petService';
import { downloadPetPostcard } from '../utils/postcard';

const PET_PARTICLES = ['💖', '🐾', '✨', '🌸', '💕', '🥺'];
const TREAT_PARTICLES = ['🐟', '🦴', '🍪', '✨', '💛', '🍓'];

export function PetStage({ pet, loading, onNext, isFavorite, onToggleFavorite, onNotify, compact = false }) {
  const canvasRef = useRef(null);
  const particlesRef = useRef([]);
  const isPointerDownRef = useRef(false);
  const lastPetTrackRef = useRef(0);
  const comboTimerRef = useRef(null);

  const [calmMeter, setCalmMeter] = useState(20);
  const [combo, setCombo] = useState(0);
  const [popWord, setPopWord] = useState(null);
  const [showThought, setShowThought] = useState(true);
  const [booped, setBooped] = useState(false);

  useEffect(() => {
    setCalmMeter(20);
    setCombo(0);
    setPopWord(null);
    setShowThought(true);
  }, [pet?.id]);

  // Particle loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let rafId;

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      if (!rect) return;
      canvas.width = rect.width;
      canvas.height = rect.height;
    };
    resize();
    window.addEventListener('resize', resize);

    const loop = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particlesRef.current = particlesRef.current.filter((p) => p.life > 0);
      particlesRef.current.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.life -= 0.017;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.font = `${p.size}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.emoji, p.x, p.y);
        ctx.restore();
      });
      rafId = requestAnimationFrame(loop);
    };
    loop();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const spawnParticles = (x, y, pool, count = 5) => {
    for (let i = 0; i < count; i++) {
      particlesRef.current.push({
        x: x + (Math.random() - 0.5) * 32,
        y: y + (Math.random() - 0.5) * 20,
        vx: (Math.random() - 0.5) * 3.2,
        vy: -2 - Math.random() * 3,
        gravity: 0.045,
        life: 0.9 + Math.random() * 0.45,
        size: 20 + Math.random() * 14,
        emoji: pool[Math.floor(Math.random() * pool.length)],
      });
    }
  };

  const triggerPopWord = (x, y, word) => {
    const label = word || REACTION_POPS[Math.floor(Math.random() * REACTION_POPS.length)];
    setPopWord({ text: label, x, y, key: Date.now() + Math.random() });
  };

  const bumpComboAndMeter = (amount) => {
    setCombo((c) => c + 1);
    if (comboTimerRef.current) clearTimeout(comboTimerRef.current);
    comboTimerRef.current = setTimeout(() => setCombo(0), 2200);

    setCalmMeter((prev) => {
      const next = Math.min(100, prev + amount);
      if (next >= 100 && prev < 100) {
        soundEngine.playCelebration();
        statsService.track('purrUnlock', { species: pet?.species, petName: pet?.name });
        const canvas = canvasRef.current;
        if (canvas) {
          spawnParticles(canvas.width / 2, canvas.height / 2, ['💖', '✨', '👑', '🎉', '🌸', '🐾'], 28);
        }
        onNotify?.(
          pet?.species === 'cat'
            ? `${pet.name} is purring like a tiny motorboat! 💖`
            : `${pet.name} unlocked turbo happy zoomies! 🐶`
        );
      }
      return next;
    });
  };

  const handleClickBoop = (e) => {
    if (!pet || loading) return;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    setBooped(false);
    requestAnimationFrame(() => setBooped(true));
    soundEngine.playBoop();
    spawnParticles(x, y, PET_PARTICLES, 8);
    triggerPopWord(x, y);
    statsService.track('boop', { species: pet.species, petName: pet.name });
    bumpComboAndMeter(14);
  };

  const handlePointerPet = (e) => {
    if (!pet || loading) return;
    if (!isPointerDownRef.current && e.pointerType === 'touch') return;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (Math.random() < 0.42) {
      spawnParticles(x, y, PET_PARTICLES, 1);
    }
    const now = Date.now();
    if (now - lastPetTrackRef.current > 480) {
      lastPetTrackRef.current = now;
      soundEngine.playPetPulse();
      statsService.track('pet', { species: pet.species, petName: pet.name });
      bumpComboAndMeter(8);
    }
  };

  const handleTreat = () => {
    if (!pet) return;
    soundEngine.playTreat();
    statsService.track('treat', { species: pet.species, petName: pet.name });
    const canvas = canvasRef.current;
    if (canvas) {
      spawnParticles(canvas.width / 2, canvas.height * 0.4, TREAT_PARTICLES, 12);
      triggerPopWord(canvas.width / 2, canvas.height * 0.35, 'nom nom nom! 😋');
    }
    bumpComboAndMeter(20);
  };

  const handleHeart = () => {
    if (!pet) return;
    soundEngine.playHeart();
    statsService.track('heart', { species: pet.species, petName: pet.name });
    const canvas = canvasRef.current;
    if (canvas) {
      spawnParticles(canvas.width / 2, canvas.height * 0.5, ['❤️', '💖', '🥺', '✨'], 12);
      triggerPopWord(canvas.width / 2, canvas.height * 0.4, 'owwwww! 💕');
    }
    bumpComboAndMeter(16);
  };

  const handlePostcard = async () => {
    if (!pet) return;
    statsService.track('postcard', { species: pet.species, petName: pet.name });
    const ok = await downloadPetPostcard(pet);
    onNotify?.(ok ? `Saved ${pet.name}'s postcard! Share it with friends 💌` : 'Screenshot this cutie to share! 💕');
  };

  return (
    <div className={compact ? '' : 'stage-card'}>
      <div
        className={`photo-viewport ${booped ? 'is-booped' : ''}`}
        onClick={handleClickBoop}
        onPointerDown={() => { isPointerDownRef.current = true; }}
        onPointerMove={handlePointerPet}
        onPointerUp={() => { isPointerDownRef.current = false; }}
        onPointerLeave={() => { isPointerDownRef.current = false; }}
        role="button"
        tabIndex={0}
        aria-label={pet ? `Tap to boop ${pet.name}` : 'Loading cutie'}
      >
        {loading && <div className="pet-skeleton">🐾</div>}
        {pet && <img src={pet.url} alt={`${pet.name} — ${pet.breed}`} draggable={false} />}
        <canvas ref={canvasRef} className="pet-overlay-canvas" />

        {pet && (
          <div className="photo-badge" style={{ background: pet.rarity?.color || 'rgba(40,25,20,0.65)' }}>
            <span>{pet.rarity?.badge || '✨'}</span>
            <span>{pet.rarity?.label || 'Cozy Loaf'}</span>
          </div>
        )}

        {combo >= 2 && (
          <div className="combo-badge">
            🔥 {combo}x Love Combo!
          </div>
        )}

        {popWord && (
          <div
            key={popWord.key}
            className="pop-word"
            style={{
              left: `${Math.min(Math.max(popWord.x, 70), 420)}px`,
              top: `${Math.max(popWord.y - 24, 36)}px`,
            }}
          >
            {popWord.text}
          </div>
        )}

        {!loading && pet && combo === 0 && (
          <div className="pet-hint-badge">✨ Tap to BOOP or rub to pet {pet.name}</div>
        )}
      </div>

      <div className="stage-side" style={compact ? { marginTop: 16 } : undefined}>
        <div>
          <div className="floof-pill">♥ Certified Sweetie</div>
          <h2 className="pet-name">
            {pet ? `${pet.species === 'cat' ? '🐱' : '🐶'} ${pet.name}` : 'Summoning a cutie...'}
          </h2>
          <p className="pet-breed">{pet ? `${pet.title} · ${pet.breed}` : 'Warming up the sunbeam'}</p>
        </div>

        <button
          type="button"
          className="thought-bubble"
          onClick={() => setShowThought((v) => !v)}
          title="Click to peek at their secret thought"
        >
          <span className="thought-tag">💭 Secret thought</span>
          <span>{showThought ? pet?.thought || '“Waiting for your boop...”' : 'Tap to read my mind...'}</span>
        </button>

        <div className="meter-card">
          <div className="meter-header">
            <span>{pet?.species === 'cat' ? 'Purr Overload Meter' : 'Tail-Wag Overload'}</span>
            <span>{calmMeter}%</span>
          </div>
          <div className="meter-track">
            <div className="meter-fill" style={{ width: `${calmMeter}%` }} />
          </div>
        </div>

        <div className="action-grid">
          <button className="action-btn" onClick={handleHeart} disabled={!pet || loading}>
            <Heart size={17} /> Owwww!
          </button>
          <button className="action-btn" onClick={handleTreat} disabled={!pet || loading}>
            <span>{pet?.species === 'cat' ? '🐟' : '🦴'}</span> Snack Time
          </button>
          <button
            className={`action-btn ${isFavorite ? 'is-fav' : ''}`}
            onClick={() => pet && onToggleFavorite(pet)}
            disabled={!pet || loading}
          >
            <Bookmark size={17} fill={isFavorite ? 'currentColor' : 'none'} />
            {isFavorite ? 'Saved' : 'Save Cutie'}
          </button>
          <button className="action-btn" onClick={handlePostcard} disabled={!pet || loading}>
            <ImageDown size={17} /> Postcard
          </button>
          {onNext && (
            <button className="action-btn primary full" onClick={onNext} disabled={loading}>
              <RefreshCw size={17} /> Show Me Another Cutie!
            </button>
          )}
        </div>

        {!compact && (
          <div className="shortcut-tip">
            <Sparkles size={12} style={{ verticalAlign: -1 }} /> Space = next cutie · B = boop · T = snack
          </div>
        )}
      </div>
    </div>
  );
}
