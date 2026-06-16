import type {Customer, Product, Sale, Driver, PreOrder} from '../types';

export const DEMO_DRIVER: Driver = {
  id: 'demo-driver-001',
  name: 'Rajesh Kumar',
  email: 'rajesh.demo@driverapp.com',
  phone: '+91 98765 43210',
  isActive: true,
  createdAt: new Date('2025-01-15'),
  createdByAdmin: 'admin-001',
};

export const DEMO_CUSTOMERS: Customer[] = [
  {
    id: 'cust-001',
    name: 'Sharma General Store',
    phone: '+91 99887 76655',
    address: '12, MG Road, Sector 5, Jaipur',
    addedByAdmin: 'admin-001',
    createdAt: new Date('2025-02-10'),
  },
  {
    id: 'cust-002',
    name: 'Gupta Kirana Bhandar',
    phone: '+91 88776 65544',
    address: '45, Station Road, Ajmer',
    addedByAdmin: 'admin-001',
    createdAt: new Date('2025-02-15'),
  },
  {
    id: 'cust-003',
    name: 'Patel Supermart',
    phone: '+91 77665 54433',
    address: '78, Ring Road, Ahmedabad',
    addedByAdmin: 'admin-001',
    createdAt: new Date('2025-03-01'),
  },
  {
    id: 'cust-004',
    name: 'Singh Wholesale',
    phone: '+91 66554 43322',
    address: '23, GT Road, Ludhiana',
    addedByAdmin: 'admin-001',
    createdAt: new Date('2025-03-10'),
  },
  {
    id: 'cust-005',
    name: 'Mehta Provision Store',
    phone: '+91 55443 32211',
    address: '56, Mall Road, Shimla',
    addedByAdmin: 'admin-001',
    createdAt: new Date('2025-03-20'),
  },
  {
    id: 'cust-006',
    name: 'Verma & Sons Traders',
    phone: '+91 44332 21100',
    address: '89, Civil Lines, Delhi',
    addedByAdmin: 'admin-001',
    createdAt: new Date('2025-04-05'),
  },
];

export const DEMO_PRODUCTS: Product[] = [
  {
    id: 'prod-001',
    name: 'Tata Salt (1kg)',
    totalQuantity: 500,
    remainingQuantity: 342,
    unit: 'kg',
    addedByAdmin: 'admin-001',
    createdAt: new Date('2025-01-20'),
  },
  {
    id: 'prod-002',
    name: 'Fortune Sunflower Oil (5L)',
    totalQuantity: 200,
    remainingQuantity: 87,
    unit: 'piece',
    addedByAdmin: 'admin-001',
    createdAt: new Date('2025-01-20'),
  },
  {
    id: 'prod-003',
    name: 'Aashirvaad Atta (10kg)',
    totalQuantity: 300,
    remainingQuantity: 156,
    unit: 'kg',
    addedByAdmin: 'admin-001',
    createdAt: new Date('2025-01-25'),
  },
  {
    id: 'prod-004',
    name: 'Parle-G Biscuit (800g)',
    totalQuantity: 1000,
    remainingQuantity: 45,
    unit: 'piece',
    addedByAdmin: 'admin-001',
    createdAt: new Date('2025-02-01'),
  },
  {
    id: 'prod-005',
    name: 'Amul Butter (500g)',
    totalQuantity: 150,
    remainingQuantity: 8,
    unit: 'piece',
    addedByAdmin: 'admin-001',
    createdAt: new Date('2025-02-05'),
  },
  {
    id: 'prod-006',
    name: 'Britannia Bread',
    totalQuantity: 400,
    remainingQuantity: 210,
    unit: 'piece',
    addedByAdmin: 'admin-001',
    createdAt: new Date('2025-02-10'),
  },
  {
    id: 'prod-007',
    name: 'Surf Excel (1kg)',
    totalQuantity: 250,
    remainingQuantity: 178,
    unit: 'kg',
    addedByAdmin: 'admin-001',
    createdAt: new Date('2025-02-15'),
  },
  {
    id: 'prod-008',
    name: 'Nestle Maggi (12 pack)',
    totalQuantity: 600,
    remainingQuantity: 0,
    unit: 'piece',
    addedByAdmin: 'admin-001',
    createdAt: new Date('2025-02-20'),
  },
];

const now = new Date();
const todayMorning = new Date(now);
todayMorning.setHours(9, 30, 0, 0);
const todayAfternoon = new Date(now);
todayAfternoon.setHours(13, 15, 0, 0);
const todayEvening = new Date(now);
todayEvening.setHours(16, 45, 0, 0);

const yesterday = new Date(now);
yesterday.setDate(yesterday.getDate() - 1);
yesterday.setHours(10, 0, 0, 0);
const yesterday2 = new Date(now);
yesterday2.setDate(yesterday2.getDate() - 1);
yesterday2.setHours(14, 30, 0, 0);

const twoDaysAgo = new Date(now);
twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);
twoDaysAgo.setHours(11, 0, 0, 0);

export const DEMO_SALES: Sale[] = [
  {
    id: 'sale-001',
    driverId: 'demo-driver-001',
    driverName: 'Rajesh Kumar',
    customerId: 'cust-001',
    customerName: 'Sharma General Store',
    productId: 'prod-001',
    productName: 'Tata Salt (1kg)',
    quantitySold: 50,
    saleTimestamp: todayMorning,
    status: 'completed',
  },
  {
    id: 'sale-002',
    driverId: 'demo-driver-001',
    driverName: 'Rajesh Kumar',
    customerId: 'cust-002',
    customerName: 'Gupta Kirana Bhandar',
    productId: 'prod-002',
    productName: 'Fortune Sunflower Oil (5L)',
    quantitySold: 10,
    saleTimestamp: todayAfternoon,
    status: 'completed',
  },
  {
    id: 'sale-003',
    driverId: 'demo-driver-001',
    driverName: 'Rajesh Kumar',
    customerId: 'cust-003',
    customerName: 'Patel Supermart',
    productId: 'prod-003',
    productName: 'Aashirvaad Atta (10kg)',
    quantitySold: 20,
    saleTimestamp: todayEvening,
    status: 'completed',
  },
  {
    id: 'sale-004',
    driverId: 'demo-driver-001',
    driverName: 'Rajesh Kumar',
    customerId: 'cust-004',
    customerName: 'Singh Wholesale',
    productId: 'prod-006',
    productName: 'Britannia Bread',
    quantitySold: 30,
    saleTimestamp: yesterday,
    status: 'completed',
  },
  {
    id: 'sale-005',
    driverId: 'demo-driver-001',
    driverName: 'Rajesh Kumar',
    customerId: 'cust-005',
    customerName: 'Mehta Provision Store',
    productId: 'prod-007',
    productName: 'Surf Excel (1kg)',
    quantitySold: 15,
    saleTimestamp: yesterday2,
    status: 'completed',
  },
  {
    id: 'sale-006',
    driverId: 'demo-driver-001',
    driverName: 'Rajesh Kumar',
    customerId: 'cust-006',
    customerName: 'Verma & Sons Traders',
    productId: 'prod-002',
    productName: 'Fortune Sunflower Oil (5L)',
    quantitySold: 5,
    saleTimestamp: twoDaysAgo,
    status: 'completed',
  },
];

export const DEMO_PRE_ORDERS: PreOrder[] = [
  {
    id: 'pre-001',
    driverId: 'demo-driver-001',
    customerId: 'cust-004',
    customerName: 'Singh Wholesale',
    customerAddress: '23, GT Road, Ludhiana',
    productId: 'prod-004',
    productName: 'Parle-G Biscuit (800g)',
    quantity: 30,
    deliveryDate: new Date(),
    status: 'pending',
  },
  {
    id: 'pre-002',
    driverId: 'demo-driver-001',
    customerId: 'cust-005',
    customerName: 'Mehta Provision Store',
    customerAddress: '56, Mall Road, Shimla',
    productId: 'prod-006',
    productName: 'Britannia Bread',
    quantity: 50,
    deliveryDate: new Date(),
    status: 'pending',
  },
  {
    id: 'pre-003',
    driverId: 'demo-driver-001',
    customerId: 'cust-006',
    customerName: 'Verma & Sons Traders',
    customerAddress: '89, Civil Lines, Delhi',
    productId: 'prod-002',
    productName: 'Fortune Sunflower Oil (5L)',
    quantity: 15,
    deliveryDate: new Date(),
    status: 'pending',
  },
];

