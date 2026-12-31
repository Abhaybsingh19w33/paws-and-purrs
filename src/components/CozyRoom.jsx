import { useEffect, useState } from 'react';
import { CloudRain, Sun, Sparkles, BookOpen, X, Send } from 'lucide-react';
import { soundEngine } from '../services/soundEngine';
import { statsService } from '../services/statsService';

const ROOM_KEY = 'paws_purrs_cozy_room_v1';

const SNACKS = [
  { id: 'fish', icon: '🐟', attr: 'cats' },
  { id: 'milk', icon: '🥛', attr: 'cats' },
  { id: 'bone', icon: '🦴', attr: 'dogs' },
  { id: 'cupcake', icon: '🧁', attr: 'both' },
  { id: 'yarn', icon: '🧶', attr: 'cats' },
];

const VISITORS = [
  { id: 'mochi', emoji: '🐱', name: 'Mochi', mood: 'loafing in the sunbeam', likes: ['fish', 'milk', 'yarn'], spot: { x: 26, y: 60 } },
  { id: 'waffles', emoji: '🐶', name: 'Waffles', mood: 'tail wagging softly', likes: ['bone', 'cupcake'], spot: { x: 72, y: 62 } },
  { id: 'miso', emoji: '🐈', name: 'Miso', mood: 'chasing dust motes', likes: ['yarn', 'fish'], spot: { x: 48, y: 74 } },
  { id: 'biscuit', emoji: '🐕', name: 'Biscuit', mood: 'waiting for belly rubs', likes: ['bone', 'cupcake'], spot: { x: 64, y: 48 } },
  { id: 'matcha', emoji: '🐈‍⬛', name: 'Matcha', mood: 'slow blinking at you', likes: ['milk', 'cupcake'], spot: { x: 32, y: 46 } },
  { id: 'teddy', emoji: '🐩', name: 'Teddy', mood: 'napping on the rug', likes: ['cupcake', 'bone'], spot: { x: 54, y: 58 } },
  { id: 'tofu', emoji: '🦊', name: 'Tofu', mood: 'curious little visit', likes: ['fish', 'cupcake'], spot: { x: 80, y: 50 } },
  { id: 'poppy', emoji: '🐰', name: 'Poppy', mood: 'sniffing the flowers', likes: ['cupcake', 'yarn'], spot: { x: 18, y: 72 } },
];

const DECOR_ITEMS = [
  { id: 'plant', icon: '🪴', cost: 20, style: { left: '10%', top: '34%' } },
  { id: 'lamp', icon: '🪔', cost: 35, style: { right: '11%', top: '30%' } },
  { id: 'lights', icon: '✨', cost: 50, style: { left: '50%', top: '12%', transform: 'translateX(-50%)' } },
  { id: 'flowers', icon: '🌷', cost: 70, style: { left: '22%', top: '38%' } },
];

const CARE_CHECKS = [
  { id: 'water', icon: '💧', label: 'water', msg: 'hydrated & glowing 💧' },
  { id: 'breath', icon: '🌬', label: 'breath', msg: 'soft slow exhale 🌸' },
  { id: 'stretch', icon: '☀️', label: 'stretch', msg: 'big cozy stretch ✨' },
];

const AFFIRMATIONS = [
  'proud of you today 🤍',
  'you’re doing just fine 🌸',
  'tiny steps still count ✨',
  'sending gentle vibes 🫂',
];

function loadRoom() {
  try {
    const raw = localStorage.getItem(ROOM_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function CozyRoom({ onNotify }) {
  const saved = loadRoom();
  const [stars, setStars] = useState(saved?.stars ?? 30);
  const [activeSnack, setActiveSnack] = useState(saved?.activeSnack ?? 'cupcake');
  const [weather, setWeather] = useState(saved?.weather ?? 'sun'); // 'sun' | 'rain'
  const [metIds, setMetIds] = useState(saved?.metIds ?? ['mochi', 'waffles']);
  const [ownedDecor, setOwnedDecor] = useState(saved?.ownedDecor ?? ['plant']);
  const [checkedCare, setCheckedCare] = useState(saved?.checkedCare ?? []);
  const [presentIds, setPresentIds] = useState(['mochi', 'waffles']);
  const [bookOpen, setBookOpen] = useState(false);
  const [popHeart, setPopHeart] = useState(null);
  const [affirmation, setAffirmation] = useState(AFFIRMATIONS[0]);

  useEffect(() => {
    try {
      localStorage.setItem(
        ROOM_KEY,
        JSON.stringify({ stars, activeSnack, weather, metIds, ownedDecor, checkedCare })
      );
    } catch {
      // ignore storage errors
    }
  }, [stars, activeSnack, weather, metIds, ownedDecor, checkedCare]);

  // Spawn matching Neko Atsume style visitors whenever snack changes
  useEffect(() => {
    const matching = VISITORS.filter((v) => v.likes.includes(activeSnack));
    const shuffled = [...matching].sort(() => Math.random() - 0.5);
    const chosen = shuffled.slice(0, Math.min(3, shuffled.length)).map((v) => v.id);
    setPresentIds(chosen);
    setMetIds((prev) => Array.from(new Set([...prev, ...chosen])));
  }, [activeSnack]);

  const toggleWeather = () => {
    const next = weather === 'sun' ? 'rain' : 'sun';
    setWeather(next);
    soundEngine.setEnabled(true);
    soundEngine.setAmbientLevel('rain', next === 'rain' ? 0.35 : 0);
    soundEngine.setAmbientLevel('purr', 0.2);
  };

  const handlePlaceSnack = (snackId) => {
    setActiveSnack(snackId);
    soundEngine.playTreat();
    statsService.track('treat', { species: 'both', petName: 'Cozy Room' });
    setAffirmation(AFFIRMATIONS[Math.floor(Math.random() * AFFIRMATIONS.length)]);
  };

  const handlePetVisitor = (visitor, e) => {
    setStars((s) => s + 5);
    soundEngine.playHeart();
    statsService.track('pet', { species: visitor.emoji === '🐶' || visitor.emoji === '🐕' ? 'dog' : 'cat', petName: visitor.name });
    setAffirmation(`${visitor.name}: “${visitor.mood}” 🤍`);
    const rect = e.currentTarget.getBoundingClientRect();
    setPopHeart({ x: rect.left + rect.width / 2, y: rect.top, key: Date.now() });
    setTimeout(() => setPopHeart(null), 700);
  };

  const handleBuyDecor = (item) => {
    if (ownedDecor.includes(item.id) || stars < item.cost) return;
    setStars((s) => s - item.cost);
    setOwnedDecor((prev) => [...prev, item.id]);
    soundEngine.playCelebration();
    onNotify?.(`${item.icon} placed!`);
  };

  const handleCareCheck = (item) => {
    if (!checkedCare.includes(item.id)) {
      setCheckedCare((prev) => [...prev, item.id]);
      setStars((s) => s + 10);
      soundEngine.playCelebration();
    } else {
      soundEngine.playBoop();
    }
    setAffirmation(item.msg);
    statsService.track('heart', { species: 'both', petName: 'Daily Check-In' });
  };

  const handleShareVibe = async () => {
    const text = `sending gentle cozy vibes from my little pet room 🤍 ${window.location.href}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Paws & Purrs Room', text, url: window.location.href });
        return;
      } catch {
        // fallback
      }
    }
    try {
      await navigator.clipboard.writeText(window.location.href);
      onNotify?.('💌');
    } catch {
      // ignore
    }
  };

  const snackEmoji = SNACKS.find((s) => s.id === activeSnack)?.icon || '🧁';
  const activeVisitors = VISITORS.filter((v) => presentIds.includes(v.id));

  return (
    <div className={`cozy-room-root ${weather === 'rain' ? 'is-rainy' : ''}`}>
      {/* Illustrated Cozy Room Scene */}
      <div className="room-scene">
        <div className="room-wall">
          {/* Window with live sun / rain toggle */}
          <button className="room-window" onClick={toggleWeather} aria-label="Toggle weather">
            {weather === 'rain' ? (
              <div className="rain-window-inner">
                <CloudRain size={28} />
                <span className="rain-drops" aria-hidden="true">💧 💧 💧</span>
              </div>
            ) : (
              <div className="sun-window-inner">
                <Sun size={30} />
              </div>
            )}
          </button>

          {/* Unlocked Decor */}
          {DECOR_ITEMS.filter((d) => ownedDecor.includes(d.id)).map((d) => (
            <span key={d.id} className="room-decor-item" style={d.style}>
              {d.icon}
            </span>
          ))}
        </div>

        <div className="room-floor">
          {/* Warm oval rug */}
          <div className="room-rug" />

          {/* Active snack bowl in center */}
          <div className="room-bowl" aria-label="Snack bowl">
            <span>{snackEmoji}</span>
          </div>

          {/* Visiting Neko Atsume buddies */}
          {activeVisitors.map((v) => (
            <button
              key={v.id}
              className="room-visitor"
              style={{ left: `${v.spot.x}%`, top: `${v.spot.y}%` }}
              onClick={(e) => handlePetVisitor(v, e)}
              title={v.name}
            >
              <span className="visitor-emoji">{v.emoji}</span>
              <span className="visitor-tag">{v.name}</span>
            </button>
          ))}
        </div>

        {/* Gentle Finch-style Companion Pill */}
        <div className="room-affirmation">{affirmation}</div>
      </div>

      {/* Bottom Controls Strip (Snacks + Self-Care + Visitor Book) */}
      <div className="room-dock">
        <div className="glass-cluster">
          <span className="star-chip">⭐ {stars}</span>
          {SNACKS.map((s) => (
            <button
              key={s.id}
              className={`glyph-btn ${activeSnack === s.id ? 'active' : ''}`}
              onClick={() => handlePlaceSnack(s.id)}
              title={s.id}
            >
              {s.icon}
            </button>
          ))}
        </div>

        <div className="glass-cluster">
          {CARE_CHECKS.map((c) => (
            <button
              key={c.id}
              className={`glyph-btn ${checkedCare.includes(c.id) ? 'active' : ''}`}
              onClick={() => handleCareCheck(c)}
              title={c.label}
            >
              {c.icon}
            </button>
          ))}
          <button className="glyph-btn" onClick={() => setBookOpen(true)} aria-label="Visitor book">
            <BookOpen size={17} />
          </button>
          <button className="glyph-btn" onClick={handleShareVibe} aria-label="Send vibes">
            <Send size={16} />
          </button>
        </div>
      </div>

      {popHeart && (
        <span
          key={popHeart.key}
          className="dreamy-heart-float"
          style={{ left: popHeart.x, top: popHeart.y, fontSize: 26, '--drift': '0px' }}
        >
          +5⭐ 💗
        </span>
      )}

      {/* Visitor Book & Decor Shop Modal */}
      {bookOpen && (
        <div className="hug-modal-backdrop" onClick={() => setBookOpen(false)}>
          <div className="hug-modal" onClick={(e) => e.stopPropagation()}>
            <div className="hug-modal-head">
              <span>🐾 Friends ({metIds.length}/{VISITORS.length})</span>
              <button className="icon-btn" onClick={() => setBookOpen(false)} aria-label="Close">
                <X size={16} />
              </button>
            </div>

            <div className="visitor-book-grid">
              {VISITORS.map((v) => {
                const met = metIds.includes(v.id);
                return (
                  <div key={v.id} className={`visitor-card ${met ? 'met' : ''}`}>
                    <span className="vc-emoji">{met ? v.emoji : '❔'}</span>
                    <span className="vc-name">{met ? v.name : '···'}</span>
                  </div>
                );
              })}
            </div>

            <div className="decor-shop-row">
              <span className="decor-label"><Sparkles size={13} /> Decor (⭐ {stars})</span>
              <div className="decor-list">
                {DECOR_ITEMS.map((item) => {
                  const owned = ownedDecor.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      className={`hug-chip ${owned ? 'active' : ''}`}
                      onClick={() => handleBuyDecor(item)}
                      disabled={owned || stars < item.cost}
                    >
                      {item.icon} {owned ? '✓' : item.cost}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
