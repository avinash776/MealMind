import { useEffect, useState } from 'react';
import api from '../lib/api';
import { Box, Card, CardMedia, CardContent, Typography, Chip, TextField, MenuItem, Stack, Tooltip, IconButton, Paper, InputAdornment, Fade } from '@mui/material';
import { Link } from 'react-router-dom';
import FavoriteIcon from '@mui/icons-material/Favorite';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import SearchIcon from '@mui/icons-material/Search';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import { motion } from 'framer-motion';
import { useAuth } from '../store/useAuth';

export default function Discover() {
  const [recipes, setRecipes] = useState<any[]>([]);
  const [q, setQ] = useState('');
  const [diet, setDiet] = useState('');
  const [cuisine, setCuisine] = useState('');
  const [maxTime, setMaxTime] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const { token } = useAuth();
  const [favIds, setFavIds] = useState<string[]>([]);

  useEffect(() => { fetchRecipes(); }, []);
  useEffect(() => { if (token) fetchFavorites(); }, [token]);

  async function fetchRecipes() {
    const { data } = await api.get('/recipes');
    setRecipes(data);
  }
  async function fetchFavorites(){
    try { const { data } = await api.get('/user/favorites'); setFavIds(data.map((x:any)=>x.recipeId)); } catch {}
  }

  const filtered = recipes;

  return (
    <Box sx={{ maxWidth: 1200, mx: 'auto' }}>
      {/* Header Section */}
      <Box sx={{ mb: 4, textAlign: 'center' }}>
        <Typography variant="h3" fontWeight={400} color="text.primary" mb={2}>
          Discover Recipes
        </Typography>
        <Typography variant="h6" color="text.secondary" fontWeight={400}>
          Find delicious recipes tailored to your taste and dietary preferences
        </Typography>
      </Box>

      {/* Search and Filters */}
      <Paper sx={{ 
        p: 4, 
        mb: 4, 
        borderRadius: 4,
        border: '1px solid #e8eaed',
        background: '#ffffff',
        boxShadow: 'none'
      }}>
        <Stack spacing={4}>
          {/* Search Header */}
          <Box>
            <Typography variant="h6" fontWeight={500} mb={1} color="text.primary">
              🔍 Find Your Perfect Recipe
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Search through our collection of delicious recipes
            </Typography>
          </Box>

          {/* Main Search */}
          <TextField
            placeholder="Search recipes, ingredients, or cuisines..."
            value={q}
            onChange={e => setQ(e.target.value)}
            fullWidth
            variant="outlined"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon color="primary" sx={{ fontSize: 24 }} />
                </InputAdornment>
              ),
            }}
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: 3,
                bgcolor: 'white',
                fontSize: '1.1rem',
                minHeight: 56,
                boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
                '&:hover .MuiOutlinedInput-notchedOutline': {
                  borderColor: 'primary.main',
                  borderWidth: '2px'
                },
                '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                  borderColor: 'primary.main',
                  borderWidth: '2px',
                  boxShadow: '0 0 0 3px rgba(66, 133, 244, 0.1)'
                }
              }
            }}
          />
          
          {/* Filter Section */}
          <Box>
            <Typography variant="subtitle1" fontWeight={500} mb={2} color="text.primary">
              🎯 Filter Options
            </Typography>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} flexWrap="wrap" useFlexGap>
              <TextField 
                select 
                label="Diet Preference" 
                value={diet} 
                onChange={e => setDiet(e.target.value)} 
                sx={{ 
                  minWidth: { sm: 160 },
                  '& .MuiOutlinedInput-root': { 
                    borderRadius: 3,
                    bgcolor: 'white',
                    boxShadow: '0 1px 5px rgba(0,0,0,0.05)',
                    '&:hover fieldset': {
                      borderColor: 'primary.main'
                    }
                  }
                }}
              >
                <MenuItem value="">All Diets</MenuItem>
                <MenuItem value="vegan">🌱 Vegan</MenuItem>
                <MenuItem value="vegetarian">🥬 Vegetarian</MenuItem>
                <MenuItem value="gluten-free">🌾 Gluten-Free</MenuItem>
              </TextField>
              
              <TextField 
                select 
                label="Difficulty Level" 
                value={difficulty} 
                onChange={e => setDifficulty(e.target.value)} 
                sx={{ 
                  minWidth: { sm: 160 },
                  '& .MuiOutlinedInput-root': { 
                    borderRadius: 3,
                    bgcolor: 'white',
                    boxShadow: '0 1px 5px rgba(0,0,0,0.05)',
                    '&:hover fieldset': {
                      borderColor: 'primary.main'
                    }
                  }
                }}
              >
                <MenuItem value="">All Levels</MenuItem>
                <MenuItem value="easy">👨‍🍳 Easy</MenuItem>
                <MenuItem value="medium">🔥 Medium</MenuItem>
                <MenuItem value="hard">🏆 Hard</MenuItem>
              </TextField>
              
              <TextField 
                select 
                label="Cuisine Type" 
                value={cuisine} 
                onChange={e => setCuisine(e.target.value)} 
                sx={{ 
                  minWidth: { sm: 180 },
                  '& .MuiOutlinedInput-root': { 
                    borderRadius: 3,
                    bgcolor: 'white',
                    boxShadow: '0 1px 5px rgba(0,0,0,0.05)',
                    '&:hover fieldset': {
                      borderColor: 'primary.main'
                    }
                  }
                }}
              >
                <MenuItem value="">All Cuisines</MenuItem>
                {Array.from(new Set(recipes.map((r: any) => r.cuisine))).filter(Boolean).map((c: string) => (
                  <MenuItem key={c} value={c}>🍽️ {c}</MenuItem>
                ))}
              </TextField>
            
              <TextField 
                label="Max Cooking Time" 
                value={maxTime} 
                onChange={e => setMaxTime(e.target.value)} 
                type="number"
                placeholder="minutes"
                sx={{ 
                  minWidth: { sm: 200 },
                  '& .MuiOutlinedInput-root': { 
                    borderRadius: 3,
                    bgcolor: 'white',
                    boxShadow: '0 1px 5px rgba(0,0,0,0.05)',
                    '&:hover fieldset': {
                      borderColor: 'primary.main'
                    }
                  }
                }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <AccessTimeIcon color="primary" />
                    </InputAdornment>
                  ),
                }}
              />
            </Stack>
          </Box>
        </Stack>
      </Paper>

      {/* Results Header */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" fontWeight={500} color="text.primary" mb={1}>
          Recipe Collection
        </Typography>
        <Typography variant="body1" color="text.secondary">
          {(() => {
            const filtered = recipes.filter(r => (!q || r.title.toLowerCase().includes(q.toLowerCase()) || r.ingredients.some((i: any) => i.name.toLowerCase().includes(q.toLowerCase())))
              && (!diet || r.diets?.includes(diet))
              && (!cuisine || r.cuisine === cuisine)
              && (!maxTime || r.totalTime <= Number(maxTime))
              && (!difficulty || r.difficulty === difficulty)
            );
            return `Showing ${filtered.length} of ${recipes.length} recipes`;
          })()}
        </Typography>
      </Box>

      {/* Recipe Grid */}
      <Box sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)', xl: 'repeat(4, 1fr)' },
        gap: 4
      }}>
        {filtered.filter(r => (!q || r.title.toLowerCase().includes(q.toLowerCase()) || r.ingredients.some((i: any) => i.name.toLowerCase().includes(q.toLowerCase())))
          && (!diet || r.diets?.includes(diet))
          && (!cuisine || r.cuisine === cuisine)
          && (!maxTime || r.totalTime <= Number(maxTime))
          && (!difficulty || r.difficulty === difficulty)
        ).map((r, index) => (
          <motion.div
            key={r.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: index * 0.05 }}
          >
            <Card 
              component={Link} 
              to={`/recipe/${r.id}`} 
              sx={{ 
                textDecoration: 'none', 
                position: 'relative',
                height: '100%',
                borderRadius: 3,
                border: '1px solid #e8eaed',
                overflow: 'hidden',
                background: 'linear-gradient(135deg, #ffffff 0%, #f8f9fa 100%)',
                transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                '&:hover': { 
                  transform: 'translateY(-12px)', 
                  boxShadow: '0 20px 60px rgba(0,0,0,0.15)',
                  borderColor: 'primary.main',
                  '& .recipe-image': {
                    transform: 'scale(1.08)'
                  },
                  '& .recipe-overlay': {
                    opacity: 1
                  }
                }
              }}
            >
              <Box sx={{ 
                position: 'relative',
                overflow: 'hidden', 
                borderRadius: '12px 12px 0 0',
                height: 240
              }}>
                <CardMedia 
                  component="img" 
                  image={r.image || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1200&q=60'} 
                  height={240}
                  className="recipe-image"
                  sx={{
                    transition: 'transform 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                    objectFit: 'cover',
                    width: '100%'
                  }}
                />
                
                {/* Gradient Overlay */}
                <Box 
                  className="recipe-overlay"
                  sx={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'linear-gradient(135deg, rgba(66, 133, 244, 0.8) 0%, rgba(52, 168, 83, 0.6) 100%)',
                    opacity: 0,
                    transition: 'opacity 0.3s ease',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <Typography 
                    variant="h6" 
                    color="white" 
                    fontWeight={600}
                    sx={{ textAlign: 'center', px: 2 }}
                  >
                    View Recipe
                  </Typography>
                </Box>

                {/* Difficulty Badge */}
                {r.difficulty && (
                  <Chip
                    label={r.difficulty.toUpperCase()}
                    size="small"
                    sx={{
                      position: 'absolute',
                      top: 12,
                      right: 12,
                      bgcolor: r.difficulty === 'easy' ? 'success.main' : 
                               r.difficulty === 'medium' ? 'warning.main' : 'error.main',
                      color: 'white',
                      fontWeight: 600,
                      fontSize: '0.7rem'
                    }}
                  />
                )}
              </Box>
              
              <CardContent sx={{ p: 3, flex: 1, display: 'flex', flexDirection: 'column' }}>
                <Typography 
                  variant="h6" 
                  color="text.primary" 
                  fontWeight={600}
                  sx={{ 
                    mb: 1,
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                    lineHeight: 1.3
                  }}
                >
                  {r.title}
                </Typography>

                {/* Cuisine */}
                <Typography 
                  variant="body2" 
                  color="text.secondary" 
                  sx={{ mb: 2, fontStyle: 'italic' }}
                >
                  {r.cuisine} Cuisine
                </Typography>
                
                {/* Nutrition Info */}
                <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
                  <Box sx={{ textAlign: 'center' }}>
                    <Typography variant="h6" color="primary.main" fontWeight={600}>
                      {r.nutrition?.cal || '—'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      calories
                    </Typography>
                  </Box>
                  <Box sx={{ textAlign: 'center' }}>
                    <Typography variant="h6" color="success.main" fontWeight={600}>
                      {r.nutrition?.protein || '—'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      protein
                    </Typography>
                  </Box>
                  <Box sx={{ textAlign: 'center' }}>
                    <Typography variant="h6" color="warning.main" fontWeight={600}>
                      {r.totalTime}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      minutes
                    </Typography>
                  </Box>
                </Stack>
                
                {/* Tags */}
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 'auto' }}>
                  {r.diets?.slice(0, 2).map((d: string) => (
                    <Chip 
                      key={d} 
                      label={d} 
                      size="small" 
                      sx={{ 
                        bgcolor: 'success.light',
                        color: 'success.contrastText',
                        fontWeight: 500,
                        borderRadius: 3,
                        fontSize: '0.7rem'
                      }} 
                    />
                  ))}
                  {r.tags?.slice(0, 1).map((tag: string) => (
                    <Chip 
                      key={tag}
                      label={tag} 
                      size="small" 
                      sx={{ 
                        bgcolor: 'info.light',
                        color: 'info.contrastText',
                        fontWeight: 500,
                        borderRadius: 3,
                        fontSize: '0.7rem'
                      }} 
                    />
                  ))}
                </Stack>
              </CardContent>
              
              {/* Favorite Button */}
              {token && (
                <IconButton 
                  aria-label="Add to favorites" 
                  sx={{ 
                    position: 'absolute', 
                    top: 12, 
                    right: 12, 
                    bgcolor: 'rgba(255,255,255,0.9)',
                    backdropFilter: 'blur(10px)',
                    boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
                    '&:hover': {
                      bgcolor: 'rgba(255,255,255,1)',
                      transform: 'scale(1.1)'
                    }
                  }} 
                  onClick={async (e) => {
                    e.preventDefault(); 
                    e.stopPropagation(); 
                    await api.post('/user/favorites', { recipeId: r.id }); 
                    fetchFavorites();
                  }}
                >
                  {favIds.includes(r.id) ? 
                    <FavoriteIcon sx={{ color: '#ea4335' }} /> : 
                    <FavoriteBorderIcon sx={{ color: '#5f6368' }} />
                  }
                </IconButton>
              )}
            </Card>
          </motion.div>
        ))}
      </Box>

      {/* Empty State */}
      {filtered.filter(r => (!q || r.title.toLowerCase().includes(q.toLowerCase()) || r.ingredients.some((i: any) => i.name.toLowerCase().includes(q.toLowerCase())))
        && (!diet || r.diets?.includes(diet))
        && (!cuisine || r.cuisine === cuisine)
        && (!maxTime || r.totalTime <= Number(maxTime))
        && (!difficulty || r.difficulty === difficulty)
      ).length === 0 && (
        <Paper sx={{ 
          p: 6, 
          textAlign: 'center', 
          borderRadius: 3, 
          border: '1px solid #e8eaed' 
        }}>
          <RestaurantIcon sx={{ fontSize: 60, color: 'grey.400', mb: 2 }} />
          <Typography variant="h6" color="text.secondary" mb={1}>
            No recipes found
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Try adjusting your search criteria or browse all recipes
          </Typography>
        </Paper>
      )}
    </Box>
  );
}
