import { initializeApp } from 'firebase/app';
import { getAnalytics, isSupported } from 'firebase/analytics';
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut } from 'firebase/auth';

const firebaseConfig = {
  apiKey: 'AIzaSyDMhrlHgAciRUI9Mum8AM7OTkAGGtYjS98',
  authDomain: 'mealmind-9e7c2.firebaseapp.com',
  projectId: 'mealmind-9e7c2',
  storageBucket: 'mealmind-9e7c2.firebasestorage.app',
  messagingSenderId: '96202408221',
  appId: '1:96202408221:web:997ba043baa125728421f4',
  measurementId: 'G-BQLJFSBMK2'
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Init analytics only on supported environments
isSupported().then((ok)=>{ if(ok) getAnalytics(app); }).catch(()=>{});

export async function googleSignIn() {
  try {
    // Check if we're running in development
    const isDev = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    
    if (isDev) {
      console.log('🔥 Firebase Development Mode');
      console.log('Current domain:', window.location.origin);
      console.log('Make sure this domain is added to Firebase Console > Authentication > Settings > Authorized domains');
    }
    
    const provider = new GoogleAuthProvider();
    provider.addScope('email');
    provider.addScope('profile');
    
    // Set custom parameters
    provider.setCustomParameters({
      prompt: 'select_account'
    });
    
    console.log('🚀 Attempting Google Sign-in...');
    const result = await signInWithPopup(auth, provider);
    const user = result.user;
    console.log('✅ Google Sign-in successful:', {
      uid: user.uid,
      displayName: user.displayName,
      email: user.email
    });
    return { uid: user.uid, displayName: user.displayName || user.email || 'user' };
  } catch (error: any) {
    console.error('❌ Google Sign-in error:', error);
    
    // Handle specific error cases
    if (error.code === 'auth/popup-closed-by-user') {
      throw new Error('Sign-in was cancelled. Please try again.');
    } else if (error.code === 'auth/popup-blocked') {
      throw new Error('Popup was blocked by your browser. Please allow popups for this site and try again.');
    } else if (error.code === 'auth/cancelled-popup-request') {
      throw new Error('Another sign-in popup is already open. Please close it and try again.');
    } else if (error.code === 'auth/unauthorized-domain') {
      throw new Error(`This domain (${window.location.origin}) is not authorized. Please add it to Firebase Console > Authentication > Settings > Authorized domains.`);
    } else if (error.code === 'auth/operation-not-allowed') {
      throw new Error('Google sign-in is not enabled in Firebase. Please enable it in Firebase Console > Authentication > Sign-in method > Google.');
    } else {
      throw new Error(`Sign-in failed: ${error.message || 'Unknown error'}. Please check browser console for details.`);
    }
  }
}

export function onAuth(cb: (u: { uid: string, displayName: string } | undefined) => void){
  return onAuthStateChanged(auth, (u)=> cb(u? { uid: u.uid, displayName: u.displayName||'user' } : undefined));
}

export async function logout(){ await signOut(auth); }
