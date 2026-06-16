import {useEffect, useRef} from 'react';
import {PermissionsAndroid, Platform, AppState, AppStateStatus} from 'react-native';
import Geolocation from 'react-native-geolocation-service';
import {firestore} from '../config/firebase';
import {useAuthStore} from '../store/authStore';
import {useDemoDataStore} from '../store/demoDataStore';

const THROTTLE_TIME_MS = 30000; // 30 seconds

export function useLocationTracking(driverId: string | undefined) {
  const lastUpdateRef = useRef<number>(0);
  const watchIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (!driverId) {
      // Clear listener if logged out
      if (watchIdRef.current !== null) {
        Geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      useAuthStore.getState().setLocationBlocked(false, null);
      return;
    }

    let isMounted = true;
    let activeInterval: any = null;

    // Active checker to query GPS status directly
    const checkActualGPSStatus = () => {
      if (!isMounted) return;

      Geolocation.getCurrentPosition(
        (_position) => {
          if (!isMounted) return;
          // Clear blocker if GPS/Location is enabled and working
          useAuthStore.getState().setLocationBlocked(false, null);
        },
        (error) => {
          if (!isMounted) return;
          console.warn(`GPS active check error: ${error.code} - ${error.message}`);
          const setLocationBlocked = useAuthStore.getState().setLocationBlocked;
          if (error.code === 1) { // PERMISSION_DENIED
            setLocationBlocked(true, 'permission');
          } else if (error.code === 2 || error.code === 5) { 
            // Treat POSITION_UNAVAILABLE or SETTINGS_NOT_SATISFIED as disabled
            setLocationBlocked(true, 'disabled');
          }
        },
        {
          enableHighAccuracy: false, // Use low accuracy (network/wifi) to check if location services are active, avoiding indoor GPS signal timeouts
          timeout: 5000,
          maximumAge: 10000, // Accept cached location up to 10s old for instant checks
        }
      );
    };

    const startTracking = () => {
      if (!isMounted) return;

      // Clear any existing watcher to prevent duplicates
      if (watchIdRef.current !== null) {
        Geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }

      const watchId = Geolocation.watchPosition(
        (position) => {
          const {latitude, longitude} = position.coords;
          const isDemoMode = useAuthStore.getState().isDemoMode;

          // Clear blocker on successful position tracking
          useAuthStore.getState().setLocationBlocked(false, null);

          // Always update the local state so the UI can display coordinates in real-time
          useDemoDataStore.getState().updateDriverLocation(latitude, longitude);

          if (!isDemoMode) {
            // In real mode, update Firestore (throttled to avoid spamming writes)
            const now = Date.now();
            if (now - lastUpdateRef.current >= THROTTLE_TIME_MS) {
              lastUpdateRef.current = now;
              firestore()
                .collection('drivers')
                .doc(driverId)
                .update({
                  latitude,
                  longitude,
                  locationUpdatedAt: firestore.FieldValue.serverTimestamp(),
                })
                .catch((err) => {
                  console.error('Error updating location in firestore:', err);
                });
            }
          }
        },
        (error) => {
          console.warn(`Location watch error: ${error.code} - ${error.message}`);
          const setLocationBlocked = useAuthStore.getState().setLocationBlocked;
          if (error.code === 1) { // PERMISSION_DENIED
            setLocationBlocked(true, 'permission');
          } else if (error.code === 2 || error.code === 5) {
            setLocationBlocked(true, 'disabled');
          }
        },
        {
          enableHighAccuracy: true,
          distanceFilter: 15, // minimum distance (meters) to trigger update
          interval: 15000, // Android: update every 15 seconds
          fastestInterval: 10000, // Android: update every 10 seconds
          accuracy: {
            android: 'high',
            ios: 'best',
          },
          showLocationDialog: true, // Show system pop-up to turn on GPS
          forceRequestLocation: true,
        },
      );

      watchIdRef.current = watchId;
    };

    const checkAndRequestPermission = async () => {
      if (!isMounted) return;

      try {
        if (Platform.OS === 'android') {
          const hasPermission = await PermissionsAndroid.check(
            PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          );

          if (hasPermission) {
            checkActualGPSStatus();
            startTracking();
          } else {
            useAuthStore.getState().setLocationBlocked(true, 'permission');
            const granted = await PermissionsAndroid.request(
              PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
              {
                title: 'Driver Location Permission / ड्राइवर लोकेशन अनुमति',
                message:
                  'Driver App needs access to your location to share delivery status with the administrator.\nड्राइवर ऐप को एडमिन के साथ डिलीवरी स्थिति साझा करने के लिए आपकी लोकेशन की आवश्यकता है।',
                buttonNeutral: 'Ask Me Later / बाद में पूछें',
                buttonNegative: 'Cancel / रद्द करें',
                buttonPositive: 'OK',
              },
            );

            if (granted === PermissionsAndroid.RESULTS.GRANTED) {
              useAuthStore.getState().setLocationBlocked(false, null);
              checkActualGPSStatus();
              startTracking();
            } else {
              useAuthStore.getState().setLocationBlocked(true, 'permission');
            }
          }
        } else if (Platform.OS === 'ios') {
          const authStatus = await Geolocation.requestAuthorization('whenInUse');
          if (authStatus === 'granted') {
            useAuthStore.getState().setLocationBlocked(false, null);
            checkActualGPSStatus();
            startTracking();
          } else {
            useAuthStore.getState().setLocationBlocked(true, 'permission');
          }
        }
      } catch (err) {
        console.error('Error checking/requesting location permission:', err);
      }
    };

    // Run initial checks
    checkAndRequestPermission();

    // Start active polling checks every 8 seconds
    activeInterval = setInterval(checkActualGPSStatus, 8000);

    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active') {
        checkAndRequestPermission();
      }
    };

    const appStateSubscription = AppState.addEventListener(
      'change',
      handleAppStateChange,
    );

    return () => {
      isMounted = false;
      if (activeInterval) {
        clearInterval(activeInterval);
      }
      appStateSubscription.remove();
      if (watchIdRef.current !== null) {
        Geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [driverId]);
}
