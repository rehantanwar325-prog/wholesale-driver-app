import React, {useEffect} from 'react';
import {ActivityIndicator, View, StyleSheet, Text, TouchableOpacity, Linking, Alert} from 'react-native';
import {NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import {useAuthStore} from '../store/authStore';
import {useLocationTracking} from '../hooks/useLocationTracking';
import type {AuthStackParamList, DriverStackParamList, MainTabParamList} from '../types';

import LoginScreen from '../screens/LoginScreen';
import DashboardScreen from '../screens/DashboardScreen';
import ProductsScreen from '../screens/ProductsScreen';
import NewSaleScreen from '../screens/NewSaleScreen';
import MySalesScreen from '../screens/MySalesScreen';
import ProfileScreen from '../screens/ProfileScreen';
import ReportExpenseScreen from '../screens/ReportExpenseScreen';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const DriverStack = createNativeStackNavigator<DriverStackParamList>();
const MainTab = createBottomTabNavigator<MainTabParamList>();

const COLORS = {
  primary: '#6366F1', // Indigo
  white: '#FFFFFF',
  gray: '#94A3B8', // Slate-400
  background: '#F8FAFC', // Slate-50
};

function AuthNavigator() {
  return (
    <AuthStack.Navigator screenOptions={{headerShown: false}}>
      <AuthStack.Screen name="Login" component={LoginScreen} />
    </AuthStack.Navigator>
  );
}

function MainNavigator() {
  return (
    <MainTab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.gray,
        tabBarStyle: {
          backgroundColor: COLORS.white,
          borderTopWidth: 1,
          borderTopColor: '#F1F5F9',
          height: 68,
          paddingBottom: 10,
          paddingTop: 8,
          elevation: 12,
          shadowColor: '#0F172A',
          shadowOffset: {width: 0, height: -4},
          shadowOpacity: 0.06,
          shadowRadius: 10,
        },
        tabBarLabelStyle: {
          fontSize: 9,
          fontWeight: '600',
        },
        tabBarItemStyle: {
          paddingHorizontal: 0,
        },
        tabBarAllowFontScaling: false,
      }}>
      <MainTab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{
          tabBarLabel: 'Home',
          tabBarIcon: ({color, size}) => (
            <Icon name="view-dashboard" size={size} color={color} />
          ),
        }}
      />
      <MainTab.Screen
        name="Products"
        component={ProductsScreen}
        options={{
          tabBarLabel: 'Stock',
          tabBarIcon: ({color, size}) => (
            <Icon name="package-variant" size={size} color={color} />
          ),
        }}
      />
      <MainTab.Screen
        name="NewSale"
        component={NewSaleScreen}
        options={{
          tabBarLabel: 'New\u00A0Sale',
          tabBarIcon: ({color}) => (
            <Icon name="cart-plus" size={28} color={color} />
          ),
        }}
      />
      <MainTab.Screen
        name="MySales"
        component={MySalesScreen}
        options={{
          tabBarLabel: 'My\u00A0Sales',
          tabBarIcon: ({color, size}) => (
            <Icon name="receipt" size={size} color={color} />
          ),
        }}
      />
      <MainTab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarLabel: 'Profile',
          tabBarIcon: ({color, size}) => (
            <Icon name="account-circle" size={size} color={color} />
          ),
        }}
      />
    </MainTab.Navigator>
  );
}

function DriverNavigator() {
  return (
    <DriverStack.Navigator screenOptions={{headerShown: false}}>
      <DriverStack.Screen name="MainTabHome" component={MainNavigator} />
      <DriverStack.Screen name="ReportExpense" component={ReportExpenseScreen} />
    </DriverStack.Navigator>
  );
}

function LocationBlockerScreen({reason}: {reason: 'permission' | 'disabled' | null}) {
  const isPermission = reason === 'permission';

  const handleOpenSettings = () => {
    Linking.openSettings().catch(() => {
      Alert.alert('Error', 'Unable to open settings. Please open settings manually.');
    });
  };

  return (
    <View style={styles.blockerContainer}>
      <View style={styles.blockerCard}>
        <View style={[styles.iconCircle, isPermission ? styles.iconCircleBlue : styles.iconCircleOrange]}>
          <Icon
            name={isPermission ? 'map-marker-off' : 'crosshairs-gps'}
            size={54}
            color={isPermission ? '#3B82F6' : '#F59E0B'}
          />
        </View>

        <Text style={styles.blockerTitle}>
          {isPermission ? 'Location Permission Required' : 'GPS / Location Disabled'}
        </Text>
        <Text style={styles.blockerHindiTitle}>
          {isPermission ? 'लोकेशन की अनुमति आवश्यक है' : 'GPS / लोकेशन बंद है'}
        </Text>

        <Text style={styles.blockerDesc}>
          {isPermission
            ? 'This app tracks your delivery route to share status with the admin. Please grant "Always Allow" or "Allow While Using App" permission.'
            : 'Your device GPS is turned off. Please turn on Location Services in your phone settings to continue using the app.'}
        </Text>
        <Text style={styles.blockerHindiDesc}>
          {isPermission
            ? 'यह ऐप एडमिन के साथ डिलीवरी रूट ट्रैक करता है। कृपया ऐप सेटिंग में जाकर लोकेशन की अनुमति (Allow) दें।'
            : 'आपके फ़ोन का GPS बंद है। कृपया फ़ोन की सेटिंग में जाकर लोकेशन/GPS चालू करें।'}
        </Text>

        <TouchableOpacity style={styles.blockerButton} onPress={handleOpenSettings} activeOpacity={0.85}>
          <Icon name="cog" size={18} color="#FFFFFF" />
          <Text style={styles.blockerButtonText}>Open Settings / सेटिंग खोलें</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function AppNavigator() {
  const {driver, isAuthChecked, checkAuthState, isLocationBlocked, locationBlockReason} = useAuthStore();

  // Activate location tracking when driver is logged in
  useLocationTracking(driver?.id);

  useEffect(() => {
    const unsubscribe = checkAuthState();
    return () => unsubscribe();
  }, [checkAuthState]);

  if (!isAuthChecked) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (driver && isLocationBlocked) {
    return <LocationBlockerScreen reason={locationBlockReason} />;
  }

  return (
    <NavigationContainer>
      {driver ? <DriverNavigator /> : <AuthNavigator />}
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  blockerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 24,
  },
  blockerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    padding: 28,
    alignItems: 'center',
    width: '100%',
    elevation: 8,
    shadowColor: '#0F172A',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  iconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  iconCircleBlue: {
    backgroundColor: '#EFF6FF',
  },
  iconCircleOrange: {
    backgroundColor: '#FFFBEB',
  },
  blockerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
  },
  blockerHindiTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#6366F1',
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 16,
  },
  blockerDesc: {
    fontSize: 13,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 18,
    fontWeight: '500',
  },
  blockerHindiDesc: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 16,
    fontWeight: '500',
    marginTop: 8,
    marginBottom: 24,
  },
  blockerButton: {
    backgroundColor: '#6366F1',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 16,
    width: '100%',
    elevation: 3,
    shadowColor: '#6366F1',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.15,
    shadowRadius: 6,
  },
  blockerButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
