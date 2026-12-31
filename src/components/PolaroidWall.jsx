import { useState } from 'react';
import { X, RefreshCw, Heart } from 'lucide-react';
import { PetStage } from './PetStage';

const TILTS = [-3.2, 2.4, -1.8, 3.1, -2.5, 1.9, -1.2, 2.8];
const TAPE_TILTS = [-4, 3, -2, 5, -3, 2, -5, 4];

export function PolaroidWall({
  pets,
  favorites,
  loading,
  onLoadMore,
  onToggleFavorite,
}) {
  const [selected, setSelected] = useState(null);
  const [showFavOnly, setShowFavOnly] = useState(false);

  const visiblePets = showFavOnly ? favorites : pets;

  return (
    <div>
      <div className="wall-toolbar">
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            className={`pill-btn ${!showFavOnly ? 'stats-pill' : ''}`}
            onClick={() => setShowFavOnly(false)}
          >
            Scrapbook ({pets.length})
          </button>
          <button
            className={`pill-btn ${showFavOnly ? 'stats-pill' : ''}`}
            onClick={() => setShowFavOnly(true)}
          >
            <Heart size={14} fill={showFavOnly ? 'currentColor' : 'none'} /> Comfort Album ({favorites.length})
          </button>
        </div>

        {!showFavOnly && (
          <button className="pill-btn" onClick={onLoadMore} disabled={loading}>
            <RefreshCw size={14} /> {loading ? 'Developing photos...' : 'Pin More Polaroids'}
          </button>
        )}
      </div>

      {visiblePets.length === 0 ? (
        <div className="breathe-panel">
          <div style={{ fontSize: '2.2rem' }}>📸</div>
          <h3 className="breathe-title" style={{ fontSize: '1.4rem' }}>
            {showFavOnly ? 'Your Comfort Album is waiting' : 'Developing cozy Polaroids...'}
          </h3>
          <p className="breathe-sub">
            {showFavOnly
              ? 'Save any cat or dog that makes you smile and they will stay right here for rough days.'
              : 'Fetching warm snapshots of cats and dogs.'}
          </p>
        </div>
      ) : (
        <div className="polaroid-grid">
          {visiblePets.map((pet, idx) => {
            const isFav = favorites.some((f) => f.url === pet.url);
            return (
              <div
                key={pet.id}
                className="polaroid"
                style={{
                  '--tilt': `${TILTS[idx % TILTS.length]}deg`,
                  '--tape-tilt': `${TAPE_TILTS[idx % TAPE_TILTS.length]}deg`,
                }}
                onClick={() => setSelected(pet)}
              >
                <div className="washi-tape" aria-hidden="true" />
                <div className="polaroid-img-wrap">
                  <img src={pet.url} alt={`${pet.name} — ${pet.breed}`} loading="lazy" />
                </div>
                <div className="polaroid-caption">
                  <span>
                    {pet.species === 'cat' ? '🐱' : '🐶'} {pet.name}
                  </span>
                  <button
                    className="polaroid-fav-btn"
                    title={isFav ? 'Remove from Comfort Album' : 'Save to Comfort Album'}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(pet);
                    }}
                  >
                    {isFav ? '❤️' : '🤍'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selected && (
        <div className="modal-backdrop" onClick={() => setSelected(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <button
              className="icon-btn modal-close"
              aria-label="Close"
              onClick={() => setSelected(null)}
            >
              <X size={18} />
            </button>
            <PetStage
              pet={selected}
              loading={false}
              compact
              isFavorite={favorites.some((f) => f.url === selected.url)}
              onToggleFavorite={onToggleFavorite}
            />
          </div>
        </div>
      )}
    </div>
  );
}
