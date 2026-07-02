import React from 'react';
import { Box, Typography, Button, Chip, Grid, Paper, Divider } from '@mui/material';
import { ArrowLeft, Film, Calendar, Clapperboard, Users, Heart, Clock, Info, Globe, ExternalLink, CheckCircle } from 'lucide-react';

export default function MovieDetails({ movie, onBack, isLiked, isWatchLater, onLike, onWatchLater }) {
  if (!movie) return null;

  return (
    <Box className="animate-fade-in pb-12">
      {/* Botón Volver */}
      <Button 
        onClick={onBack} 
        startIcon={<ArrowLeft size={20} />} 
        className="mb-6 text-gray-400 hover:text-white"
        color="inherit"
      >
        Volver a Resultados
      </Button>

      {/* Encabezado Principal */}
      <Box className="bg-gray-800 rounded-2xl p-8 mb-8 border border-gray-700 shadow-xl relative overflow-hidden">
        {/* Un elemento decorativo de fondo */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/10 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none"></div>

        <Grid container spacing={4} alignItems="center">
          <Grid item xs={12} md={8}>
            <div className="flex items-center gap-3 mb-2">
              <Film className="text-blue-500" size={32} />
              <Typography variant="h3" component="h1" className="font-bold text-white tracking-tight">
                {movie.titulo}
              </Typography>
            </div>
            
            <div className="flex items-center gap-4 text-gray-400 mb-6">
              <div className="flex items-center gap-1">
                <Calendar size={18} />
                <Typography variant="subtitle1">{movie.anio}</Typography>
              </div>
              <span>•</span>
              <div className="flex items-center gap-1">
                <Globe size={18} />
                <Typography variant="subtitle1" className="capitalize">{movie.origen || 'Desconocido'}</Typography>
              </div>
              <span>•</span>
              <div className="flex flex-wrap gap-2">
                {movie.generos.map((g, i) => {
                  const genero = g.toLowerCase() === 'unknown' ? 'Desconocido' : g;
                  return (
                    <Chip key={i} label={genero} size="small" className="bg-blue-900/40 text-blue-300 border border-blue-700/50 capitalize" />
                  );
                })}
              </div>
            </div>

            <div className="flex gap-4">
              <Button 
                onClick={() => onLike(movie.id)} 
                variant={isLiked ? "contained" : "outlined"} 
                color="error"
                startIcon={<Heart size={20} className={isLiked ? "fill-current" : ""} />}
                className={isLiked ? "shadow-lg shadow-red-500/30" : ""}
              >
                {isLiked ? 'Me Gusta' : 'Dar Like'}
              </Button>
              <Button 
                onClick={() => onWatchLater(movie.id)} 
                variant={isWatchLater ? "contained" : "outlined"} 
                color={isWatchLater ? "success" : "primary"}
                startIcon={isWatchLater ? <CheckCircle size={20} /> : <Clock size={20} />}
                className={isWatchLater ? "bg-green-600 hover:bg-green-700 text-white" : ""}
              >
                {isWatchLater ? 'En Ver más tarde' : 'Ver más tarde'}
              </Button>
            </div>
          </Grid>
        </Grid>
      </Box>

      {/* Secciones de Información */}
      <Grid container spacing={4}>
        {/* Superior: Sinopsis */}
        <Grid item xs={12}>
          <Paper className="bg-gray-800 p-6 rounded-xl border border-gray-700 shadow-lg">
            <Typography variant="h5" className="text-white font-semibold mb-4 flex items-center gap-2">
              <Info className="text-blue-400" size={24} />
              Sinopsis
            </Typography>
            <Divider className="bg-gray-700 mb-4" />
            <Typography variant="body1" className="text-gray-300 leading-relaxed text-lg mb-2">
              {movie.sinopsis}
            </Typography>
            
            {movie.wikiPage && movie.wikiPage !== "unknown" && (
              <div className="pt-4 mt-4 border-t border-gray-700/50">
                <a 
                  href={movie.wikiPage} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-blue-400 hover:text-blue-300 transition-colors w-fit"
                >
                  <ExternalLink size={18} />
                  <Typography variant="body2">Leer artículo completo en Wikipedia</Typography>
                </a>
              </div>
            )}
          </Paper>
        </Grid>

        {/* Inferior Izquierda: Dirección */}
        <Grid item xs={12} md={4}>
          <Paper className="bg-gray-800 p-6 rounded-xl border border-gray-700 shadow-lg h-full">
            <Typography variant="h5" className="text-white font-semibold mb-4 flex items-center gap-2">
              <Clapperboard className="text-purple-400" size={24} />
              Dirección
            </Typography>
            <Divider className="bg-gray-700 mb-4" />
            <div className="flex flex-col gap-3">
              {movie.directores.length > 0 ? movie.directores.map((director, i) => (
                <div key={i} className="flex items-center gap-2 bg-gray-700/30 p-2 rounded-lg">
                  <div className="w-2 h-2 rounded-full bg-purple-500"></div>
                  <Typography variant="body1" className="text-gray-200 font-medium">
                    {director}
                  </Typography>
                </div>
              )) : (
                <Typography variant="body2" className="text-gray-500 italic">No disponible</Typography>
              )}
            </div>
          </Paper>
        </Grid>

        {/* Inferior Derecha: Reparto Principal */}
        <Grid item xs={12} md={8}>
          <Paper className="bg-gray-800 p-6 rounded-xl border border-gray-700 shadow-lg h-full">
            <Typography variant="h5" className="text-white font-semibold mb-4 flex items-center gap-2">
              <Users className="text-green-400" size={24} />
              Reparto Principal
            </Typography>
            <Divider className="bg-gray-700 mb-4" />
            <div className="flex flex-wrap gap-2 mt-2">
              {movie.actores.length > 0 ? movie.actores.map((actor, i) => (
                <Chip 
                  key={i} 
                  label={actor} 
                  variant="outlined" 
                  className="text-gray-300 border-gray-600 hover:bg-gray-700 transition-colors py-4 px-1 text-sm" 
                />
              )) : (
                <Typography variant="body2" className="text-gray-500 italic">No disponible</Typography>
              )}
            </div>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}
