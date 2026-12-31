import { X, Download, Share2, RotateCcw, Cloud, HardDrive } from 'lucide-react';
import { statsService } from '../services/statsService';

function formatRelativeTime(iso) {
  const diff = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diff < 10) return 'just now';
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export function StatsDrawer({ stats, onClose, onNotify }) {
  const catLove = stats.speciesLove?.cat || 0;
  const dogLove = stats.speciesLove?.dog || 0;
  const totalLove = catLove + dogLove;
  const catPct = totalLove === 0 ? 50 : Math.round((catLove / totalLove) * 100);
  const dogPct = 100 - catPct;
  const isCloud = stats.modeInfo?.mode === 'cloud';

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      onNotify?.('Link copied! Share it with a friend 🐾');
    } catch {
      onNotify?.('Copy the URL from your browser bar to share!');
    }
  };

  const handleExport = () => {
    const blob = new Blob([statsService.exportJSON()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `paws-and-purrs-stats-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify?.('Stats exported as JSON');
  };

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="drawer-panel" onClick={(e) => e.stopPropagation()} aria-label="Cuteness Stats">
        <div className="drawer-header">
          <div>
            <h2 className="drawer-title">Live Love Pulse</h2>
            <div className="mode-badge" style={{ marginTop: 6 }}>
              {isCloud ? <Cloud size={12} /> : <HardDrive size={12} />}
              {stats.modeInfo?.label || 'Local Preview Mode'}
            </div>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close stats">
            <X size={18} />
          </button>
        </div>

        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-value">{stats.visits.toLocaleString()}</div>
            <div className="kpi-label">Total Visits</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-value">{stats.totalInteractions.toLocaleString()}</div>
            <div className="kpi-label">Boops &amp; Interactions</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-value">{stats.uniqueVisitors.toLocaleString()}</div>
            <div className="kpi-label">Unique Friends</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-value">{(stats.interactions.battle || 0).toLocaleString()}</div>
            <div className="kpi-label">Cuties Crowned</div>
          </div>
        </div>

        <div>
          <strong style={{ fontSize: '0.86rem' }}>Interaction Breakdown (this device)</strong>
          <div className="breakdown-grid" style={{ marginTop: 8 }}>
            <div className="breakdown-item">
              <span>👃 Nose Boops</span>
              <strong>{stats.interactions.boop || 0}</strong>
            </div>
            <div className="breakdown-item">
              <span>🤲 Squish &amp; Pets</span>
              <strong>{stats.interactions.pet || 0}</strong>
            </div>
            <div className="breakdown-item">
              <span>🍪 Snacks Given</span>
              <strong>{stats.interactions.treat || 0}</strong>
            </div>
            <div className="breakdown-item">
              <span>💖 Owwww Hearts</span>
              <strong>{stats.interactions.heart || 0}</strong>
            </div>
            <div className="breakdown-item">
              <span>🎁 Boxes Opened</span>
              <strong>{stats.interactions.mystery || 0}</strong>
            </div>
            <div className="breakdown-item">
              <span>💌 Postcards Made</span>
              <strong>{stats.interactions.postcard || 0}</strong>
            </div>
          </div>
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', fontWeight: 700 }}>
            <span>🐱 Team Cats {catPct}%</span>
            <span>Team Dogs {dogPct}% 🐶</span>
          </div>
          <div className="ratio-bar">
            <div className="ratio-cat" style={{ width: `${catPct}%` }} />
            <div className="ratio-dog" style={{ width: `${dogPct}%` }} />
          </div>
          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
            {totalLove === 0
              ? 'Boop a cat or dog to start the battle!'
              : `${catLove.toLocaleString()} cat loves · ${dogLove.toLocaleString()} dog loves`}
          </div>
        </div>

        <div>
          <strong style={{ fontSize: '0.86rem' }}>Recent Joy Feed</strong>
          <div className="activity-list" style={{ marginTop: 8 }}>
            {stats.activity.length === 0 ? (
              <div className="activity-item">No boops yet — go make someone purr!</div>
            ) : (
              stats.activity.map((item) => (
                <div key={item.id} className="activity-item">
                  <span>{item.text}</span>
                  <span className="activity-time">{formatRelativeTime(item.ts)}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 'auto' }}>
          <button className="action-btn primary" style={{ flex: 1 }} onClick={handleShare}>
            <Share2 size={16} /> Share Link
          </button>
          <button className="action-btn" onClick={handleExport} title="Export JSON">
            <Download size={16} />
          </button>
          <button
            className="action-btn"
            title="Reset local counters"
            onClick={() => {
              statsService.resetLocal();
              onNotify?.('Local stats reset');
            }}
          >
            <RotateCcw size={16} />
          </button>
        </div>
      </aside>
    </div>
  );
}
