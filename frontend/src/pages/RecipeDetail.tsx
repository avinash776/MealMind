import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../lib/api';
import { Box, Typography, Chip, Stack, Card, CardMedia, CardContent, Button, Divider, LinearProgress, Tooltip, TextField, Rating, Paper, IconButton, Avatar } from '@mui/material';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import NavigateBeforeIcon from '@mui/icons-material/NavigateBefore';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import StarIcon from '@mui/icons-material/Star';
import RestaurantMenuIcon from '@mui/icons-material/RestaurantMenu';
import { motion } from 'framer-motion';
import { useGrocery } from '../store/useGrocery';

export default function RecipeDetail() {
  const { id } = useParams();
  const [recipe, setRecipe] = useState<any>();
  const [stepIdx, setStepIdx] = useState(0);
  const [timer, setTimer] = useState<number>(0);
  const [feedback, setFeedback] = useState<any[]>([]);
  const [rating, setRating] = useState<number | null>(4);
  const [comment, setComment] = useState('');
  const [subInput, setSubInput] = useState('');
  const [subs, setSubs] = useState<string[]>([]);
  const grocery = useGrocery();
  const [aiQ, setAiQ] = useState('');
  const [aiA, setAiA] = useState('');

  useEffect(() => { (async () => {
    const { data } = await api.get(`/recipes/${id}`);
    setRecipe(data);
    const fb = await api.get(`/feedback/${id}`);
    setFeedback(fb.data);
  })(); }, [id]);

  useEffect(() => {
    if (!recipe) return;
    setTimer((recipe.steps?.[stepIdx]?.minutes || 0) * 60);
  }, [recipe, stepIdx]);

  useEffect(() => {
    if (!timer) return;
    const int = setInterval(() => setTimer(t => (t>0? t-1 : 0)), 1000);
    return () => clearInterval(int);
  }, [timer]);

  if (!recipe) return (
    <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
      <LinearProgress sx={{ width: 300 }} />
    </Box>
  );

  const current = recipe.steps?.[stepIdx];
  const mm = Math.floor(timer/60).toString().padStart(2,'0');
  const ss = (timer%60).toString().padStart(2,'0');

  return (
    <Box sx={{ maxWidth: 1200, mx: 'auto' }}>
      {/* Hero Section */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        <Card sx={{ 
          mb: 4, 
          borderRadius: 4,
          overflow: 'hidden',
          boxShadow: '0 8px 30px rgba(0,0,0,0.12)'
        }}>
          <Box sx={{ position: 'relative' }}>
            <CardMedia 
              component="img" 
              height={400} 
              image={recipe.image} 
              sx={{
                objectFit: 'cover'
              }}
            />
            <Box sx={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              background: 'linear-gradient(transparent, rgba(0,0,0,0.5))',
              p: 4
            }}>
              <Typography variant="h3" color="white" fontWeight={400} mb={2}>
                {recipe.title}
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                {recipe.diets?.map((d: string) => (
                  <Chip 
                    key={d} 
                    label={d} 
                    sx={{ 
                      bgcolor: 'success.main',
                      color: 'white',
                      fontWeight: 500
                    }} 
                  />
                ))}
                <Chip 
                  icon={<AccessTimeIcon />} 
                  label={`${recipe.totalTime} min`}
                  sx={{ 
                    bgcolor: 'primary.main',
                    color: 'white',
                    fontWeight: 500
                  }}
                />
                <Tooltip title={`Calories: ${recipe.nutrition?.cal} | Protein: ${recipe.nutrition?.protein}g | Carbs: ${recipe.nutrition?.carbs}g | Fat: ${recipe.nutrition?.fat}g`}>
                  <Chip 
                    label="Nutrition Info"
                    sx={{ 
                      bgcolor: 'rgba(255,255,255,0.2)',
                      color: 'white',
                      fontWeight: 500,
                      backdropFilter: 'blur(10px)'
                    }}
                  />
                </Tooltip>
              </Stack>
            </Box>
          </Box>
        </Card>
      </motion.div>

      <Stack direction={{ xs: 'column', lg: 'row' }} spacing={4}>
        {/* Ingredients Panel */}
        <Box sx={{ flex: 1 }}>
          <Paper sx={{ 
            p: 4, 
            borderRadius: 3,
            border: '1px solid #e8eaed',
            height: 'fit-content',
            position: 'sticky',
            top: 20
          }}>
            <Stack direction="row" alignItems="center" spacing={2} mb={3}>
              <RestaurantMenuIcon color="primary" />
              <Typography variant="h5" fontWeight={500}>
                Ingredients
              </Typography>
            </Stack>
            
            <Stack spacing={2} mb={3}>
              {recipe.ingredients?.map((ing: any, idx: number) => (
                <Box key={idx} sx={{ 
                  p: 2, 
                  border: '1px solid #e8eaed',
                  borderRadius: 2,
                  '&:hover': {
                    bgcolor: 'grey.50'
                  }
                }}>
                  <Typography variant="body1" fontWeight={500}>
                    {ing.qty} {ing.unit} {ing.name}
                  </Typography>
                  {ing.note && (
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                      {ing.note}
                    </Typography>
                  )}
                </Box>
              ))}
            </Stack>
            
            <Button 
              variant="contained" 
              startIcon={<ShoppingCartIcon />} 
              fullWidth
              size="large"
              onClick={() => {
                recipe.ingredients?.forEach((ing: any) => 
                  grocery.add({ 
                    name: ing.name, 
                    qty: ing.qty || 1, 
                    unit: ing.unit || '', 
                    notes: ing.note ? [ing.note] : [] 
                  })
                );
              }}
              sx={{
                py: 2,
                borderRadius: 2,
                fontSize: '1rem',
                fontWeight: 500
              }}
            >
              Add All to Grocery List
            </Button>
          </Paper>
        </Box>

        {/* Instructions Panel */}
        <Box sx={{ flex: 2 }}>
          <Stack spacing={3}>
            {/* Current Step */}
            <Paper sx={{ 
              p: 4, 
              borderRadius: 3,
              border: '2px solid #4285f4',
              background: 'linear-gradient(135deg, #e8f0fe 0%, #fff 100%)'
            }}>
              <Stack direction="row" alignItems="center" spacing={2} mb={2}>
                <Avatar sx={{ bgcolor: 'primary.main' }}>
                  {stepIdx + 1}
                </Avatar>
                <Box>
                  <Typography variant="h6" fontWeight={500}>
                    Step {stepIdx + 1} of {recipe.steps?.length || 0}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Cooking Instructions
                  </Typography>
                </Box>
              </Stack>
              
              <Typography variant="h6" mb={3} sx={{ lineHeight: 1.6 }}>
                {current?.text}
              </Typography>
              
              <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap" useFlexGap>
                <Chip 
                  icon={<AccessTimeIcon />} 
                  label={`${mm}:${ss}`}
                  color={timer > 0 ? 'warning' : 'default'}
                  sx={{ 
                    fontSize: '1rem',
                    fontWeight: 500,
                    px: 2,
                    height: 40
                  }}
                />
                <Button 
                  variant="outlined" 
                  startIcon={<RestartAltIcon />}
                  onClick={() => setTimer((current?.minutes || 0) * 60)}
                >
                  Reset Timer
                </Button>
                <Button 
                  variant="outlined" 
                  startIcon={<NavigateBeforeIcon />}
                  disabled={stepIdx <= 0} 
                  onClick={() => setStepIdx(i => i - 1)}
                >
                  Previous
                </Button>
                <Button 
                  variant="contained" 
                  endIcon={<NavigateNextIcon />}
                  disabled={stepIdx >= (recipe.steps?.length || 1) - 1} 
                  onClick={() => setStepIdx(i => i + 1)}
                >
                  Next Step
                </Button>
              </Stack>
            </Paper>

            {/* Ingredient Substitution */}
            <Paper sx={{ 
              p: 4, 
              borderRadius: 3,
              border: '1px solid #e8eaed'
            }}>
              <Stack direction="row" alignItems="center" spacing={2} mb={3}>
                <SwapHorizIcon color="primary" />
                <Typography variant="h6" fontWeight={500}>
                  Ingredient Substitutions
                </Typography>
              </Stack>
              
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} mb={2}>
                <TextField 
                  label="Enter ingredient to substitute" 
                  value={subInput} 
                  onChange={e => setSubInput(e.target.value)}
                  fullWidth
                  variant="outlined"
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
                />
                <Button 
                  variant="contained" 
                  onClick={async () => { 
                    const { data } = await api.post('/ai/substitute', { 
                      ingredient: subInput, 
                      diet: recipe.diets?.[0] 
                    }); 
                    setSubs(data.suggestions); 
                  }}
                  sx={{ minWidth: 140, borderRadius: 2 }}
                >
                  Get Suggestions
                </Button>
              </Stack>
              
              {subs.length > 0 && (
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                  {subs.map(s => (
                    <Chip 
                      key={s} 
                      label={s} 
                      color="primary" 
                      variant="outlined"
                      sx={{ borderRadius: 2 }}
                    />
                  ))}
                </Stack>
              )}
            </Paper>

            {/* Rating & Feedback */}
            <Paper sx={{ 
              p: 4, 
              borderRadius: 3,
              border: '1px solid #e8eaed'
            }}>
              <Stack direction="row" alignItems="center" spacing={2} mb={3}>
                <StarIcon color="primary" />
                <Typography variant="h6" fontWeight={500}>
                  Rate This Recipe
                </Typography>
              </Stack>
              
              <Stack spacing={3}>
                <Box>
                  <Typography variant="body2" color="text.secondary" mb={1}>
                    Your Rating
                  </Typography>
                  <Rating 
                    value={rating} 
                    onChange={(_, v) => setRating(v)}
                    size="large"
                  />
                </Box>
                
                <TextField 
                  label="Share your thoughts" 
                  value={comment} 
                  onChange={e => setComment(e.target.value)} 
                  multiline 
                  rows={3}
                  fullWidth
                  variant="outlined"
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
                />
                
                <Button 
                  variant="contained" 
                  onClick={async () => { 
                    const { data } = await api.post('/feedback', { 
                      recipeId: id, 
                      rating, 
                      comment 
                    }); 
                    setFeedback(f => [data, ...f]); 
                    setComment(''); 
                    setRating(4);
                  }}
                  sx={{ borderRadius: 2, alignSelf: 'flex-start' }}
                >
                  Submit Review
                </Button>
                
                {feedback.length > 0 && (
                  <>
                    <Divider />
                    <Typography variant="subtitle1" fontWeight={500}>
                      Community Reviews
                    </Typography>
                    <Stack spacing={2}>
                      {feedback.slice(0, 5).map(f => (
                        <Box key={f.id} sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 2 }}>
                          <Stack direction="row" alignItems="center" spacing={1} mb={1}>
                            <Rating value={f.rating} readOnly size="small" />
                            <Typography variant="caption" color="text.secondary">
                              {new Date(f.createdAt).toLocaleDateString()}
                            </Typography>
                          </Stack>
                          <Typography variant="body2">
                            {f.comment}
                          </Typography>
                        </Box>
                      ))}
                    </Stack>
                  </>
                )}
              </Stack>
            </Paper>

            {/* AI Assistant */}
            <Paper sx={{ 
              p: 4, 
              borderRadius: 3,
              border: '1px solid #e8eaed',
              background: 'linear-gradient(135deg, #f3e5f5 0%, #fff 100%)'
            }}>
              <Stack direction="row" alignItems="center" spacing={2} mb={3}>
                <SmartToyIcon color="primary" />
                <Typography variant="h6" fontWeight={500}>
                  AI Cooking Assistant
                </Typography>
              </Stack>
              
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} mb={2}>
                <TextField 
                  fullWidth 
                  label="Ask me anything about this recipe" 
                  value={aiQ} 
                  onChange={e => setAiQ(e.target.value)} 
                  placeholder="How can I make it spicier? Can I use different cooking method?"
                  variant="outlined"
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
                />
                <Button 
                  variant="contained" 
                  onClick={async () => { 
                    const { data } = await api.post('/ai/complete', { 
                      prompt: `${recipe.title}: ${aiQ}` 
                    }); 
                    setAiA(data.text); 
                  }}
                  sx={{ minWidth: 100, borderRadius: 2 }}
                >
                  Ask AI
                </Button>
              </Stack>
              
              {aiA && (
                <Box sx={{ 
                  p: 3, 
                  bgcolor: 'white', 
                  borderRadius: 2,
                  border: '1px solid #e8eaed'
                }}>
                  <Typography variant="body1" sx={{ lineHeight: 1.6 }}>
                    {aiA}
                  </Typography>
                </Box>
              )}
            </Paper>
          </Stack>
        </Box>
      </Stack>
    </Box>
  );
}
