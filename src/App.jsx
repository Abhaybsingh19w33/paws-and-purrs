import { useCallback, useEffect, useState } from 'react';
import { Eye, Heart, Share2, Volume2, VolumeX, Camera, Sparkles, Wand2, Mail } from 'lucide-react';
import { fetchPetBatch } from './services/petService';
import { statsService } from './services/statsService';
import { soundEngine } from './services/soundEngine';
import { DreamyPostcard } from './components/DreamyPostcard';
import { ArtPlayfield } from './components/ArtPlayfield';
import { ReelsGallery } from './components/ReelsGallery';
import { PhotoMosaic } from './components/PhotoMosaic';
import { StatsDrawer } from './components/StatsDrawer';

const FAV_KEY = 'paws_purrs_favorites_v2';

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [mode, setMode] = useState('postcard'); // 'postcard' | 'art' | 'photos' | 'mosaic'
  const [soundOn, setSoundOn] = useState(false);

  const [wallPets, setWallPets] = useState([]);
  const [loadingWall, setLoadingWall] = useState(false);
  const [favorites, setFavorites] = useState(() => loadJSON(FAV_KEY, []));

  const [stats, setStats] = useState(() => statsService.getSnapshot());
  const [statsOpen, setStatsOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? '' : prev));
    }, 1600);
  }, []);

  useEffect(() => {
    const unsub = statsService.subscribe(setStats);
    statsService.initVisit();
    return unsub;
  }, []);

  useEffect(() => {
    localStorage.setItem(FAV_KEY, JSON.stringify(favorites.slice(0, 60)));
  }, [favorites]);

  const loadWallBatch = useCallback(async (append = false) => {
    setLoadingWall(true);
    const batch = await fetchPetBatch(10, 'both');
    setWallPets((prev) => (append ? [...prev, ...batch] : batch));
    setLoadingWall(false);
  }, []);

  useEffect(() => {
    loadWallBatch(false);
  }, [loadWallBatch]);

  const toggleFavorite = useCallback((pet) => {
    setFavorites((prev) => {
      const exists = prev.some((f) => f.url === pet.url);
      if (exists) return prev.filter((f) => f.url !== pet.url);
      return [pet, ...prev];
    });
  }, []);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    soundEngine.setEnabled(next);
    if (next) {
      soundEngine.setAmbientLevel('chimes', 0.18);
      soundEngine.setAmbientLevel('purr', 0.22);
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Paws & Purrs 💌', url: window.location.href });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast('✓');
    } catch {
      // ignore
    }
  };

  return (
    <div className="minimal-app">
      {/* Ultra-minimal floating top HUD */}
      <header className="minimal-hud">
        <button className="hud-chip logo-chip" onClick={() => setMode('postcard')} aria-label="Home">
          🐾
        </button>

        <div className="hud-right">
          <button
            className="hud-chip count-chip"
            onClick={() => setStatsOpen(true)}
            aria-label="Stats"
          >
            <Eye size={14} /> {stats.visits.toLocaleString()}
            <span className="hud-sep">·</span>
            <Heart size={14} fill="currentColor" style={{ color: 'var(--primary)' }} />{' '}
            {stats.totalInteractions.toLocaleString()}
          </button>

          <button className="hud-chip icon-chip" onClick={toggleSound} aria-label="Sound">
            {soundOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>

          <button className="hud-chip icon-chip share-chip" onClick={handleShare} aria-label="Share">
            <Share2 size={15} />
          </button>
        </div>
      </header>

      {/* Main Views (keeping every existing mode!) */}
      {mode === 'postcard' && <DreamyPostcard onNotify={showToast} />}

      {mode === 'art' && <ArtPlayfield />}

      {mode === 'photos' && (
        <ReelsGallery
          pets={wallPets}
          favorites={favorites}
          loading={loadingWall}
          onLoadMore={() => loadWallBatch(true)}
          onToggleFavorite={toggleFavorite}
        />
      )}

      {mode === 'mosaic' && <PhotoMosaic />}

      {/* Icon-Only Floating Mode Switcher (4 modes) */}
      <nav className="bottom-mode-dock" aria-label="Modes">
        <button
          className={`mode-dot-btn ${mode === 'postcard' ? 'active' : ''}`}
          onClick={() => setMode('postcard')}
          aria-label="Postcard"
          title="Postcard"
        >
          <Mail size={19} />
        </button>
        <button
          className={`mode-dot-btn ${mode === 'art' ? 'active' : ''}`}
          onClick={() => setMode('art')}
          aria-label="Playfield"
          title="Playfield"
        >
          <Sparkles size={19} />
        </button>
        <button
          className={`mode-dot-btn ${mode === 'photos' ? 'active' : ''}`}
          onClick={() => setMode('photos')}
          aria-label="Reels"
          title="Reels"
        >
          <Camera size={19} />
        </button>
        <button
          className={`mode-dot-btn ${mode === 'mosaic' ? 'active' : ''}`}
          onClick={() => setMode('mosaic')}
          aria-label="Mosaic"
          title="Mosaic"
        >
          <Wand2 size={19} />
        </button>
      </nav>

      {statsOpen && (
        <StatsDrawer
          stats={stats}
          onClose={() => setStatsOpen(false)}
          onNotify={showToast}
        />
      )}

      {toastMsg && <div className="toast-banner">{toastMsg}</div>}
    </div>
  );
}
