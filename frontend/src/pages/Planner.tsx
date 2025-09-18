import { useEffect, useState, useMemo } from 'react';
import { Box, Card, CardContent, Typography, Stack, Button, Chip, Alert, Divider, Paper, IconButton, Tooltip, TextField, MenuItem, Dialog, DialogTitle, DialogContent, DialogActions, Fab, LinearProgress, Zoom, Fade, Slide, Container, Grid, FormControl, InputLabel, Select, OutlinedInput, Checkbox, FormControlLabel, Badge } from '@mui/material';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import RestaurantMenuIcon from '@mui/icons-material/RestaurantMenu';
import SaveIcon from '@mui/icons-material/Save';
import AnalyticsIcon from '@mui/icons-material/Analytics';
import AddIcon from '@mui/icons-material/Add';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import AutoFixHighIcon from '@mui/icons-material/AutoFixHigh';
import TipsAndUpdatesIcon from '@mui/icons-material/TipsAndUpdates';
import RefreshIcon from '@mui/icons-material/Refresh';
import dayjs from 'dayjs';
import { DndContext, useDraggable, useDroppable } from '@dnd-kit/core';
import type { DragEndEvent } from '@dnd-kit/core';
import { usePlanner } from '../store/usePlanner';
import { Link } from 'react-router-dom';
import api from '../lib/api';
import { useAuth } from '../store/useAuth';
import { BarChart, Bar, XAxis, YAxis, Tooltip as RTooltip, ResponsiveContainer } from 'recharts';
import { motion } from 'framer-motion';

const slots = ['breakfast','lunch','dinner','snack'] as const;

export default function Planner() {
  const { user } = useAuth();
  const { weekStartISO, slots: planSlots, setSlots, load, save } = usePlanner();
  const start = dayjs(weekStartISO);
  const days = [...Array(7)].map((_,i)=> start.add(i,'day').format('YYYY-MM-DD'));
  const [recipes, setRecipes] = useState<any[]>([]);
  const [aiDialogOpen, setAiDialogOpen] = useState(false);
  const [browseDialogOpen, setBrowseDialogOpen] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<{day: string, slot: string} | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [smartMode, setSmartMode] = useState(true); // True = fill empty slots, False = create new plan
  const [aiPreferences, setAiPreferences] = useState({
    diet: '',
    maxTime: '',
    cuisine: '',
    excludeIngredients: ''
  });
  const [aiSuggestion, setAiSuggestion] = useState('');
  const [tipDialogOpen, setTipDialogOpen] = useState(false);

  useEffect(()=>{ if(user) load(); }, [weekStartISO, user]);
  useEffect(()=>{ (async()=>{ const { data } = await api.get('/recipes'); setRecipes(data); })(); }, []);

  const generateAIMealPlan = async () => {
    setAiLoading(true);
    try {
      if (smartMode && getEmptySlots().length > 0) {
        // Smart fill mode - only fill empty slots
        await suggestRecipesForEmptySlots();
        setAiSuggestion(`🎯 Smart fill completed! Added balanced recipes to ${getEmptySlots().length} empty meal slots.`);
      } else {
        // Full meal plan generation
        const { data } = await api.post('/ai/mealplan', {
          weekStartISO,
          diet: aiPreferences.diet || undefined,
          maxTime: aiPreferences.maxTime ? Number(aiPreferences.maxTime) : undefined
        });
        
        if (data.plan) {
          setSlots(data.plan);
          setAiSuggestion('🎉 AI has generated your complete personalized meal plan! Check out the suggested recipes for each day.');
        }
      }
    } catch (error: any) {
      setAiSuggestion(`❌ Error generating meal plan: ${error.message}`);
    } finally {
      setAiLoading(false);
      setAiDialogOpen(false);
    }
  };

  const getAITip = async () => {
    setAiLoading(true);
    try {
      const emptySlots = getEmptySlots();
      const nutritionBalance = analyzeNutritionBalance();
      const totalSlots = days.length * slots.length;
      const filledSlots = totalSlots - emptySlots.length;
      const completionPercentage = Math.round((filledSlots / totalSlots) * 100);
      
      const context = {
        completionPercentage,
        emptySlots: emptySlots.length,
        nutritionBalance,
        preferences: aiPreferences,
        daysFilled: Object.keys(planSlots).length
      };
      
      const prompt = `As a meal planning expert, provide personalized advice based on this meal plan status:
      
      Completion: ${completionPercentage}% (${filledSlots}/${totalSlots} slots filled)
      Empty slots: ${emptySlots.length}
      Current nutrition: ${JSON.stringify(nutritionBalance)}
      User preferences: ${JSON.stringify(aiPreferences)}
      
      Give one specific, actionable tip for improving their meal plan. Focus on:
      - Nutrition balance if calories/protein/carbs seem off
      - Meal prep efficiency if they have many recipes
      - Filling empty slots with complementary meals
      - Variety and ingredient optimization
      
      Keep it conversational and under 80 words. Start with an emoji.`;
      
      const { data } = await api.post('/ai/complete', { prompt });
      setAiSuggestion(data.text);
      setTipDialogOpen(true);
    } catch (error: any) {
      setAiSuggestion(`❌ Error getting AI tip: ${error.message}`);
      setTipDialogOpen(true);
    } finally {
      setAiLoading(false);
    }
  };

  const getEmptySlots = () => {
    const emptySlots: Array<{day: string, slot: string}> = [];
    days.forEach(day => {
      slots.forEach(slot => {
        const daySlots = (planSlots as any)[day] || {};
        const slotRecipes = daySlots[slot];
        if (!slotRecipes || (Array.isArray(slotRecipes) && slotRecipes.length === 0)) {
          emptySlots.push({ day, slot });
        }
      });
    });
    return emptySlots;
  };

  const autoFillEmptySlots = () => {
    setAiLoading(true);
    try {
      const emptySlots = getEmptySlots();
      if (emptySlots.length === 0) {
        setAiSuggestion('✅ All meal slots are already filled!');
        setAiLoading(false);
        return;
      }

      const newSlots = { ...planSlots };
      
      emptySlots.forEach(({ day, slot }) => {
        // Filter recipes based on meal type preferences
        let suitableRecipes = recipes.filter(recipe => {
          // Basic meal type filtering
          if (slot === 'breakfast') {
            return recipe.title.toLowerCase().includes('breakfast') || 
                   recipe.title.toLowerCase().includes('pancake') ||
                   recipe.title.toLowerCase().includes('oatmeal') ||
                   recipe.title.toLowerCase().includes('toast') ||
                   recipe.totalTime <= 20;
          } else if (slot === 'snack') {
            return recipe.totalTime <= 15 || 
                   recipe.title.toLowerCase().includes('snack') ||
                   recipe.title.toLowerCase().includes('smoothie');
          } else {
            return recipe.totalTime >= 20; // lunch and dinner
          }
        });

        // If no suitable recipes found, use all recipes
        if (suitableRecipes.length === 0) {
          suitableRecipes = recipes;
        }

        // Randomly select a recipe
        if (suitableRecipes.length > 0) {
          const randomRecipe = suitableRecipes[Math.floor(Math.random() * suitableRecipes.length)];
          
          if (!newSlots[day]) newSlots[day] = {};
          newSlots[day][slot] = [randomRecipe.id];
        }
      });

      setSlots(newSlots);
      setAiSuggestion(`🎉 Auto-filled ${emptySlots.length} empty meal slots with suitable recipes!`);
    } catch (error) {
      console.error('Error auto-filling slots:', error);
      setAiSuggestion('❌ Error occurred while auto-filling meal slots.');
    } finally {
      setAiLoading(false);
    }
  };

  const analyzeNutritionBalance = () => {
    const currentNutrition = { calories: 0, protein: 0, carbs: 0, fat: 0 };
    let totalRecipes = 0;

    Object.values(planSlots).forEach((daySlots: any) => {
      Object.values(daySlots).forEach((slotRecipes: any) => {
        if (Array.isArray(slotRecipes)) {
          slotRecipes.forEach(recipeId => {
            const recipe = recipes.find(r => r.id === recipeId);
            if (recipe?.nutrition) {
              currentNutrition.calories += recipe.nutrition.cal || 0;
              currentNutrition.protein += recipe.nutrition.protein || 0;
              currentNutrition.carbs += recipe.nutrition.carbs || 0;
              currentNutrition.fat += recipe.nutrition.fat || 0;
              totalRecipes++;
            }
          });
        }
      });
    });

    return { ...currentNutrition, totalRecipes };
  };

  const addRecipeToSlot = (recipeId: string, day: string, slot: string) => {
    const current = { ...(planSlots[day] || {}) } as any;
    current[slot] = Array.isArray(current[slot]) ? [...current[slot], recipeId] : [recipeId];
    setSlots({ ...planSlots, [day]: current });
    
    const recipe = recipes.find(r => r.id === recipeId);
    setAiSuggestion(`✅ Added "${recipe?.title}" to ${day} ${slot}!`);
  };

  const openBrowseDialog = (day: string, slot: string) => {
    setSelectedSlot({ day, slot });
    setBrowseDialogOpen(true);
  };

  const suggestRecipesForEmptySlots = async () => {
    setAiLoading(true);
    try {
      const emptySlots = getEmptySlots();
      if (emptySlots.length === 0) {
        setAiSuggestion('🎉 Your meal plan is complete! All slots are filled.');
        return;
      }

      const nutritionBalance = analyzeNutritionBalance();
      const availableRecipes = recipes.map(r => ({ 
        id: r.id, 
        title: r.title, 
        cuisine: r.cuisine, 
        tags: r.tags,
        nutrition: r.nutrition,
        totalTime: r.totalTime,
        difficulty: r.difficulty
      }));

      const prompt = `As a nutrition expert, suggest balanced recipes for these empty meal slots: ${JSON.stringify(emptySlots)}. 
      
      Current nutrition totals: ${JSON.stringify(nutritionBalance)}
      Available recipes: ${JSON.stringify(availableRecipes.slice(0, 20))} // Limit for prompt size
      User preferences: ${JSON.stringify(aiPreferences)}
      
      Focus on:
      1. Meal timing appropriateness (light breakfast, substantial lunch, balanced dinner)
      2. Nutrition balance across the week
      3. Variety in cuisines and ingredients
      4. Cooking time constraints if specified
      
      Return a JSON object with suggestions: {"YYYY-MM-DD-mealtype": "recipe-id"} format.
      Example: {"2024-12-25-breakfast": "r-overnight-oats"}`;
      
      const { data } = await api.post('/ai/complete', { prompt });
      
      // Try to parse AI response as JSON
      try {
        const suggestions = JSON.parse(data.text.replace(/```json|```/g, '').trim());
        let appliedCount = 0;
        
        Object.entries(suggestions).forEach(([daySlot, recipeId]) => {
          const parts = daySlot.split('-');
          if (parts.length >= 4) {
            const day = parts.slice(0, 3).join('-'); // YYYY-MM-DD
            const slot = parts.slice(3).join('-'); // meal type
            
            if (days.includes(day) && slots.includes(slot as any)) {
              const recipe = recipes.find(r => r.id === recipeId);
              if (recipe) {
                const current = { ...(planSlots[day] || {}) } as any;
                current[slot] = Array.isArray(current[slot]) ? [...current[slot], recipeId] : [recipeId as string];
                setSlots({ ...planSlots, [day]: current });
                appliedCount++;
              }
            }
          }
        });
        
        setAiSuggestion(`🤖 Applied ${appliedCount} balanced AI recipe suggestions to your meal plan! Focus on nutrition variety and meal timing.`);
      } catch (parseError) {
        // If JSON parsing fails, apply fallback logic
        const randomRecipes = availableRecipes.sort(() => Math.random() - 0.5).slice(0, emptySlots.length);
        let appliedCount = 0;
        
        emptySlots.forEach((emptySlot, index) => {
          if (randomRecipes[index]) {
            const current = { ...(planSlots[emptySlot.day] || {}) } as any;
            current[emptySlot.slot] = Array.isArray(current[emptySlot.slot]) 
              ? [...current[emptySlot.slot], randomRecipes[index].id] 
              : [randomRecipes[index].id];
            setSlots({ ...planSlots, [emptySlot.day]: current });
            appliedCount++;
          }
        });
        
        setAiSuggestion(`🤖 Applied ${appliedCount} recipe suggestions to your meal plan! (Fallback mode - check AI response for details)`);
      }
    } catch (error: any) {
      setAiSuggestion(`❌ Error getting recipe suggestions: ${error.message}`);
    } finally {
      setAiLoading(false);
    }
  };

  function onDrop(e: DragEndEvent) {
    const overId = e.over?.id as string | undefined;
    if (!overId) return;
    const activeId = e.active.id as string;
    if (!activeId.startsWith('recipe-')) return;
    const recId = activeId.replace('recipe-','');
    const parts = overId.split('|'); // drop|YYYY-MM-DD|slot
    if (parts.length !== 3) return;
    const day = parts[1];
    const slot = parts[2] as any;
    const current = { ...(planSlots[day] || {}) } as any;
    const list = current[slot];
    const nextArr = Array.isArray(list) ? [...list, recId] : (list ? [list, recId] : [recId]);
    current[slot] = nextArr;
    setSlots({ ...planSlots, [day]: current });
  }

  const nutritionData = useMemo(()=>{
    const map = Object.fromEntries(recipes.map(r=>[r.id,r]));
    const totals = { cal:0, protein:0, carbs:0, fat:0 } as any;
    for (const day of Object.keys(planSlots)) {
      for (const s of Object.keys(planSlots[day]||{})) {
        const ids = (planSlots as any)[day]?.[s] as any;
        const arr = Array.isArray(ids) ? ids : (ids ? [ids] : []);
        for (const id of arr) {
          const r = map[id];
          if (!r) continue;
          totals.cal += r.nutrition?.cal||0;
          totals.protein += r.nutrition?.protein||0;
          totals.carbs += r.nutrition?.carbs||0;
          totals.fat += r.nutrition?.fat||0;
        }
      }
    }
    return [
      { name:'Calories', value: totals.cal },
      { name:'Protein', value: totals.protein },
      { name:'Carbs', value: totals.carbs },
      { name:'Fat', value: totals.fat }
    ];
  }, [planSlots, recipes]);

  if (!user) return (
    <Paper sx={{ 
      maxWidth: 600, 
      mx: 'auto', 
      mt: 8, 
      p: 6, 
      textAlign: 'center',
      borderRadius: 3
    }}>
      <RestaurantMenuIcon sx={{ fontSize: 60, color: 'primary.main', mb: 2 }} />
      <Typography variant="h5" fontWeight={400} mb={2}>
        Sign in to Plan Your Meals
      </Typography>
      <Typography variant="body1" color="text.secondary" mb={3}>
        Create personalized weekly meal plans and track your nutrition goals.
      </Typography>
      <Button variant="contained" component={Link} to="/profile" size="large">
        Sign In
      </Button>
    </Paper>
  );

  return (
    <Box sx={{ maxWidth: 1200, mx: 'auto' }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
          <Box>
            <Typography variant="h3" fontWeight={400} color="text.primary">
              Weekly Meal Planner
            </Typography>
            <Typography variant="h6" color="text.secondary" fontWeight={400}>
              {start.format('MMM D')} - {start.add(6, 'day').format('MMM D, YYYY')}
            </Typography>
            
            {/* Progress Indicator */}
            <Box sx={{ mt: 2, maxWidth: 400 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
                <Typography variant="body2" color="text.secondary">
                  Meal Plan Progress
                </Typography>
                <Typography variant="body2" color="primary.main" fontWeight={500}>
                  {(() => {
                    const totalSlots = days.length * slots.length;
                    const filledSlots = totalSlots - getEmptySlots().length;
                    return `${filledSlots}/${totalSlots} meals planned`;
                  })()}
                </Typography>
              </Stack>
              <LinearProgress 
                variant="determinate" 
                value={(() => {
                  const totalSlots = days.length * slots.length;
                  const filledSlots = totalSlots - getEmptySlots().length;
                  return (filledSlots / totalSlots) * 100;
                })()}
                sx={{ 
                  height: 8, 
                  borderRadius: 4,
                  bgcolor: '#ffffff',
                  border: '1px solid #e8eaed',
                  '& .MuiLinearProgress-bar': {
                    borderRadius: 4,
                    background: '#1a73e8'
                  }
                }}
              />
            </Box>
          </Box>
          <Stack direction="row" spacing={2}>
            <Button 
              variant="outlined" 
              startIcon={<TipsAndUpdatesIcon />}
              onClick={getAITip}
              disabled={aiLoading}
              sx={{ borderRadius: 2 }}
            >
              AI Tips
            </Button>
            <Button 
              variant="contained" 
              startIcon={<SaveIcon />}
              onClick={save}
              sx={{ 
                borderRadius: 2,
                px: 3,
                py: 1,
                boxShadow: '0 2px 10px rgba(26, 115, 232, 0.3)'
              }}
            >
              Save Plan
            </Button>
          </Stack>
        </Stack>

        {/* Completion Celebration */}
        {getEmptySlots().length === 0 && Object.keys(planSlots).length > 0 && (
          <Alert 
            severity="success" 
            sx={{ mb: 2, borderRadius: 2, background: '#ffffff', border: '1px solid #e8eaed' }}
            icon={<Typography sx={{ fontSize: 24 }}>🎉</Typography>}
          >
            <Typography variant="body2" fontWeight={500}>
              Congratulations! Your meal plan is 100% complete. Ready to save and start cooking! 
            </Typography>
          </Alert>
        )}

        {/* AI Suggestion Alert */}
        {aiSuggestion && (
          <Alert 
            severity={aiSuggestion.includes('❌') ? 'error' : aiSuggestion.includes('🎉') || aiSuggestion.includes('🎯') ? 'success' : 'info'}
            onClose={() => setAiSuggestion('')}
            sx={{ mb: 2, borderRadius: 2 }}
            icon={<SmartToyIcon />}
          >
            <Typography variant="body2">{aiSuggestion}</Typography>
          </Alert>
        )}
      </Box>

      {/* Recipe Palette */}
      <Paper sx={{ 
        mb: 4, 
        p: 3,
        borderRadius: 3,
        border: '2px dashed #dadce0',
        '&:hover': {
          borderColor: 'primary.main'
        }
      }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" mb={2}>
          <Stack direction="row" alignItems="center" spacing={2}>
            <AddIcon color="primary" />
            <Box>
              <Typography variant="h6" fontWeight={500}>
                Available Recipes ({recipes.length})
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Drag recipes to your meal slots or click to view details
              </Typography>
            </Box>
          </Stack>
          <Stack direction="row" spacing={1}>
            <Button
              variant="outlined"
              size="small"
              startIcon={<RestaurantMenuIcon />}
              onClick={() => setBrowseDialogOpen(true)}
              sx={{ 
                borderRadius: 2,
                borderColor: 'primary.main',
                color: 'primary.main',
                '&:hover': {
                  borderColor: 'primary.dark',
                  backgroundColor: 'primary.light'
                }
              }}
            >
              Browse Recipes
            </Button>
            <Button
              variant="contained"
              size="small"
              startIcon={<SmartToyIcon />}
              onClick={() => suggestRecipesForEmptySlots()}
              sx={{ 
                borderRadius: 2,
                background: '#ffffff',
                color: '#1a73e8',
                border: '1px solid #1a73e8',
                '&:hover': {
                  background: '#f8f9fa',
                  border: '1px solid #1557b0'
                }
              }}
            >
              AI Suggest
            </Button>
            <Button
              variant="contained"
              size="small"
              startIcon={<AutoFixHighIcon />}
              onClick={autoFillEmptySlots}
              disabled={aiLoading || getEmptySlots().length === 0}
              sx={{ 
                borderRadius: 2,
                background: '#ffffff',
                color: '#34a853',
                border: '1px solid #34a853',
                '&:hover': {
                  background: '#f8f9fa',
                  border: '1px solid #137333'
                },
                '&:disabled': {
                  background: '#f5f5f5',
                  color: '#9aa0a6',
                  border: '1px solid #dadce0'
                }
              }}
            >
              Auto Fill
            </Button>
          </Stack>
        </Stack>
        
        <Box sx={{ 
          maxHeight: 200, 
          overflowY: 'auto',
          '&::-webkit-scrollbar': {
            width: 6
          },
          '&::-webkit-scrollbar-track': {
            background: '#ffffff',
            borderRadius: 3,
            border: '1px solid #e8eaed'
          },
          '&::-webkit-scrollbar-thumb': {
            background: '#dadce0',
            borderRadius: 3
          }
        }}>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            {recipes.map(r => (
              <Tooltip 
                key={r.id}
                title={
                  <Box>
                    <Typography variant="body2" fontWeight={500}>{r.title}</Typography>
                    <Typography variant="caption">
                      {r.totalTime} min • {r.cuisine} • {r.difficulty}
                    </Typography>
                    <br />
                    <Typography variant="caption">
                      {r.nutrition?.cal} cal • {r.diets?.join(', ')}
                    </Typography>
                  </Box>
                }
                arrow
              >
                <div>
                  <DraggableChip id={`recipe-${r.id}`} label={r.title} recipe={r} />
                </div>
              </Tooltip>
            ))}
          </Stack>
        </Box>
      </Paper>

      {/* Weekly Calendar */}
      <DndContext onDragEnd={onDrop}>
        <Box sx={{ 
          display: 'grid', 
          gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' }, 
          gap: 3,
          mb: 4
        }}>
          {days.map((day, index) => (
            <motion.div
              key={day}
              initial={{ opacity: 0, y: 30, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ 
                duration: 0.6, 
                delay: index * 0.15,
                type: "spring",
                stiffness: 100
              }}
              whileHover={{ 
                y: -6,
                transition: { duration: 0.2 }
              }}
            >
              <Card sx={{ 
                height: '100%',
                borderRadius: 3,
                border: dayjs(day).isSame(dayjs(), 'day') ? '2px solid #34a853' : '1px solid #e8eaed',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                '&:hover': {
                  boxShadow: dayjs(day).isSame(dayjs(), 'day') 
                    ? '0 8px 32px rgba(52, 168, 83, 0.3)' 
                    : '0 8px 32px rgba(0,0,0,0.12)',
                  transform: 'translateY(-2px)'
                }
              }}>
                <Box sx={{ 
                  p: 2, 
                  background: '#ffffff',
                  borderBottom: '1px solid #e8eaed'
                }}>
                  <Stack direction="row" alignItems="center" justifyContent="space-between">
                    <Stack direction="row" alignItems="center" spacing={1}>
                      <CalendarTodayIcon color="primary" sx={{ fontSize: 20 }} />
                      <Typography variant="h6" fontWeight={500}>
                        {dayjs(day).format('ddd, MMM D')}
                        {dayjs(day).isSame(dayjs(), 'day') && (
                          <Chip 
                            label="Today" 
                            size="small" 
                            color="success" 
                            sx={{ ml: 1, height: 20 }}
                          />
                        )}
                      </Typography>
                    </Stack>
                    <Typography variant="caption" color="text.secondary">
                      {(() => {
                        const daySlots = (planSlots as any)[day] || {};
                        const totalRecipes = Object.values(daySlots).flat().filter(Boolean).length;
                        return totalRecipes > 0 ? `${totalRecipes} recipes` : 'Empty';
                      })()}
                    </Typography>
                  </Stack>
                </Box>
                <CardContent sx={{ p: 2 }}>
                  <Stack spacing={2}>
                    {slots.map(s => (
                      <DroppableBox key={s} id={`drop|${day}|${s}`} mealType={s}>
                        <Stack direction="row" alignItems="center" justifyContent="space-between" mb={1}>
                          <Stack direction="row" alignItems="center" spacing={1}>
                            <Typography variant="subtitle2" color="text.secondary" fontWeight={500}>
                              {(() => {
                                const icons = {
                                  breakfast: '🌅',
                                  lunch: '☀️',
                                  dinner: '🌙',
                                  snack: '🍎'
                                };
                                return icons[s as keyof typeof icons] || '🍽️';
                              })()} {s.charAt(0).toUpperCase() + s.slice(1)}
                            </Typography>
                          </Stack>
                          <Stack direction="row" spacing={1} alignItems="center">
                            {(() => {
                              const v = (planSlots as any)[day]?.[s] || [];
                              const recipeIds = (Array.isArray(v) ? v : [v]).filter(Boolean);
                              const totalCals = recipeIds.reduce((sum: number, id: string) => {
                                const recipe = recipes.find(r => r.id === id);
                                return sum + (recipe?.nutrition?.cal || 0);
                              }, 0);
                              
                              return (
                                <>
                                  {totalCals > 0 && (
                                    <Typography variant="caption" color="text.secondary">
                                      {totalCals} cal
                                    </Typography>
                                  )}
                                  <Chip 
                                    size="small" 
                                    label={recipeIds.length === 0 ? 'Empty' : `${recipeIds.length} recipe${recipeIds.length > 1 ? 's' : ''}`}
                                    color={recipeIds.length === 0 ? 'default' : 'primary'}
                                    variant="outlined"
                                  />
                                </>
                              );
                            })()}
                          </Stack>
                        </Stack>
                        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap alignItems="center">
                          {(() => { 
                            const v = (planSlots as any)[day]?.[s] || []; 
                            const recipeIds = (Array.isArray(v) ? v : [v]).filter(Boolean);
                            
                            if (recipeIds.length === 0) {
                              return (
                                <Button
                                  variant="outlined"
                                  size="small"
                                  startIcon={<AddIcon />}
                                  onClick={() => openBrowseDialog(day, s)}
                                  sx={{
                                    borderRadius: 2,
                                    borderStyle: 'dashed',
                                    borderColor: 'primary.main',
                                    color: 'primary.main',
                                    bgcolor: 'primary.light',
                                    '&:hover': {
                                      borderStyle: 'solid',
                                      bgcolor: 'primary.main',
                                      color: 'primary.contrastText'
                                    },
                                    transition: 'all 0.2s ease'
                                  }}
                                >
                                  Add Recipe
                                </Button>
                              );
                            }
                            
                            return recipeIds.map((id: string) => {
                              const recipe = recipes.find(r => r.id === id);
                              return (
                                <Tooltip
                                  key={id}
                                  title={recipe ? `${recipe.title} • ${recipe.totalTime}min • ${recipe.nutrition?.cal || 0} cal` : id}
                                  arrow
                                >
                                  <Chip 
                                    component={Link} 
                                    to={`/recipe/${id}`} 
                                    clickable 
                                    label={recipe?.title || id}
                                    size="small"
                                    sx={{
                                      bgcolor: 'success.light',
                                      color: 'success.contrastText',
                                      '&:hover': {
                                        bgcolor: 'success.main',
                                        transform: 'translateY(-1px)'
                                      },
                                      transition: 'all 0.2s ease'
                                    }}
                                  />
                                </Tooltip>
                              );
                            }); 
                          })()}
                        </Stack>
                      </DroppableBox>
                    ))}
                  </Stack>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </Box>
      </DndContext>

      {/* Nutrition Summary */}
      <Paper sx={{ 
        p: 4, 
        borderRadius: 3, 
        border: '1px solid #e8eaed',
        background: '#ffffff'
      }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" mb={3}>
          <Stack direction="row" alignItems="center" spacing={2}>
            <AnalyticsIcon color="primary" />
            <Box>
              <Typography variant="h5" fontWeight={500}>
                Weekly Nutrition Overview
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Track your daily nutrition goals and balance
              </Typography>
            </Box>
          </Stack>
          {nutritionData.some(item => item.value > 0) && (
            <Stack direction="row" spacing={2}>
              <Paper sx={{ p: 1.5, bgcolor: 'success.light', borderRadius: 2 }}>
                <Typography variant="caption" color="success.contrastText" fontWeight={500}>
                  Daily Avg Calories
                </Typography>
                <Typography variant="h6" color="success.contrastText">
                  {Math.round(nutritionData.find(item => item.name === 'Calories')?.value / 7 || 0)}
                </Typography>
              </Paper>
            </Stack>
          )}
        </Stack>

        {nutritionData.some(item => item.value > 0) ? (
          <>
            {/* Nutrition Cards */}
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} mb={4}>
              {nutritionData.map((item, index) => (
                <Paper 
                  key={item.name}
                  sx={{ 
                    flex: 1, 
                    p: 2, 
                    textAlign: 'center',
                    bgcolor: index === 0 ? 'primary.light' : 
                             index === 1 ? 'success.light' : 
                             index === 2 ? 'warning.light' : 'error.light',
                    color: 'white',
                    borderRadius: 2
                  }}
                >
                  <Typography variant="h4" fontWeight={600}>
                    {item.value}
                  </Typography>
                  <Typography variant="body2" sx={{ opacity: 0.9 }}>
                    {item.name} {item.name !== 'Calories' && '(g)'}
                  </Typography>
                </Paper>
              ))}
            </Stack>

            {/* Chart */}
            <Box sx={{ width: '100%', height: 300 }}>
              <ResponsiveContainer>
                <BarChart data={nutritionData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <XAxis 
                    dataKey="name" 
                    tick={{ fontSize: 12, fill: '#5f6368' }}
                    axisLine={{ stroke: '#e8eaed', strokeWidth: 1 }}
                  />
                  <YAxis 
                    tick={{ fontSize: 12, fill: '#5f6368' }}
                    axisLine={{ stroke: '#e8eaed', strokeWidth: 1 }}
                    gridLinewidth={1}
                  />
                  <RTooltip 
                    contentStyle={{
                      backgroundColor: '#fff',
                      border: '1px solid #e8eaed',
                      borderRadius: '8px',
                      boxShadow: '0 4px 20px rgba(0,0,0,0.1)'
                    }}
                  />
                  <Bar 
                    dataKey="value" 
                    fill="#4285f4" 
                    radius={[4, 4, 0, 0]}
                    maxBarSize={80}
                  />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </>
        ) : (
          <Box sx={{ textAlign: 'center', py: 6 }}>
            <AnalyticsIcon sx={{ fontSize: 60, color: 'grey.400', mb: 2 }} />
            <Typography variant="h6" color="text.secondary" mb={1}>
              No nutrition data yet
            </Typography>
            <Typography variant="body2" color="text.secondary" mb={3}>
              Add recipes to your meal plan to see nutrition insights
            </Typography>
            <Button 
              variant="contained" 
              startIcon={<AutoFixHighIcon />}
              onClick={() => setAiDialogOpen(true)}
              sx={{ borderRadius: 2 }}
            >
              Generate AI Meal Plan
            </Button>
          </Box>
        )}
      </Paper>

      {/* AI Assistant Buttons */}
      <Box sx={{ position: 'fixed', bottom: 24, right: 24, zIndex: 1000 }}>
        <Stack spacing={2}>
          {/* Quick Auto Fill Button */}
          {getEmptySlots().length > 0 && (
            <Zoom in timeout={800} style={{ transitionDelay: '400ms' }}>
              <Tooltip title={`Quick auto-fill ${getEmptySlots().length} empty slots`} placement="left">
                <Fab
                  size="small"
                  sx={{
                    background: '#ffffff',
                    color: '#34a853',
                    border: '2px solid #34a853',
                    boxShadow: 'none',
                    '&:hover': {
                      background: '#f8f9fa',
                      transform: 'scale(1.1)',
                      boxShadow: 'none'
                    },
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  }}
                  onClick={autoFillEmptySlots}
                  disabled={aiLoading}
                >
                  <AutoFixHighIcon sx={{ fontSize: 20 }} />
                </Fab>
              </Tooltip>
            </Zoom>
          )}

          {/* Smart Complete Button - Only show if there are empty slots */}
          {getEmptySlots().length > 0 && (
            <Zoom in timeout={1000} style={{ transitionDelay: '600ms' }}>
              <Tooltip title={`Complete ${getEmptySlots().length} empty meal slots with AI`} placement="left">
                <Fab
                  size="medium"
                  sx={{
                    background: '#ffffff',
                    color: '#1a73e8',
                    border: '2px solid #1a73e8',
                    boxShadow: 'none',
                    '&:hover': {
                      background: '#f8f9fa',
                      transform: 'scale(1.1)',
                      boxShadow: 'none'
                    },
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  }}
                  onClick={suggestRecipesForEmptySlots}
                  disabled={aiLoading}
                >
                  <Badge badgeContent={getEmptySlots().length} color="error">
                    <SmartToyIcon sx={{ fontSize: 24 }} />
                  </Badge>
                </Fab>
              </Tooltip>
            </Zoom>
          )}

          {/* Main AI Button */}
          <Zoom in timeout={1200} style={{ transitionDelay: '800ms' }}>
            <Tooltip title="Generate complete AI meal plan" placement="left">
              <Fab
                color="secondary"
                sx={{
                  background: '#ffffff',
                  color: '#1a73e8',
                  border: '2px solid #1a73e8',
                  boxShadow: 'none',
                  animation: 'float 3s ease-in-out infinite',
                  '&:hover': {
                    background: '#f8f9fa',
                    transform: 'scale(1.15) rotate(10deg)',
                    boxShadow: 'none'
                  },
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  '@keyframes float': {
                    '0%, 100%': {
                      transform: 'translateY(0px) rotate(0deg)'
                    },
                    '50%': {
                      transform: 'translateY(-6px) rotate(5deg)'
                    }
                  }
                }}
                onClick={() => setAiDialogOpen(true)}
              >
                <AutoFixHighIcon sx={{ 
                  fontSize: 28,
                  transition: 'all 0.3s ease',
                  filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))'
                }} />
              </Fab>
            </Tooltip>
          </Zoom>
        </Stack>
      </Box>

      {/* Browse Recipes Dialog */}
      <Dialog 
        open={browseDialogOpen} 
        onClose={() => {
          setBrowseDialogOpen(false);
          setSelectedSlot(null);
        }}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: { borderRadius: 3, maxHeight: '80vh' }
        }}
      >
        <DialogTitle sx={{ pb: 1 }}>
          <Stack direction="row" alignItems="center" spacing={2}>
            <RestaurantMenuIcon color="primary" />
            <Box>
              <Typography variant="h6" fontWeight={500}>
                Browse Recipes
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {selectedSlot 
                  ? `Select a recipe for ${selectedSlot.day} ${selectedSlot.slot}`
                  : "Choose recipes to add to your meal plan"
                }
              </Typography>
            </Box>
          </Stack>
        </DialogTitle>
        
        <DialogContent sx={{ pt: 2 }}>
          <Box sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' },
            gap: 2,
            maxHeight: '60vh',
            overflowY: 'auto'
          }}>
            {recipes.map((recipe) => (
              <Card 
                key={recipe.id}
                onClick={() => {
                  if (selectedSlot) {
                    addRecipeToSlot(recipe.id, selectedSlot.day, selectedSlot.slot);
                    setBrowseDialogOpen(false);
                    setSelectedSlot(null);
                  }
                }}
                sx={{ 
                  cursor: 'pointer',
                  borderRadius: 2,
                  border: '1px solid #e8eaed',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    transform: 'translateY(-2px)',
                    boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
                    borderColor: 'primary.main'
                  }
                }}
              >
                <CardContent sx={{ p: 2 }}>
                  <Stack direction="row" spacing={2}>
                    <Box
                      sx={{
                        width: 60,
                        height: 60,
                        borderRadius: 2,
                        backgroundImage: `url(${recipe.image})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                        flexShrink: 0
                      }}
                    />
                    <Box flex={1}>
                      <Typography variant="subtitle2" fontWeight={500} mb={1}>
                        {recipe.title}
                      </Typography>
                      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                        <Chip 
                          label={`${recipe.totalTime}min`} 
                          size="small" 
                          color="primary"
                          sx={{ fontSize: '0.7rem', height: 20 }}
                        />
                        {recipe.difficulty && (
                          <Chip 
                            label={recipe.difficulty} 
                            size="small" 
                            color="secondary"
                            sx={{ fontSize: '0.7rem', height: 20 }}
                          />
                        )}
                        {recipe.nutrition?.cal && (
                          <Chip 
                            label={`${recipe.nutrition.cal}cal`} 
                            size="small" 
                            sx={{ 
                              fontSize: '0.7rem', 
                              height: 20,
                              bgcolor: 'success.light',
                              color: 'success.contrastText'
                            }}
                          />
                        )}
                      </Stack>
                    </Box>
                  </Stack>
                </CardContent>
              </Card>
            ))}
          </Box>
        </DialogContent>
        
        <DialogActions sx={{ p: 3 }}>
          <Button 
            onClick={() => {
              setBrowseDialogOpen(false);
              setSelectedSlot(null);
            }}
            sx={{ borderRadius: 2 }}
          >
            Cancel
          </Button>
        </DialogActions>
      </Dialog>

      {/* AI Meal Plan Generator Dialog */}
      <Dialog 
        open={aiDialogOpen} 
        onClose={() => setAiDialogOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: { borderRadius: 3 }
        }}
      >
        <DialogTitle sx={{ pb: 1 }}>
          <Stack direction="row" alignItems="center" spacing={2}>
            <SmartToyIcon color="primary" />
            <Box>
              <Typography variant="h6" fontWeight={500}>
                AI Meal Plan Generator
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {getEmptySlots().length > 0 
                  ? `Complete ${getEmptySlots().length} empty meal slots with AI suggestions`
                  : "Create a personalized meal plan based on your preferences"
                }
              </Typography>
            </Box>
          </Stack>
        </DialogTitle>
        
        <DialogContent sx={{ pt: 2 }}>
          <Stack spacing={3}>
            {/* Smart Mode Toggle */}
            <Box sx={{ 
              p: 2, 
              bgcolor: 'primary.light', 
              borderRadius: 2,
              border: '1px solid #e8eaed'
            }}>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={smartMode}
                    onChange={(e) => setSmartMode(e.target.checked)}
                    color="primary"
                  />
                }
                label={
                  <Box>
                    <Typography variant="subtitle2" fontWeight={500}>
                      🎯 Smart Fill Mode
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {smartMode 
                        ? `Focus on filling ${getEmptySlots().length} empty meal slots`
                        : "Create a completely new meal plan"
                      }
                    </Typography>
                  </Box>
                }
              />
            </Box>

            <TextField
              select
              label="Dietary Preference"
              value={aiPreferences.diet}
              onChange={(e) => setAiPreferences(prev => ({ ...prev, diet: e.target.value }))}
              fullWidth
              variant="outlined"
            >
              <MenuItem value="">Any</MenuItem>
              <MenuItem value="vegetarian">🥬 Vegetarian</MenuItem>
              <MenuItem value="vegan">🌱 Vegan</MenuItem>
              <MenuItem value="gluten-free">🌾 Gluten-Free</MenuItem>
            </TextField>

            <TextField
              select
              label="Maximum Cooking Time"
              value={aiPreferences.maxTime}
              onChange={(e) => setAiPreferences(prev => ({ ...prev, maxTime: e.target.value }))}
              fullWidth
              variant="outlined"
            >
              <MenuItem value="">Any</MenuItem>
              <MenuItem value="15">⚡ 15 minutes</MenuItem>
              <MenuItem value="30">🕐 30 minutes</MenuItem>
              <MenuItem value="60">⏰ 1 hour</MenuItem>
            </TextField>

            <TextField
              select
              label="Preferred Cuisine"
              value={aiPreferences.cuisine}
              onChange={(e) => setAiPreferences(prev => ({ ...prev, cuisine: e.target.value }))}
              fullWidth
              variant="outlined"
            >
              <MenuItem value="">Any</MenuItem>
              {Array.from(new Set(recipes.map(r => r.cuisine))).filter(Boolean).map(cuisine => (
                <MenuItem key={cuisine} value={cuisine}>🍽️ {cuisine}</MenuItem>
              ))}
            </TextField>

            <TextField
              label="Ingredients to Avoid (optional)"
              value={aiPreferences.excludeIngredients}
              onChange={(e) => setAiPreferences(prev => ({ ...prev, excludeIngredients: e.target.value }))}
              fullWidth
              variant="outlined"
              placeholder="e.g., nuts, seafood, dairy"
              helperText="Separate multiple ingredients with commas"
            />
          </Stack>

          {aiLoading && (
            <Box sx={{ mt: 3 }}>
              <LinearProgress sx={{ borderRadius: 1 }} />
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1, textAlign: 'center' }}>
                🤖 AI is creating your personalized meal plan...
              </Typography>
            </Box>
          )}
        </DialogContent>

        <DialogActions sx={{ p: 3, pt: 1 }}>
          <Button 
            onClick={() => setAiDialogOpen(false)}
            disabled={aiLoading}
          >
            Cancel
          </Button>
          <Button 
            variant="contained" 
            onClick={generateAIMealPlan}
            disabled={aiLoading}
            startIcon={<AutoFixHighIcon />}
            sx={{ borderRadius: 2 }}
          >
            Generate Plan
          </Button>
        </DialogActions>
      </Dialog>

      {/* AI Tips Dialog */}
      <Dialog 
        open={tipDialogOpen} 
        onClose={() => setTipDialogOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: { borderRadius: 3 }
        }}
      >
        <DialogTitle sx={{ pb: 1 }}>
          <Stack direction="row" alignItems="center" spacing={2}>
            <TipsAndUpdatesIcon color="primary" />
            <Typography variant="h6" fontWeight={500}>
              AI Nutrition Tip
            </Typography>
          </Stack>
        </DialogTitle>
        
        <DialogContent>
          <Typography variant="body1" sx={{ lineHeight: 1.6 }}>
            {aiSuggestion}
          </Typography>
        </DialogContent>

        <DialogActions>
          <Button onClick={() => setTipDialogOpen(false)}>
            Got it!
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

function DraggableChip({ id, label, recipe }: { id: string; label: string; recipe?: any }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id });
  
  const getChipColor = () => {
    if (!recipe) return 'primary';
    if (recipe.diets?.includes('vegan')) return 'success';
    if (recipe.diets?.includes('vegetarian')) return 'info';
    if (recipe.totalTime <= 15) return 'warning';
    return 'primary';
  };

  return (
    <Chip 
      ref={setNodeRef as any} 
      label={
        <Stack direction="row" alignItems="center" spacing={0.5}>
          <span>{label}</span>
          {recipe && (
            <Typography variant="caption" sx={{ opacity: 0.8 }}>
              ({recipe.totalTime}min)
            </Typography>
          )}
        </Stack>
      } 
      variant={isDragging ? 'outlined' : 'filled'}
      color={getChipColor()}
      size="small"
      {...listeners} 
      {...attributes} 
      sx={{ 
        cursor: 'grab',
        opacity: isDragging ? 0.7 : 1,
        transform: isDragging ? 'scale(1.05)' : 'scale(1)',
        transition: 'all 0.2s ease',
        '&:hover': {
          transform: 'scale(1.05)',
          boxShadow: '0 2px 8px rgba(26, 115, 232, 0.3)'
        }
      }} 
    />
  );
}

function DroppableBox({ id, children, mealType }: { id: string; children: any; mealType?: string }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  
  const getMealTypeColor = () => {
    return '#ffffff';
  };

  return (
    <Box 
      ref={setNodeRef as any} 
      sx={{ 
        p: 2, 
        border: '2px dashed', 
        borderColor: isOver ? 'primary.main' : '#dadce0', 
        borderRadius: 2, 
        minHeight: 80,
        bgcolor: '#ffffff',
        transition: 'all 0.2s ease',
        '&:hover': {
          borderColor: 'primary.main',
          bgcolor: '#ffffff'
        }
      }}
    >
      {children}
    </Box>
  );
}
// removed DnD to simplify UX; select-based inputs are more accessible
