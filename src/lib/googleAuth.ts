import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged, 
  User,
  browserLocalPersistence,
  setPersistence
} from 'firebase/auth';
import { app, auth } from './firebase';

export { auth };

// Use browserLocalPersistence to keep user logged in across refreshes
setPersistence(auth, browserLocalPersistence);

const provider = new GoogleAuthProvider();
provider.addScope('email');
provider.addScope('profile');

let isSigningIn = false;
let cachedAccessToken: string | null = null;

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      // Note: onAuthStateChanged doesn't directly provide the OAuth token.
      // We usually get it from the sign-in result.
      // If we already have it in memory, use it.
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else {
        // If no cached token, the user might need to sign in again to get a fresh token
        // for Workspace APIs, unless we implement token refresh (complex for client-side only).
        // For now, we'll signal that we might need auth if they want to use Workspace features.
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

export const googleSignIn = async (): Promise<{ user: User; accessToken: string; idToken: string | null } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    cachedAccessToken = credential?.accessToken || null;
    const idToken = await result.user.getIdToken();
    return { user: result.user, accessToken: cachedAccessToken || '', idToken };
  } catch (error: any) {
    console.error('Sign in error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const googleSignInWithWorkspaceScopes = async (): Promise<{ user: User; accessToken: string; idToken: string | null } | null> => {
  try {
    isSigningIn = true;
    const workspaceProvider = new GoogleAuthProvider();
    workspaceProvider.addScope('email');
    workspaceProvider.addScope('profile');
    workspaceProvider.addScope('https://www.googleapis.com/auth/spreadsheets');
    workspaceProvider.addScope('https://www.googleapis.com/auth/forms.body');
    workspaceProvider.addScope('https://www.googleapis.com/auth/drive.file');

    const result = await signInWithPopup(auth, workspaceProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    cachedAccessToken = credential?.accessToken || null;
    const idToken = await result.user.getIdToken();
    return { user: result.user, accessToken: cachedAccessToken || '', idToken };
  } catch (error: any) {
    console.error('Sign in with workspace scopes error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken;
};

export const logout = async () => {
  await auth.signOut();
  cachedAccessToken = null;
};
