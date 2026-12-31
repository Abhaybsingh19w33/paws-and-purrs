import { useCallback, useEffect, useState } from 'react';
import { Heart, RefreshCw, Send, Download, X, Check } from 'lucide-react';
import { fetchPet } from '../services/petService';
import { soundEngine } from '../services/soundEngine';
import { statsService } from '../services/statsService';
import { downloadPetPostcard } from '../utils/postcard';

const SWEET_NOTES = [
  'thought of you 🤍',
  'sending a tiny hug 🫂',
  'hope today is gentle 🌸',
  'take a soft breath ✨',
  'you make days brighter ☀️',
  'for my favorite human 💌',
];

function readHugParams() {
  try {
    const params = new URLSearchParams(window.location.search);
    const img = params.get('img');
    if (!img) return null;
    return {
      url: img,
      name: params.get('n') || 'Sweetie',
      species: params.get('sp') === 'dog' ? 'dog' : 'cat',
      note: params.get('hug') || 'thought of you 🤍',
      from: params.get('from') || '',
    };
  } catch {
    return null;
  }
}

export function DreamyPostcard({ onNotify }) {
  const [pet, setPet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [booped, setBooped] = useState(false);
  const [hearts, setHearts] = useState([]);
  const [incomingHug, setIncomingHug] = useState(null);

  const [hugOpen, setHugOpen] = useState(false);
  const [selectedNote, setSelectedNote] = useState(SWEET_NOTES[0]);
  const [customNote, setCustomNote] = useState('');
  const [fromName, setFromName] = useState('');
  const [copied, setCopied] = useState(false);

  const loadNext = useCallback(async (clearIncoming = true) => {
    setLoading(true);
    if (clearIncoming) {
      setIncomingHug(null);
      if (window.location.search) {
        window.history.replaceState({}, '', window.location.pathname);
      }
    }
    const next = await fetchPet('both');
    setPet(next);
    setLoading(false);
  }, []);

  useEffect(() => {
    const shared = readHugParams();
    if (shared) {
      setIncomingHug(shared);
      setPet({
        id: `hug-${Date.now()}`,
        url: shared.url,
        name: shared.name,
        species: shared.species,
        title: shared.note,
        thought: shared.from ? `— ${shared.from}` : 'Sent with love 💌',
        breed: shared.species === 'cat' ? 'Cozy Cat' : 'Good Pup',
      });
      setLoading(false);
    } else {
      loadNext(false);
    }
  }, [loadNext]);

  const popHearts = (clientX, clientY, count = 6) => {
    const now = Date.now();
    const batch = Array.from({ length: count }, (_, i) => ({
      id: `${now}-${i}-${Math.random()}`,
      x: clientX + (Math.random() - 0.5) * 90,
      y: clientY + (Math.random() - 0.5) * 40,
      emoji: ['🤍', '💗', '🌸', '✨', '💕'][Math.floor(Math.random() * 5)],
      size: 20 + Math.random() * 14,
      drift: (Math.random() - 0.5) * 40,
    }));
    setHearts((prev) => [...prev.slice(-18), ...batch]);
    setTimeout(() => {
      setHearts((prev) => prev.filter((h) => !batch.some((b) => b.id === h.id)));
    }, 950);
  };

  const handleTapPhoto = (e) => {
    if (!pet || loading) return;
    setBooped(false);
    requestAnimationFrame(() => setBooped(true));
    soundEngine.playHeart();
    statsService.track('heart', { species: pet.species, petName: pet.name });
    const x = e?.clientX || window.innerWidth / 2;
    const y = e?.clientY || window.innerHeight / 2;
    popHearts(x, y, 7);
  };

  const buildShareUrl = () => {
    if (!pet) return window.location.href;
    const url = new URL(window.location.href.split('?')[0]);
    url.searchParams.set('img', pet.url);
    url.searchParams.set('n', pet.name);
    url.searchParams.set('sp', pet.species);
    url.searchParams.set('hug', (customNote.trim() || selectedNote).slice(0, 60));
    if (fromName.trim()) url.searchParams.set('from', fromName.trim().slice(0, 24));
    return url.toString();
  };

  const handleSendHugLink = async () => {
    const shareUrl = buildShareUrl();
    const msg = `${customNote.trim() || selectedNote} 🐾`;
    statsService.track('postcard', { species: pet?.species, petName: pet?.name });

    if (navigator.share) {
      try {
        await navigator.share({ title: 'Paws & Purrs 💌', text: msg, url: shareUrl });
        setHugOpen(false);
        return;
      } catch {
        // user dismissed or unsupported — fall back to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      onNotify?.('💌');
      setTimeout(() => {
        setCopied(false);
        setHugOpen(false);
      }, 900);
    } catch {
      onNotify?.('Copy link manually');
    }
  };

  const handleDownload = async () => {
    if (!pet) return;
    statsService.track('postcard', { species: pet.species, petName: pet.name });
    const ok = await downloadPetPostcard(pet);
    onNotify?.(ok ? '💌' : 'Screenshot to share');
  };

  return (
    <div className="dreamy-root">
      {/* Soft blurred color-matched photo backdrop */}
      {pet?.url && (
        <div
          className="dreamy-backdrop"
          style={{ backgroundImage: `url("${pet.url}")` }}
          aria-hidden="true"
        />
      )}
      <div className="dreamy-tint" aria-hidden="true" />

      {/* Main dreamy Polaroid postcard */}
      <div className="dreamy-center">
        {incomingHug && (
          <div className="incoming-hug-pill">
            <span>{incomingHug.note}</span>
            {incomingHug.from && <span className="hug-from">— {incomingHug.from}</span>}
          </div>
        )}

        <article
          className={`dreamy-card ${booped ? 'is-booped' : ''}`}
          onClick={handleTapPhoto}
        >
          <div className="dreamy-photo-box">
            {loading && <div className="pet-skeleton">🌸</div>}
            {pet && (
              <img
                src={pet.url}
                alt={pet.name}
                draggable={false}
                className="dreamy-photo"
              />
            )}
          </div>

          <div className="dreamy-card-foot">
            <span className="dreamy-name">
              {pet ? `${pet.species === 'cat' ? '🐱' : '🐶'} ${pet.name}` : '···'}
            </span>
            <span className="dreamy-mood">
              {incomingHug ? 'sent just for you' : (pet?.title || '')}
            </span>
          </div>
        </article>

        {/* Clean aesthetic action pills */}
        <div className="dreamy-actions">
          <button
            className="dreamy-btn"
            onClick={(e) => handleTapPhoto(e)}
            aria-label="Love"
            title="Love"
          >
            <Heart size={19} fill="currentColor" style={{ color: 'var(--primary)' }} />
          </button>

          <button
            className="dreamy-btn dreamy-btn-hug"
            onClick={() => setHugOpen(true)}
            disabled={!pet || loading}
          >
            <Send size={16} />
            <span>Send a hug</span>
          </button>

          <button
            className="dreamy-btn"
            onClick={() => loadNext(true)}
            disabled={loading}
            aria-label="Next"
            title="Next"
          >
            <RefreshCw size={18} />
          </button>

          <button
            className="dreamy-btn"
            onClick={handleDownload}
            disabled={!pet || loading}
            aria-label="Save postcard"
            title="Save postcard"
          >
            <Download size={18} />
          </button>
        </div>
      </div>

      {/* Floating hearts burst */}
      {hearts.map((h) => (
        <span
          key={h.id}
          className="dreamy-heart-float"
          style={{
            left: h.x,
            top: h.y,
            fontSize: h.size,
            '--drift': `${h.drift}px`,
          }}
        >
          {h.emoji}
        </span>
      ))}

      {/* Send a Hug Share Sheet */}
      {hugOpen && (
        <div className="hug-modal-backdrop" onClick={() => setHugOpen(false)}>
          <div className="hug-modal" onClick={(e) => e.stopPropagation()}>
            <div className="hug-modal-head">
              <span>Send this {pet?.species === 'cat' ? 'kitten' : 'pup'} 💌</span>
              <button className="icon-btn" onClick={() => setHugOpen(false)} aria-label="Close">
                <X size={16} />
              </button>
            </div>

            <div className="hug-note-chips">
              {SWEET_NOTES.map((note) => (
                <button
                  key={note}
                  className={`hug-chip ${selectedNote === note && !customNote ? 'active' : ''}`}
                  onClick={() => {
                    setSelectedNote(note);
                    setCustomNote('');
                  }}
                >
                  {note}
                </button>
              ))}
            </div>

            <input
              type="text"
              className="hug-input"
              placeholder="Or write a tiny note..."
              maxLength={60}
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
            />

            <input
              type="text"
              className="hug-input"
              placeholder="From (optional)"
              maxLength={24}
              value={fromName}
              onChange={(e) => setFromName(e.target.value)}
            />

            <button className="action-btn primary full" onClick={handleSendHugLink}>
              {copied ? <Check size={17} /> : <Send size={17} />}
              {copied ? 'Link copied!' : 'Copy / Share Hug Link'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
