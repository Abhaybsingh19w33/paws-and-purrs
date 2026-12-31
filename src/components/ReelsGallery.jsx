import { useEffect, useRef, useState } from 'react';
import { Heart, Bookmark, ZoomIn, ZoomOut, LayoutGrid, Rows3 } from 'lucide-react';
import { soundEngine } from '../services/soundEngine';
import { statsService } from '../services/statsService';

function ReelSlide({ pet, isFav, onToggleFavorite }) {
  const [zoom, setZoom] = useState(1);
  const [burst, setBurst] = useState(null);
  const lastTapRef = useRef(0);

  const handleTap = (e) => {
    const now = Date.now();
    if (now - lastTapRef.current < 260) {
      // Double-tap toggles zoom smoothly
      setZoom((z) => (z > 1 ? 1 : 2));
      soundEngine.playBoop();
      statsService.track('heart', { species: pet.species, petName: pet.name });
      setBurst({ x: e.clientX, y: e.clientY, key: now });
      setTimeout(() => setBurst(null), 650);
    }
    lastTapRef.current = now;
  };

  return (
    <section className="reel-slide" onClick={handleTap}>
      <div className="reel-media-wrap">
        <div
          className="reel-blur-bg"
          style={{ backgroundImage: `url("${pet.url}")` }}
          aria-hidden="true"
        />
        <img
          src={pet.url}
          alt={pet.name}
          draggable={false}
          className="reel-img"
          style={{ transform: `scale(${zoom})` }}
        />
      </div>

      {burst && (
        <div
          key={burst.key}
          className="reel-heart-pop"
          style={{ left: burst.x, top: burst.y }}
        >
          💖
        </div>
      )}

      <div className="reel-actions" onClick={(e) => e.stopPropagation()}>
        <button
          className={`reel-fab ${isFav ? 'is-fav' : ''}`}
          onClick={() => {
            onToggleFavorite(pet);
            soundEngine.playHeart();
            statsService.track('heart', { species: pet.species, petName: pet.name });
          }}
          aria-label="Love"
        >
          <Heart size={22} fill={isFav ? 'currentColor' : 'none'} />
        </button>

        <button
          className="reel-fab"
          onClick={() => setZoom((z) => Math.min(3, +(z + 0.5).toFixed(1)))}
          aria-label="Zoom in"
        >
          <ZoomIn size={21} />
        </button>

        <button
          className="reel-fab"
          onClick={() => setZoom((z) => Math.max(1, +(z - 0.5).toFixed(1)))}
          aria-label="Zoom out"
        >
          <ZoomOut size={21} />
        </button>

        <button
          className={`reel-fab ${isFav ? 'is-fav' : ''}`}
          onClick={() => onToggleFavorite(pet)}
          aria-label="Save"
        >
          <Bookmark size={21} fill={isFav ? 'currentColor' : 'none'} />
        </button>
      </div>
    </section>
  );
}

export function ReelsGallery({ pets, favorites, loading, onLoadMore, onToggleFavorite }) {
  const [view, setView] = useState('reels'); // 'reels' | 'grid'
  const [startIdx, setStartIdx] = useState(0);
  const feedRef = useRef(null);

  useEffect(() => {
    if (view === 'reels' && feedRef.current && startIdx > 0) {
      const target = feedRef.current.children[startIdx];
      target?.scrollIntoView({ behavior: 'instant' });
    }
  }, [view, startIdx]);

  const handleScroll = (e) => {
    const el = e.currentTarget;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 900 && !loading) {
      onLoadMore();
    }
  };

  return (
    <div className="gallery-shell">
      <button
        className="gallery-toggle-fab"
        onClick={() => setView((v) => (v === 'reels' ? 'grid' : 'reels'))}
        aria-label="Toggle view"
      >
        {view === 'reels' ? <LayoutGrid size={18} /> : <Rows3 size={18} />}
      </button>

      {view === 'reels' ? (
        <div className="reels-feed" ref={feedRef} onScroll={handleScroll}>
          {pets.map((pet) => (
            <ReelSlide
              key={pet.id}
              pet={pet}
              isFav={favorites.some((f) => f.url === pet.url)}
              onToggleFavorite={onToggleFavorite}
            />
          ))}
        </div>
      ) : (
        <div className="minimal-grid-scroll">
          <div className="polaroid-grid">
            {pets.map((pet, idx) => (
              <div
                key={pet.id}
                className="clean-tile"
                onClick={() => {
                  setStartIdx(idx);
                  setView('reels');
                }}
              >
                <img src={pet.url} alt="" loading="lazy" />
              </div>
            ))}
          </div>
          <div style={{ textAlign: 'center', marginTop: 12 }}>
            <button className="hud-chip" onClick={onLoadMore} disabled={loading}>
              {loading ? '•••' : '+'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
