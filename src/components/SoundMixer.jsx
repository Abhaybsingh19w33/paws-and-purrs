import { useState } from 'react';
import { Volume2, VolumeX, SlidersHorizontal } from 'lucide-react';
import { soundEngine } from '../services/soundEngine';

export function SoundMixer() {
  const [open, setOpen] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [levels, setLevels] = useState({ rain: 0.35, purr: 0.45, chimes: 0.25 });

  const toggleMaster = () => {
    const next = !enabled;
    setEnabled(next);
    soundEngine.setEnabled(next);
    if (next) {
      Object.entries(levels).forEach(([k, v]) => soundEngine.setAmbientLevel(k, v));
    }
  };

  const handleSlider = (channel, val) => {
    const num = Number(val);
    setLevels((prev) => ({ ...prev, [channel]: num }));
    if (!enabled && num > 0) {
      setEnabled(true);
      soundEngine.setEnabled(true);
    }
    soundEngine.setAmbientLevel(channel, num);
  };

  return (
    <div className="sound-dock">
      {open && (
        <div className="sound-popover" role="dialog" aria-label="Ambient Sound Mixer">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem' }}>
              Cozy Soundscape
            </strong>
            <button className="pill-btn" style={{ padding: '4px 10px', fontSize: '0.76rem' }} onClick={toggleMaster}>
              {enabled ? 'Mute' : 'Turn On'}
            </button>
          </div>
          <div className="sound-row">
            <span>🌧️ Soft Rain</span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={levels.rain}
              onChange={(e) => handleSlider('rain', e.target.value)}
            />
          </div>
          <div className="sound-row">
            <span>😸 Cat Purr</span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={levels.purr}
              onChange={(e) => handleSlider('purr', e.target.value)}
            />
          </div>
          <div className="sound-row">
            <span>🔔 Chimes</span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={levels.chimes}
              onChange={(e) => handleSlider('chimes', e.target.value)}
            />
          </div>
        </div>
      )}

      <div style={{ display: 'flex', gap: 8 }}>
        <button className={`sound-pill ${enabled ? 'active' : ''}`} onClick={toggleMaster}>
          {enabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
          {enabled ? 'Sounds On' : 'Cozy Sounds'}
        </button>
        <button
          className="sound-pill"
          style={{ padding: '10px 12px' }}
          onClick={() => setOpen((o) => !o)}
          aria-label="Open sound mixer"
          title="Mix rain, purrs, and chimes"
        >
          <SlidersHorizontal size={16} />
        </button>
      </div>
    </div>
  );
}
