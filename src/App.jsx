import { useCallback, useEffect, useState } from 'react';
import { BarChart3, Share2, Sparkles, Heart, Gift, LayoutGrid, Volume2, VolumeX } from 'lucide-react';
import { fetchPet, fetchPetBatch } from './services/petService';
import { statsService } from './services/statsService';
import { soundEngine } from './services/soundEngine';
import { AmbientBackdrop } from './components/AmbientBackdrop';
import { PetStage } from './components/PetStage';
import { AwwBattle } from './components/AwwBattle';
import { MysteryBox } from './components/MysteryBox';
import { PolaroidWall } from './components/PolaroidWall';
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
  const [mode, setMode] = useState('sanctuary');
  const [filter, setFilter] = useState('both');
  const [soundOn, setSoundOn] = useState(false);

  const [currentPet, setCurrentPet] = useState(null);
  const [loadingPet, setLoadingPet] = useState(true);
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
    }, 2600);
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

  const loadSinglePet = useCallback(async (speciesFilter = filter) => {
    setLoadingPet(true);
    const pet = await fetchPet(speciesFilter);
    setCurrentPet(pet);
    setLoadingPet(false);
  }, [filter]);

  const loadWallBatch = useCallback(async (append = false, speciesFilter = filter) => {
    setLoadingWall(true);
    const batch = await fetchPetBatch(12, speciesFilter);
    setWallPets((prev) => (append ? [...prev, ...batch] : batch));
    setLoadingWall(false);
  }, [filter]);

  useEffect(() => {
    loadSinglePet(filter);
    loadWallBatch(false, filter);
  }, [filter, loadSinglePet, loadWallBatch]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (mode !== 'sanctuary' || statsOpen) return;
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.code === 'Space') {
        e.preventDefault();
        loadSinglePet(filter);
      } else if (e.key.toLowerCase() === 'b' && currentPet) {
        soundEngine.playBoop();
        statsService.track('boop', { species: currentPet.species, petName: currentPet.name });
        showToast(`Boop! ${currentPet.name} did a tiny mlem 😋`);
      } else if (e.key.toLowerCase() === 't' && currentPet) {
        soundEngine.playTreat();
        statsService.track('treat', { species: currentPet.species, petName: currentPet.name });
        showToast(`Snuck a snack to ${currentPet.name}! 🍪`);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, statsOpen, filter, currentPet, loadSinglePet, showToast]);

  const toggleFavorite = useCallback((pet, forceAdd = false) => {
    setFavorites((prev) => {
      const exists = prev.some((f) => f.url === pet.url);
      if (exists && !forceAdd) {
        showToast(`Removed ${pet.name} from your album`);
        return prev.filter((f) => f.url !== pet.url);
      }
      if (exists && forceAdd) return prev;
      showToast(`Saved ${pet.name} to your cutie album! 💖`);
      return [pet, ...prev];
    });
  }, [showToast]);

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
      soundEngine.setAmbientLevel('chimes', 0.2);
      soundEngine.setAmbientLevel('purr', 0.25);
      showToast('Cozy boops & soft purrs turned on 🎵');
    }
  };

  const handleShare = async () => {
    const text = 'I literally cannot stop smiling at this website. Go boop a cat or dog right now 🥺🐾';
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Paws & Purrs', text, url: window.location.href });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast('Link copied! Go make a friend say owww! 💌');
    } catch {
      showToast('Copy the URL from your browser bar to share!');
    }
  };

  const isCurrentFav = currentPet ? favorites.some((f) => f.url === currentPet.url) : false;

  return (
    <>
      <AmbientBackdrop theme="golden" />

      <div className="app-shell">
        <header className="top-bar">
          <button className="brand" onClick={() => setMode('sanctuary')}>
            <span className="brand-icon">🐾</span>
            <div style={{ textAlign: 'left' }}>
              <div className="brand-title">Paws &amp; Purrs</div>
              <div className="brand-sub">Instant owww generator</div>
            </div>
          </button>

          <div className="top-actions">
            <button className="pill-btn stats-pill" onClick={() => setStatsOpen(true)}>
              <span className="stats-dot" aria-hidden="true" />
              <BarChart3 size={15} />
              <span>
                {stats.visits.toLocaleString()} visits · {stats.totalInteractions.toLocaleString()} boops &amp; love
              </span>
            </button>

            <button className="pill-btn share-cta" onClick={handleShare}>
              <Share2 size={15} /> Send to a Friend
            </button>

            <button
              className="icon-btn"
              onClick={toggleSound}
              title={soundOn ? 'Mute cute sounds' : 'Turn on cute boops & purrs'}
              aria-label="Toggle sound"
            >
              {soundOn ? <Volume2 size={17} /> : <VolumeX size={17} />}
            </button>
          </div>
        </header>

        <section className="hero-banner">
          <h1>A cozy little corner full of good paws 🥺</h1>
          <p>Pet, boop, send group hugs, unwrap surprise cuties &amp; share a smile with someone you love.</p>
        </section>

        <nav className="controls-row" aria-label="Play modes">
          <div className="mode-tabs">
            <button
              className={`mode-tab ${mode === 'sanctuary' ? 'active' : ''}`}
              onClick={() => setMode('sanctuary')}
            >
              <Sparkles size={15} /> Pet &amp; Boop
            </button>
            <button
              className={`mode-tab ${mode === 'battle' ? 'active' : ''}`}
              onClick={() => setMode('battle')}
            >
              <Heart size={15} /> Playdate
            </button>
            <button
              className={`mode-tab ${mode === 'mystery' ? 'active' : ''}`}
              onClick={() => setMode('mystery')}
            >
              <Gift size={15} /> Surprise Box
            </button>
            <button
              className={`mode-tab ${mode === 'polaroids' ? 'active' : ''}`}
              onClick={() => setMode('polaroids')}
            >
              <LayoutGrid size={15} /> Scrapbook ({favorites.length})
            </button>
          </div>

          <div className="species-toggle" role="group" aria-label="Filter animals">
            {[
              { id: 'both', label: 'Both 🐾' },
              { id: 'cat', label: 'Cats 🐱' },
              { id: 'dog', label: 'Dogs 🐶' },
            ].map((opt) => (
              <button
                key={opt.id}
                className={`species-btn ${filter === opt.id ? 'active' : ''}`}
                onClick={() => setFilter(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </nav>

        <main>
          {mode === 'sanctuary' && (
            <PetStage
              pet={currentPet}
              loading={loadingPet}
              onNext={() => loadSinglePet(filter)}
              isFavorite={isCurrentFav}
              onToggleFavorite={toggleFavorite}
              onNotify={showToast}
            />
          )}

          {mode === 'battle' && (
            <AwwBattle filter={filter} onFavorite={toggleFavorite} />
          )}

          {mode === 'mystery' && (
            <MysteryBox
              filter={filter}
              collectedStickers={stickers}
              onCollect={handleCollectMystery}
              onNotify={showToast}
            />
          )}

          {mode === 'polaroids' && (
            <PolaroidWall
              pets={wallPets}
              favorites={favorites}
              loading={loadingWall}
              onLoadMore={() => loadWallBatch(true, filter)}
              onToggleFavorite={toggleFavorite}
            />
          )}
        </main>
      </div>

      {statsOpen && (
        <StatsDrawer
          stats={stats}
          onClose={() => setStatsOpen(false)}
          onNotify={showToast}
        />
      )}

      {toastMsg && <div className="toast-banner">{toastMsg}</div>}
    </>
  );
}
