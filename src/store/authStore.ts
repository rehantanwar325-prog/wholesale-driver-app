import {create} from 'zustand';
import {auth, firestore} from '../config/firebase';
import type {Driver} from '../types';
import {DEMO_DRIVER} from '../config/demoData';

interface AuthState {
  driver: Driver | null;
  isLoading: boolean;
  isAuthChecked: boolean;
  isDemoMode: boolean;
  error: string | null;
  isLocationBlocked: boolean;
  locationBlockReason: 'permission' | 'disabled' | null;

  login: (email: string, password: string) => Promise<void>;
  loginDemo: () => void;
  logout: () => Promise<void>;
  setDriver: (driver: Driver | null) => void;
  setLoading: (loading: boolean) => void;
  setAuthChecked: (checked: boolean) => void;
  clearError: () => void;
  checkAuthState: () => () => void;
  setLocationBlocked: (blocked: boolean, reason: 'permission' | 'disabled' | null) => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  driver: null,
  isLoading: false,
  isAuthChecked: false,
  isDemoMode: false,
  error: null,
  isLocationBlocked: false,
  locationBlockReason: null,

  login: async (email: string, password: string) => {
    try {
      set({isLoading: true, error: null, isDemoMode: false});

      // Sign in with Firebase Auth
      const userCredential = await auth().signInWithEmailAndPassword(
        email.trim(),
        password,
      );
      const uid = userCredential.user.uid;

      // Check if driver exists in Firestore
      const driverDoc = await firestore()
        .collection('drivers')
        .doc(uid)
        .get();

      if (!driverDoc.exists()) {
        await auth().signOut();
        set({
          isLoading: false,
          error: 'Driver account not found. Contact admin.',
        });
        return;
      }

      const driverData = driverDoc.data();

      // Check if driver is active
      if (!driverData?.isActive) {
        await auth().signOut();
        set({
          isLoading: false,
          error: 'Your account is deactivated. Contact admin.',
        });
        return;
      }

      const driver: Driver = {
        id: uid,
        name: driverData.name || '',
        email: driverData.email || '',
        phone: driverData.phone || '',
        isActive: driverData.isActive,
        createdAt: driverData.createdAt,
        createdByAdmin: driverData.createdByAdmin || '',
      };

      set({driver, isLoading: false, error: null});
    } catch (err: any) {
      let errorMessage = 'Login failed. Please try again.';

      if (err.code === 'auth/user-not-found') {
        errorMessage = 'No account found with this email.';
      } else if (err.code === 'auth/wrong-password') {
        errorMessage = 'Incorrect password. Please try again.';
      } else if (err.code === 'auth/invalid-email') {
        errorMessage = 'Invalid email address.';
      } else if (err.code === 'auth/too-many-requests') {
        errorMessage = 'Too many failed attempts. Try again later.';
      } else if (err.code === 'auth/network-request-failed') {
        errorMessage = 'Network error. Check your internet connection.';
      } else if (err.code === 'auth/invalid-credential') {
        errorMessage = 'Invalid email or password.';
      }

      set({isLoading: false, error: errorMessage});
    }
  },

  loginDemo: () => {
    set({
      isDemoMode: true,
      driver: DEMO_DRIVER,
      isAuthChecked: true,
      error: null,
      isLoading: false,
    });
  },

  logout: async () => {
    const {isDemoMode} = get();
    if (isDemoMode) {
      set({driver: null, isDemoMode: false, isLoading: false, error: null});
      return;
    }
    try {
      set({isLoading: true});
      await auth().signOut();
      set({driver: null, isLoading: false, error: null});
    } catch {
      set({isLoading: false, error: 'Logout failed. Please try again.'});
    }
  },

  setDriver: (driver: Driver | null) => set({driver}),
  setLoading: (isLoading: boolean) => set({isLoading}),
  setAuthChecked: (isAuthChecked: boolean) => set({isAuthChecked}),
  clearError: () => set({error: null}),
  setLocationBlocked: (isLocationBlocked: boolean, locationBlockReason: 'permission' | 'disabled' | null) =>
    set({isLocationBlocked, locationBlockReason}),

  checkAuthState: () => {
    const unsubscribe = auth().onAuthStateChanged(async user => {
      const {isDemoMode} = get();
      if (isDemoMode) {
        return; // Don't let Firebase auth state changes override demo mode
      }
      if (user) {
        try {
          const driverDoc = await firestore()
            .collection('drivers')
            .doc(user.uid)
            .get();

          if (driverDoc.exists() && driverDoc.data()?.isActive) {
            const driverData = driverDoc.data()!;
            set({
              driver: {
                id: user.uid,
                name: driverData.name || '',
                email: driverData.email || '',
                phone: driverData.phone || '',
                isActive: driverData.isActive,
                createdAt: driverData.createdAt,
                createdByAdmin: driverData.createdByAdmin || '',
              },
              isAuthChecked: true,
            });
          } else {
            await auth().signOut();
            set({driver: null, isAuthChecked: true});
          }
        } catch {
          set({driver: null, isAuthChecked: true});
        }
      } else {
        set({driver: null, isAuthChecked: true});
      }
    });

    return unsubscribe;
  },
}));
