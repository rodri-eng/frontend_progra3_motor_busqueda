import React, { useCallback, useEffect, useState } from 'react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { CssBaseline, Container, Tabs, Tab, Box, TextField, Button, Typography, InputAdornment, Select, MenuItem, Divider } from '@mui/material';
import { Search as SearchIcon, Film, Heart, Clock, Sparkles } from 'lucide-react';
import MovieCard from './components/MovieCard';
import MovieDetails from './components/MovieDetails';
import { getRecommendedMovies, loadMovieCatalog, searchCatalogByField } from './movieCatalog';

const fieldSearchTypes = new Set(['director', 'cast', 'genre', 'year']);

const searchTypeLabels = {
  text: 'texto',
  director: 'director',
  cast: 'reparto',
  genre: 'género',
  year: 'año',
};

const darkTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: '#3b82f6', // blue-500
    },
    background: {
      default: '#111827', // gray-900
      paper: '#1f2937', // gray-800
    },
  },
});

export default function App() {
  const [currentTab, setCurrentTab] = useState(0); // 0: Buscar, 1: Ver más tarde, 2: Likes, 3: Recomendadas
  const [searchQuery, setSearchQuery] = useState('');
  const [searchType, setSearchType] = useState('text');
  const [activeSearch, setActiveSearch] = useState({ query: '', type: 'text' });
  
  // LocalStorage persistence for objects
  const [likedMovies, setLikedMovies] = useState(() => {
    const saved = localStorage.getItem('likedMoviesV2');
    return saved ? new Map(JSON.parse(saved)) : new Map();
  });
  
  const [watchLaterMovies, setWatchLaterMovies] = useState(() => {
    const saved = localStorage.getItem('watchLaterMoviesV2');
    return saved ? new Map(JSON.parse(saved)) : new Map();
  });

  useEffect(() => {
    localStorage.setItem('likedMoviesV2', JSON.stringify(Array.from(likedMovies.entries())));
  }, [likedMovies]);

  useEffect(() => {
    localStorage.setItem('watchLaterMoviesV2', JSON.stringify(Array.from(watchLaterMovies.entries())));
  }, [watchLaterMovies]);

  const [searchResults, setSearchResults] = useState([]);
  const [totalMatches, setTotalMatches] = useState(0);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [movieCatalog, setMovieCatalog] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogError, setCatalogError] = useState('');
  const [recommendedMovies, setRecommendedMovies] = useState([]);
  const [recommendationsLoading, setRecommendationsLoading] = useState(false);

  const ensureMovieCatalog = useCallback(async () => {
    if (movieCatalog.length > 0) return movieCatalog;

    setCatalogLoading(true);
    setCatalogError('');
    try {
      const catalog = await loadMovieCatalog();
      setMovieCatalog(catalog);
      return catalog;
    } catch (err) {
      console.error('Error cargando catalogo:', err);
      setCatalogError('No se pudo cargar el catalogo local de peliculas.');
      return [];
    } finally {
      setCatalogLoading(false);
    }
  }, [movieCatalog]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setActiveSearch({ query: searchQuery, type: searchType });
    setCurrentTab(0); // Moverse a tab de búsqueda
  };

  const toggleLike = (movie) => {
    setLikedMovies(prev => {
      const next = new Map(prev);
      if (next.has(movie.id)) next.delete(movie.id);
      else next.set(movie.id, movie);
      return next;
    });
  };

  const toggleWatchLater = (movie) => {
    setWatchLaterMovies(prev => {
      const next = new Map(prev);
      if (next.has(movie.id)) next.delete(movie.id);
      else next.set(movie.id, movie);
      return next;
    });
  };

  // Fetch real data from Node.js backend
  useEffect(() => {
    if (!activeSearch.query) {
      setSearchResults([]);
      setTotalMatches(0);
      return;
    }

    const fetchInitial = async () => {
      setLoading(true);
      setSearchResults([]); // Limpiar resultados anteriores para mostrar el spinner
      setTotalMatches(0);
      setErrorMsg('');
      try {
        if (fieldSearchTypes.has(activeSearch.type)) {
          const catalog = await ensureMovieCatalog();
          const filteredResults = searchCatalogByField(catalog, activeSearch.query, activeSearch.type);

          setSearchResults(filteredResults.slice(0, 5));
          setTotalMatches(filteredResults.length);
          return;
        }

        const response = await fetch(`http://localhost:3000/api/search?q=${encodeURIComponent(activeSearch.query)}&type=${activeSearch.type}&offset=0&limit=5`);
        const data = await response.json();
        if (response.status === 503) {
            setErrorMsg(data.error);
            setSearchResults([]);
            setTotalMatches(0);
        } else {
            setSearchResults(data.peliculas || []);
            setTotalMatches(data.totalCoincidencias || 0);
        }
      } catch (err) {
        console.error("Error buscando:", err);
        setErrorMsg("Error conectando con el motor de búsqueda en C++. Asegúrate de que el backend (Node.js) esté corriendo.");
      } finally {
        setLoading(false);
      }
    };

    fetchInitial();
  }, [activeSearch, ensureMovieCatalog]);

  const loadMore = async () => {
    setLoading(true);
    try {
      const offset = searchResults.length;
      if (fieldSearchTypes.has(activeSearch.type)) {
        const catalog = await ensureMovieCatalog();
        const filteredResults = searchCatalogByField(catalog, activeSearch.query, activeSearch.type);

        setSearchResults(prev => [...prev, ...filteredResults.slice(offset, offset + 5)]);
        setTotalMatches(filteredResults.length);
        return;
      }

      const response = await fetch(`http://localhost:3000/api/search?q=${encodeURIComponent(activeSearch.query)}&type=${activeSearch.type}&offset=${offset}&limit=5`);
      const data = await response.json();
      if (data.peliculas) {
        setSearchResults(prev => [...prev, ...data.peliculas]);
      }
    } catch (err) {
      console.error("Error buscando más:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (currentTab !== 3 || selectedMovie) return;

    let isCancelled = false;

    const loadRecommendations = async () => {
      setRecommendationsLoading(true);
      try {
        const catalog = await ensureMovieCatalog();
        if (isCancelled) return;

        const amount = likedMovies.size > 0 ? 2 : 5;
        setRecommendedMovies(getRecommendedMovies(catalog, likedMovies, amount));
      } finally {
        if (!isCancelled) setRecommendationsLoading(false);
      }
    };

    loadRecommendations();

    return () => {
      isCancelled = true;
    };
  }, [currentTab, ensureMovieCatalog, likedMovies, selectedMovie]);


  const renderVerMasTarde = () => {
    const watchLaterArray = Array.from(watchLaterMovies.values());
    
    return (
      <div>
        <Typography variant="h5" className="text-white font-bold mb-4 flex items-center gap-2">
          <Clock className="text-yellow-500" />
          Tu lista de Ver más tarde
        </Typography>
        <Divider className="bg-gray-700 mb-6" />
        
        {watchLaterArray.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
            {watchLaterArray.map((movie) => (
              <MovieCard 
                key={movie.id} 
                movie={movie} 
                isLiked={likedMovies.has(movie.id)}
                isWatchLater={true}
                onLike={() => toggleLike(movie)}
                onWatchLater={() => toggleWatchLater(movie)}
                onViewDetails={setSelectedMovie}
              />
            ))}
          </div>
        ) : (
          <div className="p-8 bg-gray-800/50 rounded-xl border border-gray-700 text-center">
            <Typography className="text-gray-400">Aún no has guardado ninguna película para ver más tarde.</Typography>
          </div>
        )}
      </div>
    );
  };

  const renderBusqueda = () => {
    return (
      <div>
        <Box component="form" onSubmit={handleSearch} className="mb-10 flex flex-col sm:flex-row gap-4 max-w-4xl mx-auto">
          <Select
            value={searchType}
            onChange={(e) => setSearchType(e.target.value)}
            className="bg-gray-800 text-white min-w-[240px]"
            sx={{
              color: 'white',
              '.MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.23)' },
              '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'white' },
              '& .MuiSvgIcon-root': { color: 'white' }
            }}
          >
            <MenuItem value="text">Palabra Clave (Todo)</MenuItem>
            <MenuItem value="director">Director</MenuItem>
            <MenuItem value="cast">Reparto</MenuItem>
            <MenuItem value="genre">Género</MenuItem>
            <MenuItem value="year">Año</MenuItem>
          </Select>
          <TextField
            fullWidth
            variant="outlined"
            placeholder={
              searchType === 'text'
                ? "Buscar por título, sinopsis..."
                : searchType === 'director'
                  ? 'Ej: Christopher Nolan'
                  : searchType === 'cast'
                    ? 'Ej: Keanu Reeves'
                    : searchType === 'genre'
                      ? 'Ej: horror'
                      : 'Ej: 1999'
            }
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon className="text-gray-400" />
                  </InputAdornment>
                ),
                className: "bg-gray-800 text-white"
              }
            }}
          />
          <Button 
            type="submit" 
            variant="contained" 
            color="primary"
            size="large"
            disabled={loading && searchResults.length === 0}
            className="px-8 shadow-blue-500/20"
          >
            {loading && searchResults.length === 0 ? 'Buscando...' : 'Buscar'}
          </Button>
        </Box>

        <div className="mb-6 flex justify-between items-center">
          <Typography variant="h6" className="text-gray-300 font-medium">
            {activeSearch.query ? `Resultados por ${searchTypeLabels[activeSearch.type]} para "${activeSearch.query}"` : 'Busca una película para comenzar'}
          </Typography>
          {activeSearch.query && (
            <Typography variant="body2" className="text-gray-500">
              {totalMatches} coincidencias encontradas
            </Typography>
          )}
        </div>

        {errorMsg && (
          <div className="mb-6 p-4 bg-red-900/50 border border-red-500 rounded-lg text-red-200">
            {errorMsg}
          </div>
        )}

        {loading && searchResults.length === 0 ? (
           <div className="text-center py-20 bg-gray-800 rounded-xl border border-gray-700">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
              <Typography variant="h6" className="text-gray-400">Consultando al Árbol de Sufijos (C++)...</Typography>
           </div>
        ) : searchResults.length > 0 ? (
          <div className="flex flex-col gap-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
              {searchResults.map((movie) => (
                <MovieCard 
                  key={movie.id} 
                  movie={movie} 
                  isLiked={likedMovies.has(movie.id)}
                  isWatchLater={watchLaterMovies.has(movie.id)}
                  onLike={() => toggleLike(movie)}
                  onWatchLater={() => toggleWatchLater(movie)}
                  onViewDetails={setSelectedMovie}
                />
              ))}
            </div>
            
            {searchResults.length < totalMatches && (
              <div className="flex justify-center mt-4 mb-8">
                <Button 
                  variant="outlined" 
                  color="primary"
                  size="large"
                  disabled={loading}
                  onClick={loadMore}
                  className="px-8 border-blue-500/50 hover:border-blue-400"
                >
                  {loading ? 'Cargando...' : 'Ver siguientes 5 coincidencias'}
                </Button>
              </div>
            )}
          </div>
        ) : activeSearch.query ? (
          <div className="text-center py-20 bg-gray-800 rounded-xl border border-gray-700">
            <Film size={48} className="mx-auto text-gray-600 mb-4" />
            <Typography variant="h6" className="text-gray-400">No se encontraron películas</Typography>
            <Typography variant="body2" className="text-gray-500 mt-2">Intenta con otros términos de búsqueda</Typography>
          </div>
        ) : null}
      </div>
    );
  };

  const renderLikes = () => {
    const likesArray = Array.from(likedMovies.values());
    return (
      <div>
        <Typography variant="h5" className="text-white font-bold mb-4 flex items-center gap-2">
          <Heart className="text-red-500" />
          Mis Películas Favoritas
        </Typography>
        <Divider className="bg-gray-700 mb-6" />
        
        {likesArray.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
            {likesArray.map((movie) => (
              <MovieCard 
                key={movie.id} 
                movie={movie} 
                isLiked={true}
                isWatchLater={watchLaterMovies.has(movie.id)}
                onLike={() => toggleLike(movie)}
                onWatchLater={() => toggleWatchLater(movie)}
                onViewDetails={setSelectedMovie}
              />
            ))}
          </div>
        ) : (
          <div className="p-8 bg-gray-800/50 rounded-xl border border-gray-700 text-center">
            <Typography className="text-gray-400">Aún no has dado Like a ninguna película.</Typography>
          </div>
        )}
      </div>
    );
  };

  const renderRecomendadas = () => {
    const hasLikes = likedMovies.size > 0;

    return (
      <div>
        <Typography variant="h5" className="text-white font-bold mb-4 flex items-center gap-2">
          <Sparkles className="text-blue-400" />
          Películas Recomendadas
        </Typography>
        <Divider className="bg-gray-700 mb-6" />

        {catalogError && (
          <div className="mb-6 p-4 bg-red-900/50 border border-red-500 rounded-lg text-red-200">
            {catalogError}
          </div>
        )}

        {recommendationsLoading || catalogLoading ? (
          <div className="text-center py-20 bg-gray-800 rounded-xl border border-gray-700">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
            <Typography variant="h6" className="text-gray-400">Preparando recomendaciones...</Typography>
          </div>
        ) : recommendedMovies.length > 0 ? (
          <>
            <Typography variant="body2" className="text-gray-400 mb-6">
              {hasLikes
                ? 'Priorizamos películas con al menos 2 géneros en común con tus likes.'
                : 'Aún no tienes likes, así que te mostramos opciones aleatorias.'}
            </Typography>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
              {recommendedMovies.map((movie) => (
                <MovieCard
                  key={movie.id}
                  movie={movie}
                  isLiked={likedMovies.has(movie.id)}
                  isWatchLater={watchLaterMovies.has(movie.id)}
                  onLike={() => toggleLike(movie)}
                  onWatchLater={() => toggleWatchLater(movie)}
                  onViewDetails={setSelectedMovie}
                />
              ))}
            </div>
          </>
        ) : (
          <div className="p-8 bg-gray-800/50 rounded-xl border border-gray-700 text-center">
            <Typography className="text-gray-400">
              {hasLikes
                ? 'No encontramos películas con al menos 2 géneros iguales a tus likes.'
                : 'No hay películas disponibles para recomendar.'}
            </Typography>
          </div>
        )}
      </div>
    );
  };

  return (
    <ThemeProvider theme={darkTheme}>
      <CssBaseline />
      <div className="min-h-screen bg-gray-900 text-gray-100 pb-12">
        {/* Header */}
        <header className="bg-gray-800 border-b border-gray-700 pt-6 pb-2 sticky top-0 z-10 shadow-lg">
          <Container maxWidth="lg">
            <div className="flex items-center gap-3 mb-6">
              <Film className="text-blue-500" size={32} />
              <Typography variant="h4" component="h1" className="font-bold text-white tracking-tight">
                Motor de Búsqueda
              </Typography>
            </div>
            
            {!selectedMovie && (
              <Tabs 
                value={currentTab} 
                onChange={(e, newValue) => setCurrentTab(newValue)}
                textColor="primary"
                indicatorColor="primary"
                variant="scrollable"
                scrollButtons="auto"
                className="border-gray-700"
              >
                <Tab icon={<SearchIcon size={20} />} iconPosition="start" label="Buscar" />
                <Tab icon={<Clock size={20} />} iconPosition="start" label={`Ver más tarde (${watchLaterMovies.size})`} />
                <Tab icon={<Heart size={20} />} iconPosition="start" label={`Mis Likes (${likedMovies.size})`} />
                <Tab icon={<Sparkles size={20} />} iconPosition="start" label="Recomendadas" />
              </Tabs>
            )}
          </Container>
        </header>

        <Container maxWidth="lg" className="pt-8">
          {selectedMovie ? (
            <MovieDetails 
              movie={selectedMovie} 
              onBack={() => setSelectedMovie(null)} 
              isLiked={likedMovies.has(selectedMovie.id)}
              isWatchLater={watchLaterMovies.has(selectedMovie.id)}
              onLike={() => toggleLike(selectedMovie)}
              onWatchLater={() => toggleWatchLater(selectedMovie)}
            />
          ) : (
            <>
              {currentTab === 0 && renderBusqueda()}
              {currentTab === 1 && renderVerMasTarde()}
              {currentTab === 2 && renderLikes()}
              {currentTab === 3 && renderRecomendadas()}
            </>
          )}
        </Container>
      </div>
    </ThemeProvider>
  );
}
