import {create} from 'zustand';
import type {Customer, Product, Sale, ExpenseReport, PreOrder} from '../types';
import {DEMO_CUSTOMERS, DEMO_PRODUCTS, DEMO_SALES, DEMO_PRE_ORDERS} from '../config/demoData';

interface DemoDataState {
  customers: Customer[];
  products: Product[];
  sales: Sale[];
  preOrders: PreOrder[];
  expenseReports: ExpenseReport[];
  driverLocation: { latitude: number; longitude: number } | null;
  setCustomers: (customers: Customer[]) => void;
  setProducts: (products: Product[]) => void;
  setSales: (sales: Sale[]) => void;
  setPreOrders: (preOrders: PreOrder[]) => void;
  addSale: (sale: Sale) => void;
  addExpenseReport: (report: ExpenseReport) => void;
  updateProductQuantity: (productId: string, qty: number) => void;
  updatePreOrderStatus: (preOrderId: string, status: 'pending' | 'delivered') => void;
  updateDriverLocation: (latitude: number, longitude: number) => void;
  resetDemoData: () => void;
}

export const useDemoDataStore = create<DemoDataState>((set) => ({
  customers: [...DEMO_CUSTOMERS],
  products: [...DEMO_PRODUCTS],
  sales: [...DEMO_SALES],
  preOrders: [...DEMO_PRE_ORDERS],
  expenseReports: [],
  driverLocation: null,
  setCustomers: (customers) => set({customers}),
  setProducts: (products) => set({products}),
  setSales: (sales) => set({sales}),
  setPreOrders: (preOrders) => set({preOrders}),
  addSale: (sale) => set((state) => ({sales: [sale, ...state.sales]})),
  addExpenseReport: (report) =>
    set((state) => ({expenseReports: [report, ...state.expenseReports]})),
  updateProductQuantity: (productId, qty) =>
    set((state) => ({
      products: state.products.map((p) =>
        p.id === productId
          ? {...p, remainingQuantity: Math.max(0, p.remainingQuantity - qty)}
          : p,
      ),
    })),
  updatePreOrderStatus: (preOrderId, status) =>
    set((state) => ({
      preOrders: state.preOrders.map((po) =>
        po.id === preOrderId ? {...po, status} : po
      ),
    })),
  updateDriverLocation: (latitude, longitude) =>
    set({driverLocation: {latitude, longitude}}),
  resetDemoData: () =>
    set({
      customers: [...DEMO_CUSTOMERS],
      products: [...DEMO_PRODUCTS],
      sales: [...DEMO_SALES],
      preOrders: [...DEMO_PRE_ORDERS],
      expenseReports: [],
      driverLocation: null,
    }),
}));

