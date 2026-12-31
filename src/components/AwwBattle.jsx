import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Heart } from 'lucide-react';
import { fetchPet } from '../services/petService';
import { soundEngine } from '../services/soundEngine';
import { statsService } from '../services/statsService';

const PLAYDATE_MOMENTS = [
  'These two just promised to share the warm sunbeam.',
  'Instant besties! Currently planning a very cozy nap.',
  'Both agreed: you definitely deserve a break today.',
  'Warning: dangerous levels of tail wags and slow blinks ahead.',
  'Double the paws, double the purrs, zero worries allowed.',
];

export function AwwBattle({ filter, onFavorite }) {
  const [pair, setPair] = useState([null, null]);
  const [loading, setLoading] = useState(true);
  const [hugged, setHugged] = useState(false);
  const [hugsGiven, setHugsGiven] = useState(0);
  const [moment, setMoment] = useState(PLAYDATE_MOMENTS[0]);

  const dealPair = useCallback(async () => {
    setLoading(true);
    setHugged(false);
    const [a, b] = await Promise.all([
      fetchPet(filter === 'both' ? 'cat' : filter),
      fetchPet(filter === 'both' ? 'dog' : filter),
    ]);
    setPair(Math.random() < 0.5 ? [a, b] : [b, a]);
    setMoment(PLAYDATE_MOMENTS[Math.floor(Math.random() * PLAYDATE_MOMENTS.length)]);
    setLoading(false);
  }, [filter]);

  useEffect(() => {
    dealPair();
  }, [dealPair]);

  const sendGroupHug = () => {
    if (loading || !pair[0] || !pair[1]) return;
    setHugged(true);
    setHugsGiven((h) => h + 1);
    soundEngine.playCelebration();
    statsService.track('heart', { species: 'both', petName: `${pair[0].name} & ${pair[1].name}` });
    onFavorite?.(pair[0], true);
    onFavorite?.(pair[1], true);
  };

  return (
    <section className="battle-wrap">
      <div className="section-headline">
        <span className="kicker-pill">🌸 Virtual Playdate</span>
        <h2>Double the Paws, Double the Aww!</h2>
        <p>{moment}</p>
      </div>

      <div className="battle-scoreboard">
        <span className="round-chip">
          {hugged ? '🤗 Group Hug Delivered!' : `💛 ${hugsGiven} Playdate Hugs Shared`}
        </span>
      </div>

      <div className="battle-grid">
        {pair.map((pet, idx) => (
          <div
            key={pet?.id || idx}
            className={`contender-card ${hugged ? 'is-winner' : ''}`}
            onClick={sendGroupHug}
            role="button"
            tabIndex={0}
          >
            {hugged && <div className="crown-pop">💖</div>}
            <div className="contender-img">
              {loading || !pet ? (
                <div className="pet-skeleton">✨</div>
              ) : (
                <img src={pet.url} alt={pet.name} />
              )}
            </div>
            {pet && (
              <div className="contender-info">
                <div className="contender-name">
                  {pet.species === 'cat' ? '🐱' : '🐶'} {pet.name}
                </div>
                <div className="contender-title">{pet.title}</div>
                <p style={{ margin: '6px 0 0', fontSize: '0.84rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                  {pet.thought}
                </p>
              </div>
            )}
          </div>
        ))}

        <div className="vs-bubble" aria-hidden="true" style={{ background: 'var(--primary)' }}>
          &amp;
        </div>
      </div>

      <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 22, flexWrap: 'wrap' }}>
        <button className="action-btn primary" onClick={sendGroupHug} disabled={loading}>
          <Heart size={17} /> {hugged ? 'Send Another Hug!' : 'Give Both a Group Hug'}
        </button>
        <button className="action-btn" onClick={dealPair} disabled={loading}>
          <RefreshCw size={17} /> Next Bestie Pair
        </button>
      </div>
    </section>
  );
}
