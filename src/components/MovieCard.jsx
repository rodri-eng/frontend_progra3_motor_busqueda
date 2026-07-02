import React from 'react';
import { Card, CardContent, Typography, Chip, IconButton, Tooltip, Box, Button } from '@mui/material';
import { Heart, Clock, Clapperboard, Users, CheckCircle } from 'lucide-react';

export default function MovieCard({ movie, isLiked, isWatchLater, onLike, onWatchLater, onViewDetails }) {
  return (
    <Card className="bg-gray-800 text-gray-100 shadow-xl border border-gray-700 hover:border-blue-500 transition-all duration-300 transform hover:-translate-y-1">
      <CardContent className="p-6">
        <div className="flex justify-between items-start mb-4">
          <div>
            <Typography variant="h5" component="h2" className="font-bold text-white mb-1">
              {movie.titulo} <span className="text-gray-400 text-lg font-normal">({movie.anio})</span>
            </Typography>
            <div className="flex flex-wrap gap-2 mt-2">
              {movie.generos.map((g, i) => {
                const genero = g.toLowerCase() === 'unknown' ? 'Desconocido' : g;
                return (
                  <Chip key={i} label={genero} size="small" className="bg-blue-900/50 text-blue-200 border border-blue-700/50 capitalize" />
                );
              })}
            </div>
          </div>
          <div className="flex gap-2">
            <Tooltip title={isWatchLater ? "Quitar de Ver más tarde" : "Añadir a Ver más tarde"}>
              <IconButton 
                onClick={() => onWatchLater(movie.id)}
                className={`transition-all duration-200 ${isWatchLater ? 'text-green-500' : 'text-gray-400 hover:text-green-400'}`}
              >
                {isWatchLater ? <CheckCircle size={24} /> : <Clock size={24} />}
              </IconButton>
            </Tooltip>
            <Tooltip title={isLiked ? "Quitar Me Gusta" : "Me Gusta"}>
              <IconButton 
                onClick={() => onLike(movie.id)}
                className={`transition-colors ${isLiked ? 'text-red-500' : 'text-gray-400 hover:text-red-400'}`}
              >
                <Heart className={isLiked ? 'fill-current' : ''} size={24} />
              </IconButton>
            </Tooltip>
          </div>
        </div>

        <Typography variant="body2" className="text-gray-300 mb-4 line-clamp-3" title={movie.sinopsis}>
          {movie.sinopsis}
        </Typography>

        <Box className="flex flex-col gap-2 mt-auto pt-4 border-t border-gray-700">
          <div className="flex items-start gap-2 text-sm text-gray-400">
            <Clapperboard size={16} className="mt-0.5 shrink-0" />
            <span className="line-clamp-1"><strong className="text-gray-300">Director:</strong> {movie.directores.join(', ')}</span>
          </div>
          <div className="flex items-start gap-2 text-sm text-gray-400">
            <Users size={16} className="mt-0.5 shrink-0" />
            <span className="line-clamp-1"><strong className="text-gray-300">Reparto:</strong> {movie.actores.join(', ')}</span>
          </div>
          
          <Button 
            variant="outlined" 
            color="primary" 
            size="small" 
            className="mt-3 w-full"
            onClick={() => onViewDetails(movie)}
          >
            Ver Detalles
          </Button>
        </Box>
      </CardContent>
    </Card>
  );
}
