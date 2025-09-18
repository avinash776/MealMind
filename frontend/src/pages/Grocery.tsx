import { useEffect, useState } from 'react';
import { Box, Typography, Stack, Card, CardContent, Checkbox, Button, IconButton, Tooltip, Paper, Chip, Divider } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import PrintIcon from '@mui/icons-material/Print';
import ClearIcon from '@mui/icons-material/Clear';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { motion } from 'framer-motion';
import { usePlanner } from '../store/usePlanner';
import api from '../lib/api';
import { useGrocery } from '../store/useGrocery';

interface Item { name: string; qty: number; unit: string; notes?: string[] }

export default function Grocery() {
  const { weekStartISO } = usePlanner();
  const grocery = useGrocery();
  const [items, setItems] = useState<Item[]>([]);
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  useEffect(()=>{ (async ()=>{
    try {
      const { data } = await api.post('/grocery/from-plan', { weekStartISO });
      const byKey: Record<string, Item> = {};
      [...data, ...grocery.items].forEach(it => {
        const key = `${it.name}|${it.unit||''}`.toLowerCase();
        if (!byKey[key]) byKey[key] = { ...it };
        else byKey[key].qty = Number((byKey[key].qty + (it.qty||1)).toFixed(2));
      });
      setItems(Object.values(byKey));
    } catch {
      // probably not logged in; just use local items
      grocery.hydrate();
      setItems(grocery.items);
    }
  })(); }, [weekStartISO]);

  function toggle(name: string) {
    setChecked(x => ({ ...x, [name]: !x[name] }));
  }

  const completedCount = Object.values(checked).filter(Boolean).length;
  const totalCount = items.length;

  return (
    <Box sx={{ maxWidth: 800, mx: 'auto' }}>
      {/* Header */}
      <Box sx={{ mb: 4, textAlign: 'center' }}>
        <ShoppingCartIcon sx={{ fontSize: 60, color: 'primary.main', mb: 2 }} />
        <Typography variant="h3" fontWeight={400} color="text.primary" mb={2}>
          Grocery List
        </Typography>
        <Typography variant="h6" color="text.secondary" fontWeight={400}>
          Generated from your weekly meal plan
        </Typography>
      </Box>

      {/* Progress Summary */}
      <Paper sx={{ 
        p: 3, 
        mb: 4, 
        borderRadius: 3,
        border: '1px solid #e8eaed',
        background: totalCount === 0 ? 'linear-gradient(135deg, #f8f9fa 0%, #fff 100%)' : 'linear-gradient(135deg, #e8f5e8 0%, #fff 100%)'
      }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Box>
            <Typography variant="h6" fontWeight={500} mb={1}>
              Shopping Progress
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {completedCount} of {totalCount} items completed
            </Typography>
          </Box>
          <Box sx={{ textAlign: 'right' }}>
            <Chip 
              icon={<CheckCircleIcon />}
              label={`${Math.round((completedCount / Math.max(totalCount, 1)) * 100)}%`}
              color={completedCount === totalCount && totalCount > 0 ? 'success' : 'primary'}
              sx={{ 
                fontSize: '1rem',
                fontWeight: 500,
                px: 2,
                height: 40
              }}
            />
          </Box>
        </Stack>
      </Paper>

      {/* Items List */}
      {items.length === 0 ? (
        <Paper sx={{ 
          p: 6, 
          textAlign: 'center', 
          borderRadius: 3, 
          border: '1px solid #e8eaed' 
        }}>
          <ShoppingCartIcon sx={{ fontSize: 60, color: 'grey.400', mb: 2 }} />
          <Typography variant="h6" color="text.secondary" mb={1}>
            No items in your grocery list
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Create a meal plan to automatically generate your shopping list
          </Typography>
        </Paper>
      ) : (
        <Stack spacing={2} sx={{ mb: 4 }}>
          {items.map((it, index) => (
            <motion.div
              key={it.name}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: index * 0.05 }}
            >
              <Card sx={{ 
                borderRadius: 3,
                border: '1px solid #e8eaed',
                borderLeft: `4px solid ${checked[it.name] ? '#34a853' : '#4285f4'}`,
                transition: 'all 0.3s ease',
                bgcolor: checked[it.name] ? 'success.light' : 'background.paper',
                '&:hover': {
                  boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
                  transform: 'translateY(-2px)'
                }
              }}>
                <CardContent sx={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: 2,
                  py: 2
                }}>
                  <Checkbox 
                    checked={!!checked[it.name]} 
                    onChange={() => toggle(it.name)}
                    color="primary"
                    sx={{
                      '& .MuiSvgIcon-root': {
                        fontSize: 24
                      }
                    }}
                  />
                  <Box sx={{ flex: 1 }}>
                    <Typography 
                      variant="body1" 
                      fontWeight={500}
                      sx={{ 
                        textDecoration: checked[it.name] ? 'line-through' : 'none',
                        color: checked[it.name] ? 'text.secondary' : 'text.primary',
                        transition: 'all 0.3s ease'
                      }}
                    >
                      {it.qty} {it.unit} {it.name}
                    </Typography>
                    {it.notes && it.notes.length > 0 && (
                      <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                        From: {it.notes.join(', ')}
                      </Typography>
                    )}
                  </Box>
                  <Tooltip title="Remove item">
                    <IconButton 
                      onClick={() => { 
                        grocery.remove(it.name); 
                        setItems(items.filter(x => x.name !== it.name)); 
                      }}
                      size="small"
                      sx={{
                        color: 'text.secondary',
                        '&:hover': {
                          color: 'error.main',
                          bgcolor: 'error.light'
                        }
                      }}
                    >
                      <DeleteIcon />
                    </IconButton>
                  </Tooltip>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </Stack>
      )}

      {/* Action Buttons */}
      {items.length > 0 && (
        <Paper sx={{ 
          p: 3, 
          borderRadius: 3,
          border: '1px solid #e8eaed',
          background: 'linear-gradient(135deg, #f8f9fa 0%, #fff 100%)'
        }}>
          <Typography variant="h6" fontWeight={500} mb={2}>
            Actions
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <Button 
              variant="contained" 
              startIcon={<PrintIcon />}
              onClick={() => window.print()}
              sx={{ 
                borderRadius: 2,
                px: 3
              }}
            >
              Print List
            </Button>
            <Button 
              variant="outlined" 
              startIcon={<ClearIcon />}
              color="error"
              onClick={() => { 
                grocery.clear(); 
                setItems([]); 
                setChecked({});
              }}
              sx={{ 
                borderRadius: 2,
                px: 3
              }}
            >
              Clear All
            </Button>
          </Stack>
        </Paper>
      )}
    </Box>
  );
}
