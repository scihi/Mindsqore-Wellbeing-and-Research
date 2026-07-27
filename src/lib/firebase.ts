import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc, 
  addDoc, 
  query, 
  where, 
  getDocs, 
  orderBy, 
  limit,
  serverTimestamp
} from 'firebase/firestore';

import firebaseConfig from '../../firebase-applet-config.json';

// Initialize Firebase App
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);

// Initialize Firestore with specific database ID if available
export const firestore = firebaseConfig.firestoreDatabaseId 
  ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
  : getFirestore(app);

export interface UserProfileData {
  id: string;
  email: string;
  username: string;
  name?: string;
  role: string;
  portals?: string[];
  researcherProfile?: any;
  updatedAt?: string;
  createdAt?: string;
  [key: string]: any;
}

export interface ActivityData {
  id?: string;
  userId: string;
  type: string;
  title: string;
  description?: string;
  metadata?: Record<string, any>;
  timestamp?: string;
}

/**
 * Save or update user profile in Firestore
 */
export async function saveUserProfileToFirestore(userId: string, data: Partial<UserProfileData>): Promise<void> {
  if (!userId) return;
  try {
    const userRef = doc(firestore, 'users', userId);
    const existing = await getDoc(userRef);
    const payload = {
      ...data,
      updatedAt: new Date().toISOString()
    };
    if (existing.exists()) {
      await updateDoc(userRef, payload);
    } else {
      await setDoc(userRef, {
        ...payload,
        createdAt: data.createdAt || new Date().toISOString()
      });
    }
  } catch (err) {
    console.warn('[Firestore] Failed to save user profile:', err);
  }
}

/**
 * Load user profile from Firestore
 */
export async function getUserProfileFromFirestore(userId: string): Promise<UserProfileData | null> {
  if (!userId) return null;
  try {
    const userRef = doc(firestore, 'users', userId);
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      return { id: snap.id, ...snap.data() } as UserProfileData;
    }
    return null;
  } catch (err) {
    console.warn('[Firestore] Failed to load user profile:', err);
    return null;
  }
}

/**
 * Log a user activity in Firestore
 */
export async function logUserActivityToFirestore(userId: string, activity: Omit<ActivityData, 'userId'>): Promise<void> {
  if (!userId) return;
  try {
    const activitiesRef = collection(firestore, 'user_activities');
    await addDoc(activitiesRef, {
      userId,
      type: activity.type,
      title: activity.title,
      description: activity.description || '',
      metadata: activity.metadata || {},
      timestamp: new Date().toISOString(),
      createdServerAt: serverTimestamp()
    });
  } catch (err) {
    console.warn('[Firestore] Failed to log user activity:', err);
  }
}

/**
 * Fetch recent user activities from Firestore
 */
export async function getUserActivitiesFromFirestore(userId: string, maxResults = 50): Promise<ActivityData[]> {
  if (!userId) return [];
  try {
    const activitiesRef = collection(firestore, 'user_activities');
    const q = query(
      activitiesRef,
      where('userId', '==', userId),
      orderBy('timestamp', 'desc'),
      limit(maxResults)
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => ({
      id: d.id,
      ...d.data()
    })) as ActivityData[];
  } catch (err) {
    console.warn('[Firestore] Failed to query user activities:', err);
    return [];
  }
}

/**
 * Save user assessment responses to Firestore
 */
export async function saveUserResponseToFirestore(userId: string, responseData: Record<string, any>): Promise<void> {
  if (!userId) return;
  try {
    const responsesRef = collection(firestore, 'responses');
    await addDoc(responsesRef, {
      userId,
      ...responseData,
      createdAt: new Date().toISOString(),
      createdServerAt: serverTimestamp()
    });
  } catch (err) {
    console.warn('[Firestore] Failed to save response to Firestore:', err);
  }
}

/**
 * Fetch all user responses from Firestore
 */
export async function getUserResponsesFromFirestore(userId: string): Promise<any[]> {
  if (!userId) return [];
  try {
    const responsesRef = collection(firestore, 'responses');
    const q = query(responsesRef, where('userId', '==', userId));
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch (err) {
    console.warn('[Firestore] Failed to load responses from Firestore:', err);
    return [];
  }
}

export { app };
