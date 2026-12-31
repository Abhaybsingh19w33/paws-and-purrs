// Free, zero-backend, GitHub-Pages-friendly shared Visit & Interaction Analytics!
// Uses public CounterAPI (https://api.counterapi.dev) so friends visiting from
// different devices increment the exact same shared counters — with automatic
// instant localStorage persistence and graceful offline fallback.

const STORAGE_KEY = 'paws_purrs_stats_v2';
const SESSION_KEY = 'paws_purrs_session_v2';
const VISITOR_KEY = 'paws_purrs_visitor_id_v2';

const NAMESPACE = import.meta.env.VITE_COUNTER_NAMESPACE || 'paws-and-purrs-abhay';
const API_BASE = `https://api.counterapi.dev/v1/${encodeURIComponent(NAMESPACE)}`;

const DEFAULT_STATS = {
  visits: 0,
  uniqueVisitors: 0,
  totalInteractions: 0,
  interactions: {
    pet: 0,
    boop: 0,
    treat: 0,
    heart: 0,
    battle: 0,
    mystery: 0,
    postcard: 0,
    purrUnlock: 0,
  },
  speciesLove: {
    cat: 0,
    dog: 0,
  },
  activity: [],
  cloudConnected: false,
  lastUpdated: new Date().toISOString(),
};

function getVisitorId() {
  let id = localStorage.getItem(VISITOR_KEY);
  const isNew = !id;
  if (!id) {
    id = 'paw_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    localStorage.setItem(VISITOR_KEY, id);
  }
  return { id, isNew };
}

function loadLocalStats() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATS);
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(DEFAULT_STATS),
      ...parsed,
      interactions: {
        ...DEFAULT_STATS.interactions,
        ...(parsed.interactions || {}),
      },
      speciesLove: {
        ...DEFAULT_STATS.speciesLove,
        ...(parsed.speciesLove || {}),
      },
      activity: Array.isArray(parsed.activity) ? parsed.activity.slice(0, 20) : [],
    };
  } catch {
    return structuredClone(DEFAULT_STATS);
  }
}

function saveLocalStats(stats) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // ignore storage quota errors
  }
}

const ACTION_LABELS = {
  pet: 'squished & petted',
  boop: 'booped the nose of',
  treat: 'snuck a snack to',
  heart: 'fell in love with',
  battle: 'crowned',
  mystery: 'unboxed',
  postcard: 'made a postcard of',
  purrUnlock: 'unlocked mega purrs with',
};

function makeActivityEntry(type, species, petName) {
  const verb = ACTION_LABELS[type] || 'admired';
  const emoji = species === 'cat' ? '🐱' : species === 'dog' ? '🐶' : '🐾';
  const target = petName || (species === 'cat' ? 'a tiny loaf' : species === 'dog' ? 'a good pup' : 'a cutie');
  return {
    id: Math.random().toString(36).slice(2, 9),
    type,
    species: species || 'both',
    text: `${emoji} Someone ${verb} ${target}`,
    ts: new Date().toISOString(),
  };
}

async function counterFetch(key, action = 'get') {
  const path = action === 'up' ? `${API_BASE}/${key}/up` : `${API_BASE}/${key}`;
  const res = await fetch(path, { mode: 'cors', cache: 'no-store' });
  if (!res.ok) throw new Error('CounterAPI unavailable');
  const data = await res.json();
  return typeof data?.count === 'number' ? data.count : null;
}

class StatsService {
  constructor() {
    this.stats = loadLocalStats();
    this.listeners = new Set();
    this.visitRecorded = false;
  }

  subscribe(fn) {
    this.listeners.add(fn);
    fn(this.getSnapshot());
    return () => this.listeners.delete(fn);
  }

  emit() {
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => fn(snap));
  }

  getSnapshot() {
    return {
      ...this.stats,
      interactions: { ...this.stats.interactions },
      speciesLove: { ...this.stats.speciesLove },
      activity: [...this.stats.activity],
      modeInfo: this.stats.cloudConnected
        ? { mode: 'cloud', label: 'Live Shared Counter (GitHub Pages)' }
        : { mode: 'local', label: 'Local Preview Mode' },
    };
  }

  async initVisit() {
    if (this.visitRecorded) return this.getSnapshot();
    this.visitRecorded = true;

    const { isNew } = getVisitorId();
    const alreadyCountedThisSession = sessionStorage.getItem(SESSION_KEY) === '1';

    if (!alreadyCountedThisSession) {
      sessionStorage.setItem(SESSION_KEY, '1');
      this.stats.visits += 1;
      if (isNew || this.stats.uniqueVisitors === 0) {
        this.stats.uniqueVisitors += 1;
      }
      this.stats.activity.unshift({
        id: Math.random().toString(36).slice(2, 9),
        type: 'visit',
        species: 'both',
        text: '✨ A new friend arrived for cuteness',
        ts: new Date().toISOString(),
      });
      this.stats.activity = this.stats.activity.slice(0, 20);
      this.stats.lastUpdated = new Date().toISOString();
      saveLocalStats(this.stats);
      this.emit();

      // Sync visit to free public CounterAPI
      try {
        const [visits, totalInt, catCount, dogCount, uniqueCount] = await Promise.all([
          counterFetch('visits', 'up'),
          counterFetch('interactions', 'get').catch(() => null),
          counterFetch('love_cat', 'get').catch(() => null),
          counterFetch('love_dog', 'get').catch(() => null),
          isNew ? counterFetch('unique', 'up').catch(() => null) : counterFetch('unique', 'get').catch(() => null),
        ]);
        if (visits !== null) {
          this.stats.visits = Math.max(this.stats.visits, visits);
          this.stats.cloudConnected = true;
        }
        if (totalInt !== null) this.stats.totalInteractions = Math.max(this.stats.totalInteractions, totalInt);
        if (catCount !== null) this.stats.speciesLove.cat = Math.max(this.stats.speciesLove.cat, catCount);
        if (dogCount !== null) this.stats.speciesLove.dog = Math.max(this.stats.speciesLove.dog, dogCount);
        if (uniqueCount !== null) this.stats.uniqueVisitors = Math.max(this.stats.uniqueVisitors, uniqueCount);
        saveLocalStats(this.stats);
        this.emit();
      } catch {
        // graceful fallback to local counters
      }
    } else {
      // Refresh latest shared totals silently
      try {
        const [visits, totalInt, catCount, dogCount] = await Promise.all([
          counterFetch('visits', 'get'),
          counterFetch('interactions', 'get'),
          counterFetch('love_cat', 'get'),
          counterFetch('love_dog', 'get'),
        ]);
        if (visits !== null) {
          this.stats.visits = Math.max(this.stats.visits, visits);
          this.stats.cloudConnected = true;
        }
        if (totalInt !== null) this.stats.totalInteractions = Math.max(this.stats.totalInteractions, totalInt);
        if (catCount !== null) this.stats.speciesLove.cat = Math.max(this.stats.speciesLove.cat, catCount);
        if (dogCount !== null) this.stats.speciesLove.dog = Math.max(this.stats.speciesLove.dog, dogCount);
        saveLocalStats(this.stats);
        this.emit();
      } catch {
        // offline fallback
      }
    }

    return this.getSnapshot();
  }

  track(type, { species = 'both', petName = '' } = {}) {
    if (this.stats.interactions[type] === undefined) {
      this.stats.interactions[type] = 0;
    }
    this.stats.interactions[type] += 1;
    this.stats.totalInteractions += 1;

    if (species === 'cat' || species === 'dog') {
      this.stats.speciesLove[species] += 1;
    }

    if (type === 'pet' && this.stats.activity[0]?.type === 'pet') {
      this.stats.activity[0].ts = new Date().toISOString();
    } else {
      this.stats.activity.unshift(makeActivityEntry(type, species, petName));
      this.stats.activity = this.stats.activity.slice(0, 20);
    }

    this.stats.lastUpdated = new Date().toISOString();
    saveLocalStats(this.stats);
    this.emit();

    // Non-blocking sync to CounterAPI (only bump species/global on non-spammy actions or throttled)
    counterFetch('interactions', 'up')
      .then((count) => {
        if (count !== null) {
          this.stats.totalInteractions = Math.max(this.stats.totalInteractions, count);
          this.stats.cloudConnected = true;
          this.emit();
        }
      })
      .catch(() => {});

    if (species === 'cat' || species === 'dog') {
      counterFetch(`love_${species}`, 'up')
        .then((count) => {
          if (count !== null) {
            this.stats.speciesLove[species] = Math.max(this.stats.speciesLove[species], count);
            this.emit();
          }
        })
        .catch(() => {});
    }
  }

  resetLocal() {
    this.stats = structuredClone(DEFAULT_STATS);
    this.stats.visits = 1;
    this.stats.uniqueVisitors = 1;
    saveLocalStats(this.stats);
    this.emit();
  }

  exportJSON() {
    return JSON.stringify(this.getSnapshot(), null, 2);
  }
}

export const statsService = new StatsService();
