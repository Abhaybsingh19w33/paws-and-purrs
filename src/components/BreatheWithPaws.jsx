import { useEffect, useState } from 'react';
import { Play, Pause, RefreshCw } from 'lucide-react';
import { soundEngine } from '../services/soundEngine';
import { statsService } from '../services/statsService';

const PHASES = [
  { key: 'inhale', label: 'Breathe In', duration: 4, scale: 1.24, hint: 'Slowly through your nose' },
  { key: 'hold', label: 'Hold Gently', duration: 4, scale: 1.24, hint: 'Soften your shoulders' },
  { key: 'exhale', label: 'Let It Go', duration: 6, scale: 0.92, hint: 'Long, peaceful exhale' },
];

export function BreatheWithPaws({ pet, onChangePet }) {
  const [running, setRunning] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(PHASES[0].duration);
  const [completedCycles, setCompletedCycles] = useState(0);

  const phase = PHASES[phaseIdx];

  useEffect(() => {
    if (!running) return;
    soundEngine.playBreathCue(phase.key);

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;
        setPhaseIdx((idx) => {
          const nextIdx = (idx + 1) % PHASES.length;
          if (nextIdx === 0) {
            setCompletedCycles((c) => c + 1);
            statsService.track('breath', { species: pet?.species, petName: pet?.name });
          }
          setSecondsLeft(PHASES[nextIdx].duration);
          soundEngine.playBreathCue(PHASES[nextIdx].key);
          return nextIdx;
        });
        return prev;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [running, phaseIdx, pet?.species, pet?.name]);

  const toggleRun = () => {
    if (!running) {
      setRunning(true);
    } else {
      setRunning(false);
    }
  };

  return (
    <div className="breathe-panel">
      <div>
        <h2 className="breathe-title">Breathe with {pet?.name || 'Paws'}</h2>
        <p className="breathe-sub">
          Follow the gentle 4-4-6 rhythm. Match your breath to the expanding halo and let tight thoughts drift away.
        </p>
      </div>

      <div className="orb-stage">
        <div
          className="orb-halo"
          style={{
            transform: `scale(${running ? phase.scale * 1.12 : 1})`,
            transitionDuration: `${running ? phase.duration : 0.8}s`,
          }}
        />
        <div
          className="orb-photo"
          style={{
            transform: `scale(${running ? phase.scale : 1})`,
            transitionDuration: `${running ? phase.duration : 0.8}s`,
          }}
        >
          {pet ? (
            <img src={pet.url} alt={pet.name} />
          ) : (
            <div className="pet-skeleton">🐾</div>
          )}
        </div>
      </div>

      <div>
        <div className="orb-phase-pill">{running ? phase.label : 'Ready when you are'}</div>
        <div className="orb-count">
          {running ? `${secondsLeft}s · ${phase.hint}` : `${completedCycles} calming cycle${completedCycles === 1 ? '' : 's'} completed`}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
        <button className="action-btn primary" onClick={toggleRun} style={{ minWidth: 168 }}>
          {running ? <Pause size={17} /> : <Play size={17} />}
          {running ? 'Pause Rhythm' : 'Start Breathing'}
        </button>
        <button className="action-btn" onClick={onChangePet}>
          <RefreshCw size={17} /> Switch Buddy
        </button>
      </div>
    </div>
  );
}
