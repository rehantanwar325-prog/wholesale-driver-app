// Firestore Document Interfaces

export interface Product {
  id: string;
  name: string;
  totalQuantity: number;
  remainingQuantity: number;
  price?: number;
  unit: string; // e.g., "kg", "box", "piece"
  addedByAdmin: string;
  createdAt: FirebaseFirestoreTypes.Timestamp | Date;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  address: string;
  addedByAdmin: string;
  createdAt: FirebaseFirestoreTypes.Timestamp | Date;
}

export interface Driver {
  id: string;
  name: string;
  email: string;
  phone: string;
  isActive: boolean;
  createdAt: FirebaseFirestoreTypes.Timestamp | Date;
  createdByAdmin: string;
  latitude?: number;
  longitude?: number;
  locationUpdatedAt?: FirebaseFirestoreTypes.Timestamp | Date;
}

export interface Sale {
  id: string;
  driverId: string;
  driverName: string;
  customerId: string;
  customerName: string;
  productId: string;
  productName: string;
  quantitySold: number;
  pricePerUnit?: number;
  totalAmount?: number;
  saleTimestamp: FirebaseFirestoreTypes.Timestamp | Date;
  status: 'completed';
}

export interface ExpenseReport {
  id: string;
  driverId: string;
  driverName: string;
  type: 'petrol' | 'repair' | 'defective' | 'other';
  amount?: number;
  notes?: string;
  photoBase64: string; // Compressed JPEG base64 string
  timestamp: FirebaseFirestoreTypes.Timestamp | Date;
  status: 'pending' | 'approved' | 'rejected';
}

export interface PreOrder {
  id: string;
  driverId: string;
  customerId: string;
  customerName: string;
  customerAddress?: string;
  productId: string;
  productName: string;
  quantity: number;
  deliveryDate: FirebaseFirestoreTypes.Timestamp | Date;
  status: 'pending' | 'delivered';
}


// Navigation Types
import type {FirebaseFirestoreTypes} from '@react-native-firebase/firestore';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import type {BottomTabScreenProps} from '@react-navigation/bottom-tabs';
import type {CompositeScreenProps} from '@react-navigation/native';

export type AuthStackParamList = {
  Login: undefined;
};

export type DriverStackParamList = {
  MainTabHome: undefined;
  ReportExpense: undefined;
};

export type MainTabParamList = {
  Dashboard: undefined;
  Products: undefined;
  NewSale: undefined;
  MySales: undefined;
  Profile: undefined;
};

export type AuthStackScreenProps<T extends keyof AuthStackParamList> =
  NativeStackScreenProps<AuthStackParamList, T>;

export type MainTabScreenProps<T extends keyof MainTabParamList> =
  CompositeScreenProps<
    BottomTabScreenProps<MainTabParamList, T>,
    NativeStackScreenProps<DriverStackParamList>
  >;

export interface CartItem {
  product: Product;
  quantity: number;
}

// Sale Flow Step
export type SaleStep = 'selectCustomer' | 'selectProduct' | 'confirm';
