import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  StatusBar,
  Modal,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {firestore} from '../config/firebase';
import {useAuthStore} from '../store/authStore';
import {useSaleStore} from '../store/saleStore';
import {useDemoDataStore} from '../store/demoDataStore';
import type {Customer, Product} from '../types';
import ReceiptModal from '../components/ReceiptModal';

const COLORS = {
  primary: '#6366F1', // Indigo
  primaryDark: '#4F46E5', // Dark Indigo
  white: '#FFFFFF',
  background: '#F8FAFC', // Slate-50
  text: '#0F172A', // Slate-900
  textSecondary: '#475569', // Slate-600
  green: '#10B981', // Emerald
  greenBg: '#ECFDF5',
  orange: '#F59E0B',
  red: '#EF4444',
  border: '#E2E8F0', // Slate-200
  success: '#10B981',
  successBg: '#ECFDF5',
};

const STEPS = [
  {key: 'selectCustomer', label: 'Customer', icon: 'account'},
  {key: 'selectProduct', label: 'Products', icon: 'package-variant'},
  {key: 'confirm', label: 'Confirm', icon: 'check-circle'},
];

export default function NewSaleScreen({navigation}: any) {
  const {driver, isDemoMode} = useAuthStore();
  const demoCustomers = useDemoDataStore(state => state.customers);
  const demoProducts = useDemoDataStore(state => state.products);
  const {
    currentStep,
    selectedCustomer,
    cart,
    isSubmitting,
    error,
    successSales,
    setStep,
    setCustomer,
    addToCart,
    removeFromCart,
    updateCartQuantity,
    clearError,
    resetSale,
    confirmSale,
  } = useSaleStore();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customerSearch, setCustomerSearch] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [loadingCustomers, setLoadingCustomers] = useState(true);
  const [loadingProducts, setLoadingProducts] = useState(true);

  // Modal State for Entering Quantity
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedProductForModal, setSelectedProductForModal] = useState<Product | null>(null);
  const [quantityInputText, setQuantityInputText] = useState('');
  const [selectedReceiptSale, setSelectedReceiptSale] = useState<any>(null);
  const [receiptVisible, setReceiptVisible] = useState(false);

  // Reset sale on mount
  useEffect(() => {
    resetSale();
  }, [resetSale]);

  // Fetch customers
  useEffect(() => {
    if (isDemoMode) {
      setCustomers(demoCustomers);
      setLoadingCustomers(false);
      return;
    }

    const unsubscribe = firestore()
      .collection('customers')
      .orderBy('name', 'asc')
      .onSnapshot(
        snapshot => {
          const data: Customer[] = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
          })) as Customer[];
          setCustomers(data);
          setLoadingCustomers(false);
        },
        err => {
          console.error('Error fetching customers:', err);
          setLoadingCustomers(false);
        },
      );
    return () => unsubscribe();
  }, [isDemoMode, demoCustomers]);

  // Fetch products (only with stock)
  useEffect(() => {
    if (isDemoMode) {
      setProducts(demoProducts.filter(p => p.remainingQuantity > 0));
      setLoadingProducts(false);
      return;
    }

    const unsubscribe = firestore()
      .collection('products')
      .where('remainingQuantity', '>', 0)
      .orderBy('remainingQuantity', 'desc')
      .onSnapshot(
        snapshot => {
          const data: Product[] = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
          })) as Product[];
          setProducts(data);
          setLoadingProducts(false);
        },
        err => {
          console.error('Error fetching products:', err);
          setLoadingProducts(false);
        },
      );
    return () => unsubscribe();
  }, [isDemoMode, demoProducts]);

  const filteredCustomers = customers.filter(
    c =>
      c.name.toLowerCase().includes(customerSearch.toLowerCase()) ||
      c.phone.includes(customerSearch),
  );

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(productSearch.toLowerCase()),
  );

  const handleConfirm = async () => {
    if (!driver) {
      return;
    }
    await confirmSale(driver.id, driver.name);
  };

  const handleGoBack = () => {
    if (currentStep === 'selectProduct') {
      setStep('selectCustomer');
    } else if (currentStep === 'confirm') {
      setStep('selectProduct');
    }
  };

  const currentStepIndex = STEPS.findIndex(s => s.key === currentStep);

  // Success Screen
  if (successSales && successSales.length > 0) {
    const firstSale = successSales[0];
    return (
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
        <View style={styles.successContainer}>
          <View style={styles.successIconWrap}>
            <Icon name="check-circle" size={72} color={COLORS.success} />
          </View>
          <Text style={styles.successTitle}>Sale Completed! 🎉</Text>
          <Text style={styles.successSubtitle}>
            Transactions recorded successfully
          </Text>

          <View style={styles.successCard}>
            <View style={styles.successRow}>
              <Text style={styles.successLabel}>Customer</Text>
              <Text style={styles.successValue}>
                {firstSale.customerName}
              </Text>
            </View>
            <View style={styles.divider} />
            <Text style={[styles.successLabel, {fontWeight: '700', marginBottom: 8}]}>
              Items Sold (Tap to view bill):
            </Text>
            <FlatList
              data={successSales}
              keyExtractor={item => item.id}
              showsVerticalScrollIndicator={false}
              renderItem={({item}) => (
                <TouchableOpacity
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingVertical: 8,
                    borderBottomWidth: successSales.length > 1 ? 0.5 : 0,
                    borderBottomColor: COLORS.border,
                  }}
                  activeOpacity={0.7}
                  onPress={() => {
                    setSelectedReceiptSale(item);
                    setReceiptVisible(true);
                  }}
                >
                  <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
                    <Icon name="receipt" size={16} color={COLORS.primary} />
                    <Text style={{fontSize: 14, color: COLORS.text, fontWeight: '600'}}>{item.productName}</Text>
                  </View>
                  <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
                    <Text style={{fontSize: 14, color: COLORS.green, fontWeight: '700'}}>{item.quantitySold} units</Text>
                    <Icon name="chevron-right" size={16} color="#CBD5E1" />
                  </View>
                </TouchableOpacity>
              )}
            />
          </View>

          <TouchableOpacity
            style={styles.viewReceiptBtn}
            onPress={() => {
              setSelectedReceiptSale(firstSale);
              setReceiptVisible(true);
            }}
            activeOpacity={0.85}>
            <Icon name="receipt" size={20} color={COLORS.primary} />
            <Text style={styles.viewReceiptBtnText}>View Digital Bill / डिजिटल रसीद देखें</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.newSaleBtn}
            onPress={() => resetSale()}
            activeOpacity={0.85}>
            <Icon name="plus" size={20} color={COLORS.white} />
            <Text style={styles.newSaleBtnText}>New Sale</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.backToDashBtn}
            onPress={() => {
              resetSale();
              navigation.navigate('Dashboard');
            }}
            activeOpacity={0.85}>
            <Text style={styles.backToDashText}>Back to Dashboard</Text>
          </TouchableOpacity>
        </View>

        <ReceiptModal
          visible={receiptVisible}
          onClose={() => setReceiptVisible(false)}
          sale={selectedReceiptSale}
        />
      </View>
    );
  }

  // Header Component for Products List
  const ListHeader = () => (
    <View>
      <View style={styles.selectedTag}>
        <Icon name="account-check" size={16} color={COLORS.green} />
        <Text style={styles.selectedTagText}>
          Customer: {selectedCustomer?.name}
        </Text>
      </View>

      {/* Cart Items List */}
      {cart.length > 0 && (
        <View style={styles.cartSection}>
          <Text style={styles.sectionSubtitle}>Selected Products</Text>
          {cart.map(item => (
            <View key={item.product.id} style={styles.cartItemRow}>
              <View style={styles.cartItemInfo}>
                <Text style={styles.cartItemName}>{item.product.name}</Text>
                <Text style={styles.cartItemStock}>
                  Stock: {item.product.remainingQuantity} {item.product.unit}
                </Text>
              </View>
              <View style={styles.cartItemControls}>
                <TouchableOpacity
                  onPress={() => {
                    if (item.quantity > 1) {
                      updateCartQuantity(item.product.id, item.quantity - 1);
                    } else {
                      removeFromCart(item.product.id);
                    }
                  }}
                  style={styles.controlBtn}
                  activeOpacity={0.75}>
                  <Icon name="minus" size={16} color={COLORS.primary} />
                </TouchableOpacity>
                <Text style={styles.controlQty}>{item.quantity}</Text>
                <TouchableOpacity
                  onPress={() => {
                    if (item.quantity < item.product.remainingQuantity) {
                      updateCartQuantity(item.product.id, item.quantity + 1);
                    } else {
                      Alert.alert(
                        'Stock Limit',
                        `Only ${item.product.remainingQuantity} ${item.product.unit}(s) available.`,
                      );
                    }
                  }}
                  style={styles.controlBtn}
                  activeOpacity={0.75}>
                  <Icon name="plus" size={16} color={COLORS.primary} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => removeFromCart(item.product.id)}
                  style={styles.deleteBtn}
                  activeOpacity={0.75}>
                  <Icon name="trash-can-outline" size={20} color={COLORS.red} />
                </TouchableOpacity>
              </View>
            </View>
          ))}
          <View style={styles.divider} />
        </View>
      )}

      <Text style={styles.sectionSubtitle}>Available Products</Text>
      <View style={styles.searchBox}>
        <Icon name="magnify" size={20} color={COLORS.textSecondary} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search products..."
          placeholderTextColor={COLORS.textSecondary}
          value={productSearch}
          onChangeText={setProductSearch}
        />
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.primary} />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerRow}>
          {currentStep !== 'selectCustomer' && (
            <TouchableOpacity onPress={handleGoBack} style={styles.backBtn}>
              <Icon name="arrow-left" size={24} color={COLORS.white} />
            </TouchableOpacity>
          )}
          <Text style={styles.headerTitle}>New Sale</Text>
        </View>

        {/* Step Indicator */}
        <View style={styles.stepIndicator}>
          {STEPS.map((step, index) => (
            <React.Fragment key={step.key}>
              <View style={styles.stepItem}>
                <View
                  style={[
                    styles.stepDot,
                    index <= currentStepIndex && styles.stepDotActive,
                  ]}>
                  <Icon
                    name={step.icon}
                    size={14}
                    color={
                      index <= currentStepIndex
                        ? COLORS.white
                        : COLORS.textSecondary
                    }
                  />
                </View>
                <Text
                  style={[
                    styles.stepLabel,
                    index <= currentStepIndex && styles.stepLabelActive,
                  ]}>
                  {step.label}
                </Text>
              </View>
              {index < STEPS.length - 1 && (
                <View
                  style={[
                    styles.stepLine,
                    index < currentStepIndex && styles.stepLineActive,
                  ]}
                />
              )}
            </React.Fragment>
          ))}
        </View>
      </View>

      {/* Error */}
      {error && (
        <View style={styles.errorBar}>
          <Icon name="alert-circle" size={18} color={COLORS.red} />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={clearError}>
            <Icon name="close" size={18} color={COLORS.red} />
          </TouchableOpacity>
        </View>
      )}

      {/* Step 1: Select Customer */}
      {currentStep === 'selectCustomer' && (
        <View style={styles.stepContent}>
          <Text style={styles.stepTitle}>Select Customer</Text>
          <View style={styles.searchBox}>
            <Icon name="magnify" size={20} color={COLORS.textSecondary} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by name or phone..."
              placeholderTextColor={COLORS.textSecondary}
              value={customerSearch}
              onChangeText={setCustomerSearch}
            />
          </View>

          {loadingCustomers ? (
            <ActivityIndicator
              size="large"
              color={COLORS.primary}
              style={styles.listLoader}
            />
          ) : (
            <FlatList
              data={filteredCustomers}
              keyExtractor={item => item.id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.listContent}
              renderItem={({item}) => (
                <TouchableOpacity
                  style={styles.listCard}
                  onPress={() => setCustomer(item)}
                  activeOpacity={0.75}>
                  <View style={styles.listIconWrap}>
                    <Icon name="account" size={22} color={COLORS.primary} />
                  </View>
                  <View style={styles.listInfo}>
                    <Text style={styles.listName}>{item.name}</Text>
                    <Text style={styles.listSub}>{item.phone}</Text>
                    <Text style={styles.listSub} numberOfLines={1}>
                      {item.address}
                    </Text>
                  </View>
                  <Icon
                    name="chevron-right"
                    size={24}
                    color={COLORS.textSecondary}
                  />
                </TouchableOpacity>
              )}
              ListEmptyComponent={
                <View style={styles.emptyState}>
                  <Icon
                    name="account-off"
                    size={48}
                    color="#94A3B8"
                  />
                  <Text style={styles.emptyTitle}>No customers found</Text>
                  <Text style={styles.emptySubtitle}>
                    Customers are added by the admin
                  </Text>
                </View>
              }
            />
          )}
        </View>
      )}

      {/* Step 2: Select Product */}
      {currentStep === 'selectProduct' && (
        <View style={styles.stepContent}>
          {loadingProducts ? (
            <ActivityIndicator
              size="large"
              color={COLORS.primary}
              style={styles.listLoader}
            />
          ) : (
            <FlatList
              data={filteredProducts}
              keyExtractor={item => item.id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.listContent}
              ListHeaderComponent={ListHeader}
              renderItem={({item}) => {
                const cartItem = cart.find(ci => ci.product.id === item.id);
                return (
                  <TouchableOpacity
                    style={[styles.listCard, cartItem && styles.listCardSelected]}
                    onPress={() => {
                      setSelectedProductForModal(item);
                      setQuantityInputText(cartItem ? cartItem.quantity.toString() : '');
                      setModalVisible(true);
                    }}
                    activeOpacity={0.75}>
                    <View
                      style={[
                        styles.listIconWrap,
                        {backgroundColor: '#FFF7ED'},
                      ]}>
                      <Icon
                        name="package-variant"
                        size={22}
                        color={COLORS.orange}
                      />
                    </View>
                    <View style={styles.listInfo}>
                      <Text style={styles.listName}>{item.name}</Text>
                      <Text style={styles.listSub}>
                        Stock: {item.remainingQuantity} {item.unit}
                      </Text>
                    </View>
                    {cartItem ? (
                      <View style={styles.itemBadge}>
                        <Text style={styles.itemBadgeText}>{cartItem.quantity} added</Text>
                      </View>
                    ) : (
                      <Icon
                        name="plus-circle-outline"
                        size={24}
                        color={COLORS.primary}
                      />
                    )}
                  </TouchableOpacity>
                );
              }}
              ListEmptyComponent={
                <View style={styles.emptyState}>
                  <Icon
                    name="package-variant-remove"
                    size={48}
                    color="#94A3B8"
                  />
                  <Text style={styles.emptyTitle}>No products available</Text>
                  <Text style={styles.emptySubtitle}>
                    All products are out of stock
                  </Text>
                </View>
              }
            />
          )}

          {/* Checkout Button */}
          {cart.length > 0 && (
            <View style={styles.bottomBar}>
              <TouchableOpacity
                style={styles.nextBtn}
                onPress={() => setStep('confirm')}
                activeOpacity={0.85}>
                <Text style={styles.nextBtnText}>Continue to Confirm ({cart.length} items)</Text>
                <Icon name="arrow-right" size={20} color={COLORS.white} />
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}

      {/* Step 3: Confirm */}
      {currentStep === 'confirm' && (
        <View style={styles.stepContent}>
          <Text style={styles.stepTitle}>Confirm Sale</Text>
          <Text style={styles.confirmSubtitle}>
            Please review the details below
          </Text>

          <View style={styles.confirmCard}>
            <View style={styles.confirmRow}>
              <View style={styles.confirmIcon}>
                <Icon name="account" size={20} color={COLORS.primary} />
              </View>
              <View>
                <Text style={styles.confirmLabel}>Customer</Text>
                <Text style={styles.confirmValue}>
                  {selectedCustomer?.name}
                </Text>
              </View>
            </View>
          </View>

          <Text style={styles.sectionSubtitle}>Products Selected</Text>
          <FlatList
            data={cart}
            keyExtractor={item => item.product.id}
            showsVerticalScrollIndicator={false}
            style={{flex: 1, marginBottom: 12}}
            renderItem={({item}) => (
              <View style={styles.confirmItemRow}>
                <View style={[styles.confirmIcon, {backgroundColor: '#FFF7ED'}]}>
                  <Icon name="package-variant" size={20} color={COLORS.orange} />
                </View>
                <View style={{flex: 1}}>
                  <Text style={styles.confirmItemName}>{item.product.name}</Text>
                  <Text style={styles.confirmItemQty}>
                    Quantity: {item.quantity} {item.product.unit}
                  </Text>
                </View>
              </View>
            )}
          />

          <TouchableOpacity
            style={[
              styles.confirmBtn,
              isSubmitting && styles.confirmBtnDisabled,
            ]}
            onPress={handleConfirm}
            disabled={isSubmitting}
            activeOpacity={0.85}>
            {isSubmitting ? (
              <ActivityIndicator color={COLORS.white} size="small" />
            ) : (
              <>
                <Icon name="check-circle" size={22} color={COLORS.white} />
                <Text style={styles.confirmBtnText}>Confirm Sale</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      )}

      {/* Quantity Selection Dialog Modal */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContentCard}>
            <Text style={styles.modalTitle}>Enter Quantity</Text>
            <Text style={styles.modalProductName}>
              {selectedProductForModal?.name}
            </Text>
            <Text style={styles.modalStock}>
              Available Stock: {selectedProductForModal?.remainingQuantity} {selectedProductForModal?.unit}
            </Text>

            <View style={styles.modalInputWrap}>
              <TextInput
                style={styles.modalInput}
                placeholder="0"
                value={quantityInputText}
                onChangeText={setQuantityInputText}
                keyboardType="numeric"
                autoFocus
              />
              <Text style={styles.modalUnit}>{selectedProductForModal?.unit}</Text>
            </View>

            {parseFloat(quantityInputText) > (selectedProductForModal?.remainingQuantity ?? 0) && (
              <Text style={styles.modalError}>⚠ Exceeds available stock!</Text>
            )}

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setModalVisible(false)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalSubmitBtn,
                  (!parseFloat(quantityInputText) ||
                    parseFloat(quantityInputText) <= 0 ||
                    parseFloat(quantityInputText) > (selectedProductForModal?.remainingQuantity ?? 0)) &&
                    styles.modalSubmitBtnDisabled,
                ]}
                disabled={
                  !parseFloat(quantityInputText) ||
                  parseFloat(quantityInputText) <= 0 ||
                  parseFloat(quantityInputText) > (selectedProductForModal?.remainingQuantity ?? 0)
                }
                onPress={() => {
                  if (selectedProductForModal) {
                    addToCart(selectedProductForModal, parseFloat(quantityInputText));
                    setModalVisible(false);
                  }
                }}>
                <Text style={styles.modalSubmitText}>Add to Cart</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      <ReceiptModal
        visible={receiptVisible}
        onClose={() => setReceiptVisible(false)}
        sale={selectedReceiptSale}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    backgroundColor: COLORS.primary,
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    elevation: 8,
    shadowColor: COLORS.primary,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backBtn: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.white,
  },
  stepIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
    paddingHorizontal: 4,
  },
  stepItem: {
    alignItems: 'center',
    gap: 4,
  },
  stepDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepDotActive: {
    backgroundColor: COLORS.white,
  },
  stepLabel: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.6)',
    fontWeight: '700',
  },
  stepLabelActive: {
    color: COLORS.white,
  },
  stepLine: {
    height: 2,
    width: 48,
    backgroundColor: 'rgba(255,255,255,0.2)',
    marginHorizontal: 8,
    marginBottom: 16,
  },
  stepLineActive: {
    backgroundColor: COLORS.white,
  },
  errorBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    margin: 16,
    padding: 12,
    borderRadius: 12,
    gap: 8,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.red,
    fontWeight: '600',
  },
  stepContent: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  stepTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 12,
  },
  confirmSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 16,
    marginTop: -8,
  },
  selectedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.greenBg,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginBottom: 12,
    gap: 6,
    flexWrap: 'wrap',
  },
  selectedTagText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
    marginBottom: 12,
    elevation: 3,
    shadowColor: '#0F172A',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.05,
    shadowRadius: 10,
    gap: 8,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.text,
  },
  listLoader: {
    marginTop: 40,
  },
  listContent: {
    paddingBottom: 20,
  },
  listCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    elevation: 2,
    shadowColor: '#0F172A',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.04,
    shadowRadius: 8,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  listIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#EEF2F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  listInfo: {
    flex: 1,
  },
  listName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  listSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
    fontWeight: '500',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 8,
  },
  nextBtn: {
    flexDirection: 'row',
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    elevation: 3,
    shadowColor: COLORS.primary,
    shadowOffset: {width: 0, height: 3},
    shadowOpacity: 0.25,
    shadowRadius: 6,
  },
  nextBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.white,
  },
  confirmCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 18,
    elevation: 2,
    shadowColor: '#0F172A',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.04,
    shadowRadius: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  confirmRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 8,
  },
  confirmIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#EEF2F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  confirmLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  confirmValue: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 2,
  },
  confirmBtn: {
    flexDirection: 'row',
    backgroundColor: COLORS.green,
    borderRadius: 14,
    height: 54,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    elevation: 3,
    shadowColor: COLORS.green,
    shadowOffset: {width: 0, height: 3},
    shadowOpacity: 0.25,
    shadowRadius: 6,
    marginBottom: 20,
  },
  confirmBtnDisabled: {
    backgroundColor: '#86EFAC',
    elevation: 0,
  },
  confirmBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.white,
  },
  successContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  successIconWrap: {
    marginBottom: 16,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 4,
  },
  successSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 24,
    fontWeight: '500',
  },
  successCard: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 18,
    width: '100%',
    elevation: 3,
    shadowColor: '#0F172A',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.06,
    shadowRadius: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  successRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  successLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  successValue: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  newSaleBtn: {
    flexDirection: 'row',
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    height: 52,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  newSaleBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.white,
  },
  backToDashBtn: {
    paddingVertical: 12,
  },
  backToDashText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  viewReceiptBtn: {
    flexDirection: 'row',
    backgroundColor: '#EFF6FF',
    borderRadius: 14,
    height: 52,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    marginBottom: 12,
  },
  viewReceiptBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
  },
  cartSection: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 14,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#0F172A',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.04,
    shadowRadius: 8,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  sectionSubtitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 10,
    marginTop: 8,
  },
  cartItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  cartItemInfo: {
    flex: 1,
  },
  cartItemName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  cartItemStock: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 1,
    fontWeight: '500',
  },
  cartItemControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  controlBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#EEF2F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  controlQty: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
    minWidth: 20,
    textAlign: 'center',
  },
  deleteBtn: {
    padding: 4,
    marginLeft: 4,
  },
  listCardSelected: {
    borderColor: COLORS.primary,
    borderWidth: 1.5,
  },
  itemBadge: {
    backgroundColor: COLORS.greenBg,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  itemBadgeText: {
    fontSize: 12,
    color: COLORS.green,
    fontWeight: '800',
  },
  bottomBar: {
    paddingVertical: 12,
    borderTopColor: COLORS.border,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContentCard: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 20,
    width: '100%',
    maxWidth: 340,
    elevation: 10,
    shadowColor: '#0F172A',
    shadowOffset: {width: 0, height: 10},
    shadowOpacity: 0.1,
    shadowRadius: 20,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 4,
  },
  modalProductName: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 2,
  },
  modalStock: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: 16,
    fontWeight: '500',
  },
  modalInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 2.5,
    borderBottomColor: COLORS.primary,
    marginVertical: 12,
    paddingBottom: 4,
    alignSelf: 'center',
    minWidth: 140,
  },
  modalInput: {
    fontSize: 32,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
    padding: 0,
    marginRight: 4,
    minWidth: 60,
  },
  modalUnit: {
    fontSize: 16,
    color: COLORS.textSecondary,
    fontWeight: '700',
  },
  modalError: {
    fontSize: 12,
    color: COLORS.red,
    textAlign: 'center',
    fontWeight: '700',
    marginBottom: 12,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 16,
  },
  modalCancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  modalCancelText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  modalSubmitBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalSubmitBtnDisabled: {
    backgroundColor: '#CBD5E1',
  },
  modalSubmitText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.white,
  },
  confirmItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 12,
    marginBottom: 8,
    gap: 12,
    elevation: 2,
    shadowColor: '#0F172A',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.04,
    shadowRadius: 8,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  confirmItemName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  confirmItemQty: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
    fontWeight: '600',
  },
});
