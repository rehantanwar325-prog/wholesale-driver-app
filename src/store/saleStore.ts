import {create} from 'zustand';
import {firestore} from '../config/firebase';
import type {Customer, Product, Sale, SaleStep, CartItem, PreOrder} from '../types';
import {useAuthStore} from './authStore';
import {useDemoDataStore} from './demoDataStore';

interface SaleState {
  currentStep: SaleStep;
  selectedCustomer: Customer | null;
  cart: CartItem[];
  isSubmitting: boolean;
  error: string | null;
  successSales: Sale[] | null;

  setStep: (step: SaleStep) => void;
  setCustomer: (customer: Customer) => void;
  addToCart: (product: Product, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  clearError: () => void;
  resetSale: () => void;
  confirmSale: (driverId: string, driverName: string) => Promise<void>;
  confirmPreOrderDelivery: (preOrder: PreOrder, driverId: string, driverName: string) => Promise<void>;
}

export const useSaleStore = create<SaleState>((set, get) => ({
  currentStep: 'selectCustomer',
  selectedCustomer: null,
  cart: [],
  isSubmitting: false,
  error: null,
  successSales: null,

  setStep: (currentStep: SaleStep) => set({currentStep}),

  setCustomer: (customer: Customer) =>
    set({selectedCustomer: customer, currentStep: 'selectProduct'}),

  addToCart: (product: Product, quantity: number) => {
    const {cart} = get();
    const existingIndex = cart.findIndex(item => item.product.id === product.id);
    if (existingIndex > -1) {
      const newCart = [...cart];
      newCart[existingIndex].quantity = quantity;
      set({cart: newCart});
    } else {
      set({cart: [...cart, {product, quantity}]});
    }
  },

  removeFromCart: (productId: string) => {
    const {cart} = get();
    set({cart: cart.filter(item => item.product.id !== productId)});
  },

  updateCartQuantity: (productId: string, quantity: number) => {
    const {cart} = get();
    set({
      cart: cart.map(item =>
        item.product.id === productId ? {...item, quantity} : item
      ),
    });
  },

  clearCart: () => set({cart: []}),

  clearError: () => set({error: null}),

  resetSale: () =>
    set({
      currentStep: 'selectCustomer',
      selectedCustomer: null,
      cart: [],
      isSubmitting: false,
      error: null,
      successSales: null,
    }),

  confirmSale: async (driverId: string, driverName: string) => {
    const {selectedCustomer, cart} = get();

    if (!selectedCustomer || cart.length === 0) {
      set({error: 'Missing sale information. Please add products.'});
      return;
    }

    // Validate all items in cart first
    for (const item of cart) {
      if (item.quantity <= 0) {
        set({error: `Please enter a valid quantity for ${item.product.name}.`});
        return;
      }
      if (item.quantity > item.product.remainingQuantity) {
        set({error: `Quantity for ${item.product.name} exceeds available stock.`});
        return;
      }
    }

    const isDemoMode = useAuthStore.getState().isDemoMode;

    if (isDemoMode) {
      try {
        set({isSubmitting: true, error: null});

        const newSales: Sale[] = [];
        const timestamp = new Date();

        for (const item of cart) {
          const newSale: Sale = {
            id: `demo-sale-${Date.now()}-${item.product.id}`,
            driverId,
            driverName,
            customerId: selectedCustomer.id,
            customerName: selectedCustomer.name,
            productId: item.product.id,
            productName: item.product.name,
            quantitySold: item.quantity,
            saleTimestamp: timestamp,
            status: 'completed',
          };

          // Update the demo state
          useDemoDataStore.getState().addSale(newSale);
          useDemoDataStore.getState().updateProductQuantity(item.product.id, item.quantity);
          newSales.push(newSale);
        }

        set({successSales: newSales, isSubmitting: false});
      } catch (err: any) {
        set({
          isSubmitting: false,
          error: err.message || 'Failed to complete demo sale.',
        });
      }
      return;
    }

    try {
      set({isSubmitting: true, error: null});

      // Use a Firestore transaction to ensure atomicity across all products
      await firestore().runTransaction(async transaction => {
        const productRefs = cart.map(item => ({
          ref: firestore().collection('products').doc(item.product.id),
          item,
        }));

        // Fetch all product docs in the transaction first
        const docs = await Promise.all(
          productRefs.map(p => transaction.get(p.ref))
        );

        // Validate all quantities first before making changes
        for (let i = 0; i < productRefs.length; i++) {
          const doc = docs[i];
          const {item} = productRefs[i];
          if (!doc.exists()) {
            throw new Error(`Product "${item.product.name}" no longer exists.`);
          }

          const currentRemaining = doc.data()?.remainingQuantity ?? 0;

          if (item.quantity > currentRemaining) {
            throw new Error(
              `Only ${currentRemaining} ${item.product.unit}(s) of "${item.product.name}" available.`,
            );
          }
        }

        const successSalesList: Sale[] = [];

        // Apply modifications
        for (let i = 0; i < productRefs.length; i++) {
          const {ref, item} = productRefs[i];

          // Create the sale document
          const saleRef = firestore().collection('sales').doc();
          const saleData = {
            driverId,
            driverName,
            customerId: selectedCustomer.id,
            customerName: selectedCustomer.name,
            productId: item.product.id,
            productName: item.product.name,
            quantitySold: item.quantity,
            saleTimestamp: firestore.FieldValue.serverTimestamp(),
            status: 'completed' as const,
          };

          transaction.set(saleRef, saleData);

          // Decrement remainingQuantity
          transaction.update(ref, {
            remainingQuantity: firestore.FieldValue.increment(-item.quantity),
          });

          successSalesList.push({
            id: saleRef.id,
            ...saleData,
            saleTimestamp: new Date(),
          });
        }

        set({successSales: successSalesList, isSubmitting: false});
      });
    } catch (err: any) {
      set({
        isSubmitting: false,
        error: err.message || 'Failed to complete sale. Please try again.',
      });
    }
  },

  confirmPreOrderDelivery: async (preOrder: PreOrder, driverId: string, driverName: string) => {
    const isDemoMode = useAuthStore.getState().isDemoMode;

    if (isDemoMode) {
      const products = useDemoDataStore.getState().products;
      const product = products.find(p => p.id === preOrder.productId);
      if (!product) {
        throw new Error('Product not found in system.');
      }
      if (preOrder.quantity > product.remainingQuantity) {
        throw new Error(`Insufficient stock. Only ${product.remainingQuantity} units left.`);
      }

      try {
        set({isSubmitting: true, error: null});

        const newSale: Sale = {
          id: `demo-sale-${Date.now()}-${preOrder.productId}`,
          driverId,
          driverName,
          customerId: preOrder.customerId,
          customerName: preOrder.customerName,
          productId: preOrder.productId,
          productName: preOrder.productName,
          quantitySold: preOrder.quantity,
          saleTimestamp: new Date(),
          status: 'completed',
        };

        // Update the demo store
        useDemoDataStore.getState().addSale(newSale);
        useDemoDataStore.getState().updateProductQuantity(preOrder.productId, preOrder.quantity);
        useDemoDataStore.getState().updatePreOrderStatus(preOrder.id, 'delivered');

        set({isSubmitting: false});
      } catch (err: any) {
        set({
          isSubmitting: false,
          error: err.message || 'Failed to complete pre-order delivery.',
        });
        throw err;
      }
      return;
    }

    try {
      set({isSubmitting: true, error: null});

      await firestore().runTransaction(async transaction => {
        const productRef = firestore().collection('products').doc(preOrder.productId);
        const preOrderRef = firestore().collection('pre_orders').doc(preOrder.id);
        const saleRef = firestore().collection('sales').doc();

        const productDoc = await transaction.get(productRef);
        if (!productDoc.exists()) {
          throw new Error(`Product "${preOrder.productName}" no longer exists.`);
        }

        const currentRemaining = productDoc.data()?.remainingQuantity ?? 0;
        if (preOrder.quantity > currentRemaining) {
          throw new Error(
            `Only ${currentRemaining} units of "${preOrder.productName}" available. Pre-order requires ${preOrder.quantity} units.`,
          );
        }

        const saleData = {
          driverId,
          driverName,
          customerId: preOrder.customerId,
          customerName: preOrder.customerName,
          productId: preOrder.productId,
          productName: preOrder.productName,
          quantitySold: preOrder.quantity,
          saleTimestamp: firestore.FieldValue.serverTimestamp(),
          status: 'completed' as const,
        };

        // Create the sale
        transaction.set(saleRef, saleData);

        // Update stock
        transaction.update(productRef, {
          remainingQuantity: firestore.FieldValue.increment(-preOrder.quantity),
        });

        // Mark pre-order as delivered
        transaction.update(preOrderRef, {
          status: 'delivered',
        });
      });

      set({isSubmitting: false});
    } catch (err: any) {
      set({
        isSubmitting: false,
        error: err.message || 'Failed to complete pre-order delivery. Please try again.',
      });
      throw err;
    }
  },
}));
