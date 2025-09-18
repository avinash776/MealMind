import { useState, useEffect } from 'react';
import { Box, Card, CardContent, Typography, Button, Avatar, Stack, List, ListItem, ListItemText, TextField, Paper, Divider, Chip, IconButton, Alert } from '@mui/material';
import GoogleIcon from '@mui/icons-material/Google';
import PersonIcon from '@mui/icons-material/Person';
import FavoriteIcon from '@mui/icons-material/Favorite';
import RestaurantMenuIcon from '@mui/icons-material/RestaurantMenu';
import ExitToAppIcon from '@mui/icons-material/ExitToApp';
import { motion } from 'framer-motion';
import { useAuth } from '../store/useAuth';
import api from '../lib/api';
import FirebaseDiagnostic from '../components/FirebaseDiagnostic';

export default function Profile() {
  const { user, token, login, logout, error, loading, clearError } = useAuth();
  const [username, setUsername] = useState('');
  const [favorites, setFavorites] = useState<any[]>([]);

  useEffect(() => {
    if (token) {
      (async () => {
        try {
          const { data } = await api.get('/user/favorites');
          setFavorites(data);
        } catch {}
      })();
    }
  }, [token]);

  if (!user) return (
    <Box sx={{ 
      minHeight: '70vh', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #f8f9fa 0%, #e8f0fe 100%)'
    }}>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        <Paper sx={{ 
          maxWidth: 480, 
          p: 6,
          textAlign: 'center',
          borderRadius: 3,
          boxShadow: '0 8px 30px rgba(0,0,0,0.12)'
        }}>
          <Box sx={{ mb: 4 }}>
            <Avatar sx={{ 
              width: 80, 
              height: 80, 
              bgcolor: 'primary.main', 
              mx: 'auto', 
              mb: 3,
              boxShadow: '0 4px 20px rgba(26, 115, 232, 0.3)'
            }}>
              <RestaurantMenuIcon sx={{ fontSize: 40 }} />
            </Avatar>
            <Typography variant="h4" color="text.primary" fontWeight={400} mb={2}>
              Welcome to MealMind
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 300, mx: 'auto' }}>
              Sign in to save your favorite recipes, create personalized meal plans, and generate smart shopping lists.
            </Typography>
          </Box>

          <Stack spacing={3}>
            <FirebaseDiagnostic />
            
            {error && (
              <Alert severity="error" onClose={clearError} sx={{ textAlign: 'left' }}>
                <Typography variant="body2" sx={{ mb: 1 }}>
                  <strong>Sign-in Error:</strong>
                </Typography>
                <Typography variant="body2" sx={{ mb: 2 }}>
                  {error}
                </Typography>
                {error.includes('domain') && (
                  <Typography variant="body2" color="text.secondary">
                    <strong>Quick Fix:</strong> Go to{' '}
                    <a href="https://console.firebase.google.com/project/mealmind-9e7c2/authentication/settings" target="_blank" rel="noopener noreferrer">
                      Firebase Console
                    </a>{' '}
                    → Authentication → Settings → Authorized domains and add: <code>{window.location.origin}</code>
                  </Typography>
                )}
                {error.includes('not enabled') && (
                  <Box sx={{ mt: 2, p: 2, bgcolor: 'info.light', borderRadius: 1 }}>
                    <Typography variant="body2" color="info.contrastText" sx={{ mb: 1 }}>
                      <strong>🔧 How to Enable Google Sign-in:</strong>
                    </Typography>
                    <Typography variant="body2" color="info.contrastText" component="div">
                      1. Go to{' '}
                      <a 
                        href="https://console.firebase.google.com/project/mealmind-9e7c2/authentication/providers" 
                        target="_blank" 
                        rel="noopener noreferrer"
                        style={{ color: 'white', textDecoration: 'underline' }}
                      >
                        Firebase Console
                      </a>
                      <br />
                      2. Click on <strong>Authentication</strong> → <strong>Sign-in method</strong>
                      <br />
                      3. Click on <strong>Google</strong> provider
                      <br />
                      4. Toggle <strong>Enable</strong> to ON
                      <br />
                      5. Add your email as Project support email
                      <br />
                      6. Click <strong>Save</strong>
                    </Typography>
                  </Box>
                )}
              </Alert>
            )}
            
            <Button
              variant="contained"
              size="large"
              startIcon={loading ? undefined : <GoogleIcon />}
              onClick={() => login()}
              disabled={loading}
              sx={{
                backgroundColor: '#4285f4',
                '&:hover': { backgroundColor: '#3367d6' },
                '&:disabled': { backgroundColor: '#9aa0a6' },
                borderRadius: 3,
                py: 2,
                fontSize: '1rem',
                fontWeight: 500,
                boxShadow: '0 2px 10px rgba(66, 133, 244, 0.3)'
              }}
              fullWidth
            >
              {loading ? 'Signing in...' : 'Continue with Google'}
            </Button>
            
            <Divider sx={{ my: 2 }}>
              <Chip label="or" size="small" />
            </Divider>

            <Box sx={{ display: 'flex', gap: 2 }}>
              <TextField
                size="medium"
                label="Username"
                value={username}
                onChange={e => setUsername(e.target.value)}
                fullWidth
                variant="outlined"
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 2
                  }
                }}
              />
              <Button 
                variant="outlined" 
                onClick={() => login(username)} 
                disabled={!username.trim() || loading}
                sx={{ 
                  minWidth: 100,
                  borderRadius: 2,
                  fontWeight: 500
                }}
              >
                {loading ? 'Signing in...' : 'Sign In'}
              </Button>
            </Box>
          </Stack>
        </Paper>
      </motion.div>
    </Box>
  );

  return (
    <Box sx={{ maxWidth: 800, mx: 'auto' }}>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        {/* Profile Header */}
        <Paper sx={{ mb: 4, borderRadius: 3, overflow: 'hidden' }}>
          <Box sx={{ 
            background: 'linear-gradient(135deg, #4285f4 0%, #34a853 100%)',
            p: 4,
            color: 'white'
          }}>
            <Stack direction="row" spacing={3} alignItems="center">
              <Avatar sx={{ 
                width: 80, 
                height: 80, 
                bgcolor: 'rgba(255,255,255,0.2)',
                backdropFilter: 'blur(10px)',
                fontSize: '2rem',
                fontWeight: 500
              }}>
                {user.username[0].toUpperCase()}
              </Avatar>
              <Box sx={{ flex: 1 }}>
                <Typography variant="h4" fontWeight={400} mb={1}>
                  {user.username}
                </Typography>
                <Typography variant="body1" sx={{ opacity: 0.9 }}>
                  MealMind Member • Joined today
                </Typography>
              </Box>
              <IconButton 
                onClick={logout}
                sx={{ 
                  color: 'white',
                  bgcolor: 'rgba(255,255,255,0.1)',
                  '&:hover': {
                    bgcolor: 'rgba(255,255,255,0.2)'
                  }
                }}
              >
                <ExitToAppIcon />
              </IconButton>
            </Stack>
          </Box>
        </Paper>

        {/* Stats Cards */}
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} sx={{ mb: 4 }}>
          <Paper sx={{ 
            flex: 1, 
            p: 3, 
            textAlign: 'center',
            borderRadius: 3,
            border: '1px solid #e8eaed'
          }}>
            <FavoriteIcon sx={{ fontSize: 40, color: 'error.main', mb: 1 }} />
            <Typography variant="h4" fontWeight={400} color="text.primary">
              {favorites.length}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Favorite Recipes
            </Typography>
          </Paper>
          
          <Paper sx={{ 
            flex: 1, 
            p: 3, 
            textAlign: 'center',
            borderRadius: 3,
            border: '1px solid #e8eaed'
          }}>
            <RestaurantMenuIcon sx={{ fontSize: 40, color: 'primary.main', mb: 1 }} />
            <Typography variant="h4" fontWeight={400} color="text.primary">
              0
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Meal Plans Created
            </Typography>
          </Paper>
        </Stack>

        {/* Favorites List */}
        <Paper sx={{ borderRadius: 3, overflow: 'hidden' }}>
          <Box sx={{ p: 3, borderBottom: '1px solid #e8eaed' }}>
            <Typography variant="h6" fontWeight={500} color="text.primary">
              Your Favorite Recipes
            </Typography>
          </Box>
          
          {favorites.length === 0 ? (
            <Box sx={{ p: 6, textAlign: 'center' }}>
              <FavoriteIcon sx={{ fontSize: 60, color: 'grey.300', mb: 2 }} />
              <Typography variant="h6" color="text.secondary" mb={1}>
                No favorites yet
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Start exploring recipes and add them to your favorites!
              </Typography>
            </Box>
          ) : (
            <List sx={{ p: 0 }}>
              {favorites.map((fav, index) => (
                <ListItem 
                  key={fav.id} 
                  divider={index < favorites.length - 1}
                  sx={{ 
                    py: 2,
                    '&:hover': {
                      bgcolor: 'grey.50'
                    }
                  }}
                >
                  <Avatar sx={{ 
                    bgcolor: 'primary.main', 
                    mr: 2,
                    width: 40,
                    height: 40
                  }}>
                    <RestaurantMenuIcon />
                  </Avatar>
                  <ListItemText 
                    primary={
                      <Typography variant="body1" fontWeight={500}>
                        {fav.recipeId}
                      </Typography>
                    }
                    secondary={fav.note || 'Added to favorites'} 
                  />
                  <Chip 
                    label="View Recipe" 
                    variant="outlined" 
                    size="small"
                    sx={{ borderRadius: 2 }}
                  />
                </ListItem>
              ))}
            </List>
          )}
        </Paper>
      </motion.div>
    </Box>
  );
}
