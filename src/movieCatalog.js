const CATALOG_URL = '/wiki_movie_plots_deduped_final.csv';

let catalogPromise = null;

const normalizeText = (value = '') =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const splitList = (value) => {
  const cleaned = value?.trim() || 'unknown';
  if (cleaned.toLowerCase() === 'unknown') return ['unknown'];
  return cleaned
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
};

const parseCsvRows = (text) => {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const next = text[i + 1];

    if (char === '"') {
      if (inQuotes && next === '"') {
        field += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (char === ',' && !inQuotes) {
      row.push(field);
      field = '';
      continue;
    }

    if ((char === '\n' || char === '\r') && !inQuotes) {
      if (char === '\r' && next === '\n') i += 1;
      row.push(field);
      if (row.length > 1 || row[0]) rows.push(row);
      row = [];
      field = '';
      continue;
    }

    field += char;
  }

  if (field || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows;
};

export const tokenize = (value) => normalizeText(value).split(' ').filter(Boolean);

export const fieldMatches = (values = [], query = '') => {
  const queryTokens = tokenize(query);
  if (queryTokens.length === 0) return false;

  const list = Array.isArray(values) ? values : [values];

  return list.some((value) => {
    const normalizedValue = normalizeText(value);
    return queryTokens.every((token) => normalizedValue.includes(token));
  });
};

export const countSharedGenres = (movieA, movieB) => {
  const genresA = new Set(
    (movieA.generos || [])
      .map(normalizeText)
      .filter((genre) => genre && genre !== 'unknown'),
  );

  return (movieB.generos || []).reduce((count, genre) => {
    const normalizedGenre = normalizeText(genre);
    if (!normalizedGenre || normalizedGenre === 'unknown') return count;
    return genresA.has(normalizedGenre) ? count + 1 : count;
  }, 0);
};

export const searchCatalogByField = (catalog, query, type) => {
  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery) return [];

  if (type === 'year') {
    return catalog.filter((movie) => normalizeText(movie.anio) === normalizedQuery);
  }

  const fieldByType = {
    director: 'directores',
    cast: 'actores',
    genre: 'generos',
  };
  const field = fieldByType[type];
  if (!field) return [];

  return catalog.filter((movie) => fieldMatches(movie[field], query));
};

export const getRandomMovies = (catalog, amount = 5, excludedIds = new Set()) => {
  const candidates = catalog.filter((movie) => !excludedIds.has(movie.id));
  const shuffled = [...candidates];

  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled.slice(0, amount);
};

export const getRecommendedMovies = (catalog, likedMovies, amount = 2) => {
  const likes = Array.from(likedMovies.values());
  const likedIds = new Set(likes.map((movie) => movie.id));

  if (likes.length === 0) {
    return getRandomMovies(catalog, amount);
  }

  const likedGenreSets = likes.map((movie) =>
    new Set(
      (movie.generos || [])
        .map(normalizeText)
        .filter((genre) => genre && genre !== 'unknown'),
    ),
  );

  const scoredCandidates = catalog
    .filter((candidate) => !likedIds.has(candidate.id))
    .map((candidate) => {
      const candidateGenres = new Set(
        (candidate.generos || [])
          .map(normalizeText)
          .filter((genre) => genre && genre !== 'unknown'),
      );

      const bestSharedGenres = likedGenreSets.reduce((best, likedGenres) => {
        const sharedGenres = Array.from(candidateGenres).filter((genre) =>
          likedGenres.has(genre),
        ).length;

        return Math.max(best, sharedGenres);
      }, 0);

      return { movie: candidate, sharedGenres: bestSharedGenres };
    })
    .sort((a, b) => b.sharedGenres - a.sharedGenres || a.movie.titulo.localeCompare(b.movie.titulo));

  const selected = [];
  const selectedIds = new Set(likedIds);

  for (const minimumSharedGenres of [2, 1]) {
    for (const candidate of scoredCandidates) {
      if (selected.length >= amount) return selected;
      if (selectedIds.has(candidate.movie.id)) continue;
      if (candidate.sharedGenres >= minimumSharedGenres) {
        selected.push(candidate.movie);
        selectedIds.add(candidate.movie.id);
      }
    }
  }

  if (selected.length < amount) {
    selected.push(...getRandomMovies(catalog, amount - selected.length, selectedIds));
  }

  return selected;
};

export const loadMovieCatalog = async () => {
  if (catalogPromise) return catalogPromise;

  catalogPromise = fetch(CATALOG_URL)
    .then((response) => {
      if (!response.ok) {
        throw new Error('No se pudo cargar el catalogo de peliculas.');
      }
      return response.text();
    })
    .then((csvText) => {
      const rows = parseCsvRows(csvText);
      return rows.slice(1).map((row, index) => ({
        id: index,
        anio: row[0] || 'unknown',
        titulo: row[1] || 'unknown',
        directores: splitList(row[3]),
        actores: splitList(row[4]),
        generos: splitList(row[5]),
        sinopsis: row[7] || 'unknown',
      }));
    });

  return catalogPromise;
};
