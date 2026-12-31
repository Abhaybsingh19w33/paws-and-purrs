// Live pet photo fetching + irresistible personalities, secret thoughts, and rarities!

const CAT_NAMES = [
  'Mochi', 'Sir Waffles', 'Biscuit', 'Princess Matcha', 'Noodle', 'Pebble',
  'Miso', 'Cinnamon Roll', 'Tofu', 'Boba', 'Marshmallow', 'Dumpling',
  'Bean', 'Croissant', 'Olive', 'Pudding', 'Chai', 'Willow', 'Sunny', 'Kiki',
];

const DOG_NAMES = [
  'Barnaby', 'Buttercup', 'Teddy', 'Milo', 'Winnie', 'Muffin',
  'Captain Boop', 'Poppy', 'Otis', 'Pancake', 'Rosie', 'Archie',
  'Hazel', 'Mango', 'Koda', 'Lulu', 'Pip', 'Benny', 'Nala', 'Daisy',
];

const CAT_TITLES = [
  'Professional Sunbeam Thief',
  'Certified Bread Loaf',
  'Chief Sock Negotiator',
  'Part-Time Cloud, Full-Time Menace',
  'Senior Biscuit Kneader',
  'Head of Slow Blinks',
  'Unbothered Royalty',
  '3 AM Zoomie Athlete',
];

const DOG_TITLES = [
  '100% Pure Serotonin',
  'VP of Tail Wags',
  'Professional Belly-Rub Collector',
  'Golden Hour Enthusiast',
  'Certified Goodest Bean',
  'Senior Treat Inspector',
  'Head of Happy Tippy-Taps',
  'Emotional Support Floof',
];

const THOUGHTS = {
  cat: [
    '“I knocked your pen off the desk because it looked suspicious.”',
    '“If I fits in this tiny box, I am legally invisible.”',
    '“You have 4 seconds to give chin scritches before I pretend I don’t know you.”',
    '“Is that... crinkling cheese paper from 3 rooms away?”',
    '“I blinked slowly at you. That means I secretly adore you.”',
    '“Currently charging my purr motor to 100% for your bad day.”',
  ],
  dog: [
    '“WAIT. Are you looking at me?? Best day of my ENTIRE life.”',
    '“I brought you my soggy tennis ball. You may now solve all your problems.”',
    '“Did someone say treat? No? Okay I’ll just stare lovingly anyway.”',
    '“My ears heard a whisper of kindness. Coming in for cuddles!”',
    '“10/10 human. Would share my favorite stick with you.”',
    '“Boop my snoot and watch every worry magically vanish.”',
  ],
};

export const REACTION_POPS = [
  'mlem! 😋', 'blep! 👅', 'purrrr! ✨', 'boop! 👃', 'owwww! 🥺', 'happy bean! 💖', 'sqwish! 🐾', '10/10 floof!',
];

export const RARITIES = [
  { id: 'cozy', label: 'Cozy Loaf', color: '#8bb898', badge: '🌿', weight: 45 },
  { id: 'soft', label: 'Rare Marshmallow', color: '#e59a73', badge: '🍑', weight: 30 },
  { id: 'epic', label: 'Epic Booper', color: '#9c83c8', badge: '💜', weight: 17 },
  { id: 'legendary', label: 'Legendary Cutie', color: '#e0a526', badge: '👑', weight: 8 },
];

export const MOOD_STICKERS = [
  { id: 'sunbeam', label: 'Sunbeam Napper', emoji: '☀️' },
  { id: 'boop', label: 'Boop Approved', emoji: '👃' },
  { id: 'loaf', label: 'Perfect Loaf', emoji: '🍞' },
  { id: 'blep', label: 'Tiny Blep', emoji: '👅' },
  { id: 'zoomie', label: 'Happy Zoomies', emoji: '⚡' },
  { id: 'cuddle', label: 'Cuddle Puddle', emoji: '🧸' },
  { id: 'snack', label: 'Treat Goblin', emoji: '🍪' },
  { id: 'purr', label: 'Purr Engine', emoji: '💗' },
  { id: 'sleepy', label: 'Sleepy Bean', emoji: '😴' },
  { id: 'royalty', label: 'Fluffy Royalty', emoji: '👑' },
];

const FALLBACK_PETS = [
  { species: 'cat', url: 'https://cdn2.thecatapi.com/images/0XYvRd7oD.jpg', name: 'Mochi', breed: 'Cozy Companion' },
  { species: 'dog', url: 'https://images.dog.ceo/breeds/retriever-golden/n02099601_100.jpg', name: 'Barnaby', breed: 'Golden Retriever' },
  { species: 'cat', url: 'https://cdn2.thecatapi.com/images/MTY3ODIyMQ.jpg', name: 'Princess Matcha', breed: 'Sunbeam Napper' },
  { species: 'dog', url: 'https://images.dog.ceo/breeds/corgi-cardigan/n02113186_1030.jpg', name: 'Sir Waffles', breed: 'Corgi' },
  { species: 'cat', url: 'https://cdn2.thecatapi.com/images/bpc.jpg', name: 'Biscuit', breed: 'Purr Specialist' },
  { species: 'dog', url: 'https://images.dog.ceo/breeds/pomeranian/n02112018_3382.jpg', name: 'Teddy', breed: 'Pomeranian' },
  { species: 'cat', url: 'https://cdn2.thecatapi.com/images/6qi.jpg', name: 'Willow', breed: 'Soft Friend' },
  { species: 'dog', url: 'https://images.dog.ceo/breeds/beagle/n02088364_11136.jpg', name: 'Poppy', breed: 'Beagle' },
];

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

function rollRarity() {
  const r = Math.random() * 100;
  let acc = 0;
  for (const tier of RARITIES) {
    acc += tier.weight;
    if (r <= acc) return tier;
  }
  return RARITIES[0];
}

function formatDogBreed(url) {
  try {
    const part = url.split('/breeds/')[1]?.split('/')[0] || '';
    if (!part) return 'Good Pup';
    return part
      .split('-')
      .reverse()
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  } catch {
    return 'Good Pup';
  }
}

function enrichPet(base) {
  const isCat = base.species === 'cat';
  const sticker = pick(MOOD_STICKERS);
  return {
    ...base,
    id: base.id || `${base.species}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: base.name || pick(isCat ? CAT_NAMES : DOG_NAMES),
    title: pick(isCat ? CAT_TITLES : DOG_TITLES),
    thought: pick(THOUGHTS[base.species]),
    rarity: rollRarity(),
    sticker,
    floofScore: (92 + Math.random() * 7.9).toFixed(1),
  };
}

export async function fetchPet(filter = 'both') {
  const species = filter === 'both' ? (Math.random() < 0.5 ? 'cat' : 'dog') : filter;

  try {
    if (species === 'cat') {
      const res = await fetch('https://api.thecatapi.com/v1/images/search?size=med&mime_types=jpg,png', {
        cache: 'no-store',
      });
      if (!res.ok) throw new Error('Cat API error');
      const data = await res.json();
      const item = data?.[0];
      if (!item?.url) throw new Error('Empty cat payload');
      return enrichPet({ species: 'cat', url: item.url, breed: 'Cozy Cat' });
    }
    const res = await fetch('https://dog.ceo/api/breeds/image/random', { cache: 'no-store' });
    if (!res.ok) throw new Error('Dog API error');
    const data = await res.json();
    if (!data?.message) throw new Error('Empty dog payload');
    return enrichPet({ species: 'dog', url: data.message, breed: formatDogBreed(data.message) });
  } catch {
    const pool = FALLBACK_PETS.filter((p) => (filter === 'both' ? true : p.species === filter));
    return enrichPet({ ...pick(pool.length ? pool : FALLBACK_PETS) });
  }
}

export async function fetchPetBatch(count = 8, filter = 'both') {
  const results = [];
  if (filter === 'both') {
    const half = Math.ceil(count / 2);
    const [cats, dogs] = await Promise.allSettled([
      fetch(`https://api.thecatapi.com/v1/images/search?limit=${half}&size=med&mime_types=jpg,png`).then((r) => r.json()),
      fetch(`https://dog.ceo/api/breeds/image/random/${count - half}`).then((r) => r.json()),
    ]);
    if (cats.status === 'fulfilled' && Array.isArray(cats.value)) {
      cats.value.forEach((c) => {
        if (c?.url) results.push(enrichPet({ species: 'cat', url: c.url, breed: 'Cozy Cat' }));
      });
    }
    if (dogs.status === 'fulfilled' && Array.isArray(dogs.value?.message)) {
      dogs.value.message.forEach((url) => {
        results.push(enrichPet({ species: 'dog', url, breed: formatDogBreed(url) }));
      });
    }
  } else if (filter === 'cat') {
    try {
      const data = await fetch(`https://api.thecatapi.com/v1/images/search?limit=${count}&size=med&mime_types=jpg,png`).then((r) => r.json());
      if (Array.isArray(data)) {
        data.forEach((c) => {
          if (c?.url) results.push(enrichPet({ species: 'cat', url: c.url, breed: 'Cozy Cat' }));
        });
      }
    } catch {
      // fallback below
    }
  } else {
    try {
      const data = await fetch(`https://dog.ceo/api/breeds/image/random/${count}`).then((r) => r.json());
      if (Array.isArray(data?.message)) {
        data.message.forEach((url) => {
          results.push(enrichPet({ species: 'dog', url, breed: formatDogBreed(url) }));
        });
      }
    } catch {
      // fallback below
    }
  }

  while (results.length < count) {
    const pool = FALLBACK_PETS.filter((p) => (filter === 'both' ? true : p.species === filter));
    results.push(enrichPet({ ...pick(pool.length ? pool : FALLBACK_PETS) }));
  }

  for (let i = results.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [results[i], results[j]] = [results[j], results[i]];
  }

  // Ensure every card in the batch has a unique cute name
  const usedCatNames = new Set();
  const usedDogNames = new Set();
  return results.slice(0, count).map((pet) => {
    const pool = pet.species === 'cat' ? CAT_NAMES : DOG_NAMES;
    const used = pet.species === 'cat' ? usedCatNames : usedDogNames;
    let name = pet.name;
    if (used.has(name)) {
      const available = pool.filter((n) => !used.has(n));
      if (available.length) name = pick(available);
    }
    used.add(name);
    return { ...pet, name };
  });
}
