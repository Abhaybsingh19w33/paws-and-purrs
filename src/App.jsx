import { useCallback, useEffect, useState } from 'react';
import { Eye, Heart, Share2, Volume2, VolumeX, Camera, Gift, Sparkles } from 'lucide-react';
import { fetchPetBatch } from './services/petService';
import { statsService } from './services/statsService';
import { soundEngine } from './services/soundEngine';
import { ArtPlayfield } from './components/ArtPlayfield';
import { PolaroidWall } from './components/PolaroidWall';
import { MysteryBox } from './components/MysteryBox';
import { StatsDrawer } from './components/StatsDrawer';

const FAV_KEY = 'paws_purrs_favorites_v2';
const STICKER_KEY = 'paws_purrs_stickers_v2';

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [mode, setMode] = useState('art'); // 'art' | 'photos' | 'surprise'
  const [soundOn, setSoundOn] = useState(false);

  const [wallPets, setWallPets] = useState([]);
  const [loadingWall, setLoadingWall] = useState(false);
  const [favorites, setFavorites] = useState(() => loadJSON(FAV_KEY, []));
  const [stickers, setStickers] = useState(() => loadJSON(STICKER_KEY, []));

  const [stats, setStats] = useState(() => statsService.getSnapshot());
  const [statsOpen, setStatsOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? '' : prev));
    }, 1800);
  }, []);

  useEffect(() => {
    const unsub = statsService.subscribe(setStats);
    statsService.initVisit();
    return unsub;
  }, []);

  useEffect(() => {
    localStorage.setItem(FAV_KEY, JSON.stringify(favorites.slice(0, 60)));
  }, [favorites]);

  useEffect(() => {
    localStorage.setItem(STICKER_KEY, JSON.stringify(stickers));
  }, [stickers]);

  const loadWallBatch = useCallback(async (append = false) => {
    setLoadingWall(true);
    const batch = await fetchPetBatch(12, 'both');
    setWallPets((prev) => (append ? [...prev, ...batch] : batch));
    setLoadingWall(false);
  }, []);

  useEffect(() => {
    loadWallBatch(false);
  }, [loadWallBatch]);

  const toggleFavorite = useCallback((pet, forceAdd = false) => {
    setFavorites((prev) => {
      const exists = prev.some((f) => f.url === pet.url);
      if (exists && !forceAdd) return prev.filter((f) => f.url !== pet.url);
      if (exists && forceAdd) return prev;
      return [pet, ...prev];
    });
  }, []);

  const handleCollectMystery = useCallback((pet) => {
    toggleFavorite(pet, true);
    if (pet?.sticker?.id) {
      setStickers((prev) => (prev.includes(pet.sticker.id) ? prev : [...prev, pet.sticker.id]));
    }
  }, [toggleFavorite]);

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
        await navigator.share({ title: '🐾', url: window.location.href });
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
        <button className="hud-chip logo-chip" onClick={() => setMode('art')} aria-label="Home">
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

      {/* Main Pure-Visual Canvas */}
      {mode === 'art' && <ArtPlayfield />}

      {mode === 'photos' && (
        <main className="photos-scroll">
          <PolaroidWall
            pets={wallPets}
            favorites={favorites}
            loading={loadingWall}
            onLoadMore={() => loadWallBatch(true)}
            onToggleFavorite={toggleFavorite}
          />
        </main>
      )}

      {mode === 'surprise' && (
        <main className="surprise-center">
          <MysteryBox
            filter="both"
            collectedStickers={stickers}
            onCollect={handleCollectMystery}
            onNotify={showToast}
          />
        </main>
      )}

      {/* Icon-Only Floating Mode Switcher */}
      <nav className="bottom-mode-dock" aria-label="Modes">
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
          aria-label="Photos"
          title="Photos"
        >
          <Camera size={19} />
        </button>
        <button
          className={`mode-dot-btn ${mode === 'surprise' ? 'active' : ''}`}
          onClick={() => setMode('surprise')}
          aria-label="Surprise"
          title="Surprise"
        >
          <Gift size={19} />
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
