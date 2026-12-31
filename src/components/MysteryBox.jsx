import { useState } from 'react';
import { Gift, Sparkles, Share2 } from 'lucide-react';
import { fetchPet, MOOD_STICKERS } from '../services/petService';
import { soundEngine } from '../services/soundEngine';
import { statsService } from '../services/statsService';
import { downloadPetPostcard } from '../utils/postcard';

export function MysteryBox({ filter, collectedStickers, onCollect, onNotify }) {
  const [taps, setTaps] = useState(0);
  const [opening, setOpening] = useState(false);
  const [revealed, setRevealed] = useState(null);
  const [wiggle, setWiggle] = useState(false);

  const handleTapBox = async () => {
    if (opening) return;
    const nextTaps = taps + 1;
    setTaps(nextTaps);
    setWiggle(false);
    requestAnimationFrame(() => setWiggle(true));
    soundEngine.playBoop();

    if (nextTaps >= 3) {
      setOpening(true);
      const pet = await fetchPet(filter);
      setTimeout(() => {
        setRevealed(pet);
        setOpening(false);
        setTaps(0);
        soundEngine.playCelebration();
        statsService.track('mystery', { species: pet.species, petName: pet.name });
        onCollect?.(pet);
      }, 360);
    }
  };

  const resetBox = () => {
    setRevealed(null);
    setTaps(0);
  };

  const handlePostcard = async () => {
    if (!revealed) return;
    statsService.track('postcard', { species: revealed.species, petName: revealed.name });
    const ok = await downloadPetPostcard(revealed);
    onNotify?.(ok ? 'Postcard saved! Send it to a friend 💌' : 'Screenshot this cutie to share! 💕');
  };

  return (
    <section className="mystery-wrap">
      <div className="section-headline">
        <span className="kicker-pill">🎁 Surprise Drop</span>
        <h2>Unwrap a Mystery Cutie</h2>
        <p>Tap the box 3 times to hatch a surprise mood sticker &amp; collectible buddy!</p>
      </div>

      {!revealed ? (
        <div className="gift-stage">
          <button
            className={`gift-box-btn ${wiggle ? 'do-wiggle' : ''} ${opening ? 'do-pop' : ''}`}
            onClick={handleTapBox}
            aria-label="Tap mystery gift box"
          >
            <div className="gift-emoji">{opening ? '✨' : '🎁'}</div>
            <div className="gift-sub">
              {opening ? 'Hatching cuteness...' : `Tap ${3 - taps} more time${3 - taps === 1 ? '' : 's'}!`}
            </div>
            <div className="tap-dots">
              {[0, 1, 2].map((i) => (
                <span key={i} className={`tap-dot ${i < taps ? 'filled' : ''}`} />
              ))}
            </div>
          </button>
        </div>
      ) : (
        <div
          className="reveal-card"
          style={{ '--rarity-color': revealed.rarity.color }}
        >
          <div className="rarity-ribbon">
            {revealed.rarity.badge} {revealed.rarity.label}
          </div>
          <div className="reveal-img">
            <img src={revealed.url} alt={revealed.name} />
          </div>
          <div className="reveal-body">
            <h3>
              {revealed.species === 'cat' ? '🐱' : '🐶'} {revealed.name}
            </h3>
            <p className="reveal-title">{revealed.title}</p>
            <p className="reveal-thought">{revealed.thought}</p>
            <div className="sticker-earned">
              <span>{revealed.sticker.emoji}</span> Unlocked Sticker: <strong>{revealed.sticker.label}</strong>
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 14, flexWrap: 'wrap' }}>
              <button className="action-btn primary" onClick={resetBox}>
                <Gift size={16} /> Open Another
              </button>
              <button className="action-btn" onClick={handlePostcard}>
                <Share2 size={16} /> Save Postcard
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="sticker-album">
        <div className="sticker-album-head">
          <span><Sparkles size={15} /> Mood Sticker Collection</span>
          <strong>
            {collectedStickers.length} / {MOOD_STICKERS.length} collected
          </strong>
        </div>
        <div className="sticker-grid">
          {MOOD_STICKERS.map((s) => {
            const owned = collectedStickers.includes(s.id);
            return (
              <div key={s.id} className={`sticker-slot ${owned ? 'owned' : ''}`}>
                <span className="sticker-emoji">{owned ? s.emoji : '❓'}</span>
                <span className="sticker-name">{owned ? s.label : 'Mystery'}</span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
