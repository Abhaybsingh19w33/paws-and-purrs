import { useState } from 'react';
import { soundEngine } from '../services/soundEngine';
import { statsService } from '../services/statsService';

export function ZenDeck({ deck, onRefill, onToggleFavorite }) {
  const [exitDir, setExitDir] = useState('');
  const [index, setIndex] = useState(0);

  const current = deck[index % Math.max(1, deck.length)];
  const next1 = deck[(index + 1) % Math.max(1, deck.length)];
  const next2 = deck[(index + 2) % Math.max(1, deck.length)];

  const advance = (dir, actionType) => {
    if (!current || exitDir) return;
    setExitDir(dir);

    if (actionType === 'heart') {
      soundEngine.playHeart();
      statsService.track('heart', { species: current.species, petName: current.name });
    } else if (actionType === 'treat') {
      soundEngine.playTreat();
      statsService.track('treat', { species: current.species, petName: current.name });
      onToggleFavorite?.(current, true);
    } else {
      soundEngine.playBoop();
      statsService.track('shuffle', { species: current.species, petName: current.name });
    }

    setTimeout(() => {
      setExitDir('');
      const nextIndex = index + 1;
      setIndex(nextIndex);
      if (deck.length - nextIndex <= 3) {
        onRefill?.();
      }
    }, 260);
  };

  if (!current) {
    return (
      <div className="breathe-panel">
        <div style={{ fontSize: '2.2rem' }}>🃏</div>
        <h3 className="breathe-title">Shuffling the cozy deck...</h3>
      </div>
    );
  }

  return (
    <div className="deck-wrapper">
      <div style={{ textAlign: 'center' }}>
        <h2 className="breathe-title" style={{ fontSize: '1.65rem' }}>
          Paw Shuffle Deck
        </h2>
        <p className="breathe-sub" style={{ marginTop: 4 }}>
          Mindless soothing flips — pass, toss a treat &amp; save, or send love.
        </p>
      </div>

      <div className="deck-stack">
        {next2 && (
          <div className="deck-card back-2" aria-hidden="true">
            <div className="deck-img">
              <img src={next2.url} alt="" />
            </div>
          </div>
        )}
        {next1 && (
          <div className="deck-card back-1" aria-hidden="true">
            <div className="deck-img">
              <img src={next1.url} alt="" />
            </div>
          </div>
        )}
        <div
          className={`deck-card top ${
            exitDir === 'left' ? 'exit-left' : exitDir === 'right' ? 'exit-right' : exitDir === 'up' ? 'exit-up' : ''
          }`}
        >
          <div className="deck-img">
            <img src={current.url} alt={current.name} />
          </div>
          <div className="deck-meta">
            <h3>
              {current.species === 'cat' ? '🐱' : '🐶'} {current.name}
            </h3>
            <p>{current.caption}</p>
          </div>
        </div>
      </div>

      <div className="deck-controls">
        <button className="deck-circle-btn" title="Next card" onClick={() => advance('left', 'shuffle')}>
          ↪️
        </button>
        <button
          className="deck-circle-btn love"
          title="Send love"
          onClick={() => advance('right', 'heart')}
        >
          ❤️
        </button>
        <button
          className="deck-circle-btn"
          title="Toss treat & save"
          onClick={() => advance('up', 'treat')}
        >
          {current.species === 'cat' ? '🐟' : '🦴'}
        </button>
      </div>
    </div>
  );
}
