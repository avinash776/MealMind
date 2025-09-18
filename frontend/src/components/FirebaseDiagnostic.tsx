import { useEffect, useState } from 'react';
import { Alert, Box, Button, Typography, Chip, Stack } from '@mui/material';
import { auth } from '../lib/firebase';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorIcon from '@mui/icons-material/Error';
import InfoIcon from '@mui/icons-material/Info';

export default function FirebaseDiagnostic() {
  const [status, setStatus] = useState<{
    connected: boolean;
    domain: string;
    config: boolean;
    googleEnabled: boolean;
    message: string;
  }>({
    connected: false,
    domain: window.location.origin,
    config: false,
    googleEnabled: false,
    message: 'Checking...'
  });

  useEffect(() => {
    const checkFirebase = async () => {
      try {
        // Check if Firebase is properly initialized
        if (!auth) {
          setStatus({
            connected: false,
            domain: window.location.origin,
            config: false,
            googleEnabled: false,
            message: 'Firebase not initialized'
          });
          return;
        }

        // Check auth state
        const unsubscribe = auth.onAuthStateChanged((user) => {
          setStatus({
            connected: true,
            domain: window.location.origin,
            config: true,
            googleEnabled: true, // Assume enabled if auth is working
            message: user ? `Connected as ${user.displayName || user.email}` : 'Firebase connected, ready for authentication'
          });
        });

        return () => unsubscribe();
      } catch (error: any) {
        setStatus({
          connected: false,
          domain: window.location.origin,
          config: false,
          googleEnabled: false,
          message: `Error: ${error.message}`
        });
      }
    };

    checkFirebase();
  }, []);

  const copyDomain = () => {
    navigator.clipboard.writeText(status.domain);
  };

  return (
    <Box sx={{ mb: 2 }}>
      <Alert 
        severity={status.connected ? 'success' : 'warning'} 
        icon={status.connected ? <CheckCircleIcon /> : <InfoIcon />}
      >
        <Stack spacing={1}>
          <Typography variant="body2">
            <strong>Firebase Status:</strong> {status.message}
          </Typography>
          <Stack direction="row" spacing={1} alignItems="center">
            <Typography variant="body2">
              <strong>Current Domain:</strong>
            </Typography>
            <Chip 
              label={status.domain} 
              size="small" 
              onClick={copyDomain}
              sx={{ cursor: 'pointer' }}
            />
            <Button size="small" onClick={copyDomain}>
              Copy
            </Button>
          </Stack>
          {!status.connected && (
            <Typography variant="body2" color="text.secondary">
              💡 If Google login fails, add this domain to Firebase Console → Authentication → Settings → Authorized domains
            </Typography>
          )}
          <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
            <Button 
              size="small" 
              href="https://console.firebase.google.com/project/mealmind-9e7c2/authentication/providers" 
              target="_blank"
              rel="noopener noreferrer"
            >
              Enable Google Auth
            </Button>
            <Button 
              size="small" 
              href="https://console.firebase.google.com/project/mealmind-9e7c2/authentication/settings" 
              target="_blank"
              rel="noopener noreferrer"
            >
              Add Domain
            </Button>
          </Stack>
        </Stack>
      </Alert>
    </Box>
  );
}
