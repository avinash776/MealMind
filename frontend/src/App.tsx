import { Outlet, Link, useLocation } from 'react-router-dom';
import { createTheme, ThemeProvider, CssBaseline, AppBar, Toolbar, Typography, Box, Container, Button } from '@mui/material';
import '@fontsource/poppins/400.css';
import '@fontsource/poppins/700.css';
import { motion } from 'framer-motion';
import RestaurantMenuIcon from '@mui/icons-material/RestaurantMenu';

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { 
      main: '#1a73e8',
      light: '#4285f4',
      dark: '#1557b0'
    },
    secondary: { 
      main: '#34a853',
      light: '#5bb974',
      dark: '#137333'
    },
    error: { main: '#ea4335' },
    warning: { main: '#fbbc04' },
    background: { 
      default: '#ffffff', 
      paper: '#ffffff' 
    },
    text: {
      primary: '#202124',
      secondary: '#5f6368'
    },
    grey: {
      50: '#f8f9fa',
      100: '#f1f3f4',
      200: '#e8eaed',
      300: '#dadce0',
      400: '#bdc1c6',
      500: '#9aa0a6',
      600: '#80868b',
      700: '#5f6368',
      800: '#3c4043',
      900: '#202124'
    }
  },
  typography: { 
    fontFamily: 'Google Sans, Roboto, -apple-system, BlinkMacSystemFont, sans-serif',
    h1: { fontWeight: 400, fontSize: '3rem' },
    h2: { fontWeight: 400, fontSize: '2.25rem' },
    h3: { fontWeight: 400, fontSize: '1.875rem' },
    h4: { fontWeight: 400, fontSize: '1.5rem' },
    h5: { fontWeight: 400, fontSize: '1.25rem' },
    h6: { fontWeight: 500, fontSize: '1.125rem' },
    body1: { fontSize: '0.875rem', lineHeight: 1.5 },
    body2: { fontSize: '0.75rem', lineHeight: 1.4 }
  },
  shape: { borderRadius: 8 },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          borderRadius: 20,
          fontWeight: 500,
          fontSize: '0.875rem',
          padding: '8px 24px'
        },
        contained: {
          boxShadow: '0 1px 2px 0 rgba(60,64,67,.3), 0 1px 3px 1px rgba(60,64,67,.15)',
          '&:hover': {
            boxShadow: '0 1px 3px 0 rgba(60,64,67,.3), 0 4px 8px 3px rgba(60,64,67,.15)'
          }
        }
      }
    },
    MuiCard: {
      styleOverrides: {
        root: {
          boxShadow: '0 1px 2px 0 rgba(60,64,67,.3), 0 1px 3px 1px rgba(60,64,67,.15)',
          border: 'none'
        }
      }
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 8
          }
        }
      }
    }
  }
});

function Nav() {
  const { pathname } = useLocation();
  const tabs = [
    { to: '/', label: 'Discover' },
    { to: '/planner', label: 'Planner' },
    { to: '/grocery', label: 'Grocery' },
    { to: '/profile', label: 'Profile' }
  ];
  return (
    <AppBar position="sticky" color="transparent" elevation={0} sx={{ 
      borderBottom: '1px solid #e8eaed',
      backgroundColor: '#ffffff',
      backdropFilter: 'none'
    }}>
      <Toolbar sx={{ minHeight: '64px !important' }}>
        <RestaurantMenuIcon sx={{ color: 'primary.main', mr: 2 }} />
        <Typography variant="h6" sx={{ flexGrow: 1, color: 'text.primary', fontWeight: 400 }}>
          MealMind
        </Typography>
        {tabs.map(t => (
          <Button 
            key={t.to} 
            component={Link} 
            to={t.to} 
            color={pathname===t.to?'primary':'inherit'} 
            sx={{ 
              fontWeight: 500,
              color: pathname===t.to ? 'primary.main' : 'text.secondary',
              mx: 0.5,
              '&:hover': {
                backgroundColor: 'rgba(26, 115, 232, 0.04)'
              }
            }}
          >
            {t.label}
          </Button>
        ))}
      </Toolbar>
    </AppBar>
  );
}

export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Nav />
      <Box sx={{
        background: '#ffffff',
        borderBottom: '1px solid #e8eaed',
      }}>
        <Container maxWidth="lg" sx={{ py: 6 }}>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <Typography variant="h2" color="text.primary" fontWeight={400} sx={{ mb: 2 }}>
              Smart Recipe & Meal Planner
            </Typography>
            <Typography variant="h6" color="text.secondary" fontWeight={400}>
              Discover recipes, plan meals, and shop smarter with AI-powered suggestions
            </Typography>
          </motion.div>
        </Container>
      </Box>
      <Container maxWidth="lg" sx={{ py: 3 }}>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
          <Outlet />
        </motion.div>
      </Container>
      <Box component="footer" sx={{ textAlign: 'center', py: 3, color: 'text.secondary' }}>
        <Typography variant="body2">Cook bright. Waste less. Eat smarter.</Typography>
      </Box>
    </ThemeProvider>
  );
}
