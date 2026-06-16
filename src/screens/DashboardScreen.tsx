import React, {useEffect, useState, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  StatusBar,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {firestore} from '../config/firebase';
import {useAuthStore} from '../store/authStore';
import {useDemoDataStore} from '../store/demoDataStore';
import {useSaleStore} from '../store/saleStore';
import type {Sale, PreOrder} from '../types';
import ReceiptModal from '../components/ReceiptModal';

const COLORS = {
  primary: '#6366F1', // Indigo
  white: '#FFFFFF',
  background: '#F8FAFC', // Slate-50
  text: '#0F172A', // Slate-900
  textSecondary: '#475569', // Slate-600
  card: '#FFFFFF',
  green: '#10B981',
  greenBg: '#ECFDF5',
  orange: '#F59E0B',
  orangeBg: '#FFFBEB',
  blue: '#3B82F6',
  blueBg: '#EFF6FF',
  purple: '#8B5CF6',
  purpleBg: '#F5F3FF',
  border: '#E2E8F0',
};

export default function DashboardScreen({navigation}: any) {
  const {driver, isDemoMode} = useAuthStore();
  const demoSales = useDemoDataStore(state => state.sales);
  const demoPreOrders = useDemoDataStore(state => state.preOrders);
  const confirmPreOrderDelivery = useSaleStore(state => state.confirmPreOrderDelivery);

  const [todaySales, setTodaySales] = useState<Sale[]>([]);
  const [preOrders, setPreOrders] = useState<PreOrder[]>([]);
  const [deliveringId, setDeliveringId] = useState<string | null>(null);
  const [selectedReceiptSale, setSelectedReceiptSale] = useState<Sale | null>(null);
  const [receiptVisible, setReceiptVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const today = new Date();
  const dateString = today.toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const fetchTodaySales = useCallback(() => {
    if (!driver) {
      return () => {};
    }

    if (isDemoMode) {
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);

      const endOfDay = new Date();
      endOfDay.setHours(23, 59, 59, 999);

      const salesToday = demoSales.filter(s => {
        const saleDate = s.saleTimestamp instanceof Date
          ? s.saleTimestamp
          : (s.saleTimestamp && typeof (s.saleTimestamp as any).toDate === 'function'
            ? (s.saleTimestamp as any).toDate()
            : new Date(s.saleTimestamp as any));
        return (
          s.driverId === driver.id &&
          saleDate >= startOfDay &&
          saleDate <= endOfDay
        );
      });

      setTodaySales(salesToday);
      setIsLoading(false);
      setRefreshing(false);
      return () => {};
    }

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const unsubscribe = firestore()
      .collection('sales')
      .where('driverId', '==', driver.id)
      .where('saleTimestamp', '>=', startOfDay)
      .where('saleTimestamp', '<=', endOfDay)
      .orderBy('saleTimestamp', 'desc')
      .onSnapshot(
        snapshot => {
          const sales: Sale[] = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
          })) as Sale[];
          setTodaySales(sales);
          setIsLoading(false);
          setRefreshing(false);
        },
        error => {
          console.error('Error fetching sales:', error);
          setIsLoading(false);
          setRefreshing(false);
        },
      );

    return unsubscribe;
  }, [driver, isDemoMode, demoSales]);

  const fetchTodayPreOrders = useCallback(() => {
    if (!driver) {
      return () => {};
    }

    if (isDemoMode) {
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);

      const endOfDay = new Date();
      endOfDay.setHours(23, 59, 59, 999);

      const preOrdersToday = demoPreOrders.filter(p => {
        const deliveryDate = p.deliveryDate instanceof Date
          ? p.deliveryDate
          : (p.deliveryDate && typeof (p.deliveryDate as any).toDate === 'function'
            ? (p.deliveryDate as any).toDate()
            : new Date(p.deliveryDate as any));
        return (
          p.driverId === driver.id &&
          deliveryDate >= startOfDay &&
          deliveryDate <= endOfDay
        );
      });

      setPreOrders(preOrdersToday);
      return () => {};
    }

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const unsubscribe = firestore()
      .collection('pre_orders')
      .where('driverId', '==', driver.id)
      .where('deliveryDate', '>=', startOfDay)
      .where('deliveryDate', '<=', endOfDay)
      .onSnapshot(
        snapshot => {
          const orders: PreOrder[] = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
          })) as PreOrder[];
          setPreOrders(orders);
        },
        error => {
          console.error('Error fetching pre-orders:', error);
        },
      );

    return unsubscribe;
  }, [driver, isDemoMode, demoPreOrders]);

  useEffect(() => {
    const unsubscribeSales = fetchTodaySales();
    const unsubscribePreOrders = fetchTodayPreOrders();
    return () => {
      unsubscribeSales();
      unsubscribePreOrders();
    };
  }, [fetchTodaySales, fetchTodayPreOrders]);

  const totalQuantitySold = todaySales.reduce(
    (sum, sale) => sum + sale.quantitySold,
    0,
  );
  const totalSalesCount = todaySales.length;
  const uniqueCustomers = new Set(todaySales.map(s => s.customerId)).size;

  const onRefresh = () => {
    setRefreshing(true);
    fetchTodaySales();
    fetchTodayPreOrders();
  };

  const handleConfirmDelivery = (order: PreOrder) => {
    if (!driver) {
      return;
    }
    Alert.alert(
      'Confirm Delivery / डिलीवरी की पुष्टि करें',
      `Are you sure you want to deliver ${order.quantity} ${order.productName} to ${order.customerName}?\n\nक्या आप सुनिश्चित हैं कि आप ${order.customerName} को ${order.quantity} ${order.productName} डिलीवर करना चाहते हैं?`,
      [
        {
          text: 'Cancel / रद्द करें',
          style: 'cancel',
        },
        {
          text: 'Confirm / हाँ, डिलीवर करें',
          style: 'default',
          onPress: async () => {
            setDeliveringId(order.id);
            try {
              await confirmPreOrderDelivery(order, driver.id, driver.name);
              Alert.alert(
                'Delivery Confirmed / डिलीवरी सफल',
                `Successfully recorded delivery of ${order.quantity} units of ${order.productName} to ${order.customerName}.\n\n${order.customerName} को ${order.quantity} ${order.productName} की डिलीवरी सफलतापूर्वक दर्ज हो गई है।`
              );
            } catch (err: any) {
              Alert.alert('Delivery Failed / त्रुटि', err.message || 'Could not complete delivery.');
            } finally {
              setDeliveringId(null);
            }
          },
        },
      ]
    );
  };

  const getGreeting = () => {
    const hour = today.getHours();
    if (hour < 12) {
      return 'Good Morning';
    }
    if (hour < 17) {
      return 'Good Afternoon';
    }
    return 'Good Evening';
  };

  if (isLoading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.primary} />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.greeting}>{getGreeting()} 👋</Text>
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
              <Text style={styles.driverName}>{driver?.name || 'Driver'}</Text>
              {isDemoMode && (
                <View style={styles.demoBadge}>
                  <Text style={styles.demoBadgeText}>Demo</Text>
                </View>
              )}
            </View>
          </View>
          <View style={styles.headerIcon}>
            <Icon name="account-circle-outline" size={44} color="rgba(255,255,255,0.95)" />
          </View>
        </View>
        <Text style={styles.dateText}>{dateString}</Text>
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }>
        
        {/* Stats Cards */}
        <View style={styles.statsGrid}>
          <View style={[styles.statCard, {backgroundColor: COLORS.greenBg, borderColor: '#A7F3D0'}]}>
            <View
              style={[styles.statIconWrap, {backgroundColor: COLORS.green}]}>
              <Icon name="scale-balance" size={20} color={COLORS.white} />
            </View>
            <Text style={styles.statValue}>{totalQuantitySold.toLocaleString('en-IN')}</Text>
            <Text style={styles.statLabel}>Total Qty Sold</Text>
          </View>

          <View style={[styles.statCard, {backgroundColor: COLORS.blueBg, borderColor: '#BFDBFE'}]}>
            <View
              style={[styles.statIconWrap, {backgroundColor: COLORS.blue}]}>
              <Icon name="cart-check" size={20} color={COLORS.white} />
            </View>
            <Text style={styles.statValue}>{totalSalesCount}</Text>
            <Text style={styles.statLabel}>Total Sales</Text>
          </View>

          <View style={[styles.statCard, {backgroundColor: COLORS.purpleBg, borderColor: '#DDD6FE'}]}>
            <View
              style={[styles.statIconWrap, {backgroundColor: COLORS.purple}]}>
              <Icon name="account-group" size={20} color={COLORS.white} />
            </View>
            <Text style={styles.statValue}>{uniqueCustomers}</Text>
            <Text style={styles.statLabel}>Customers / ग्राहक</Text>
          </View>
        </View>

        {/* Report Expense & Damage Banner */}
        <TouchableOpacity
          style={styles.reportBanner}
          onPress={() => navigation.navigate('ReportExpense')}
          activeOpacity={0.9}>
          <View style={styles.reportBannerLeft}>
            <View style={styles.reportBannerIconWrap}>
              <Icon name="camera-enhance" size={28} color={COLORS.white} />
            </View>
            <View style={{flex: 1}}>
              <Text style={styles.reportBannerTitle}>Report Expense / Damage</Text>
              <Text style={styles.reportBannerSubtitle}>खर्चा या नुकसान की रिपोर्ट भेजें</Text>
            </View>
          </View>
          <Icon name="chevron-right" size={24} color="rgba(255,255,255,0.8)" />
        </TouchableOpacity>

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => navigation.navigate('NewSale')}
            activeOpacity={0.8}>
            <View
              style={[styles.actionIcon, {backgroundColor: COLORS.primary}]}>
              <Icon name="cart-plus" size={26} color={COLORS.white} />
            </View>
            <Text style={styles.actionText}>New Sale</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => navigation.navigate('Products')}
            activeOpacity={0.8}>
            <View
              style={[styles.actionIcon, {backgroundColor: COLORS.orange}]}>
              <Icon name="package-variant" size={26} color={COLORS.white} />
            </View>
            <Text style={styles.actionText}>View Stock</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => navigation.navigate('MySales')}
            activeOpacity={0.8}>
            <View
              style={[styles.actionIcon, {backgroundColor: COLORS.green}]}>
              <Icon name="chart-bar" size={26} color={COLORS.white} />
            </View>
            <Text style={styles.actionText}>My Sales</Text>
          </TouchableOpacity>
        </View>

        {/* Today's Assigned Deliveries / Pre-orders */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Today's Assigned Deliveries</Text>
          {preOrders.filter(p => p.status === 'pending').length > 0 && (
            <View style={styles.pendingBadge}>
              <Text style={styles.pendingBadgeText}>
                {preOrders.filter(p => p.status === 'pending').length} Pending
              </Text>
            </View>
          )}
        </View>

        {preOrders.length > 0 && (
          <View style={styles.progressContainer}>
            <View style={styles.progressInfoRow}>
              <Text style={styles.progressLabel}>Delivery Progress / डिलीवरी प्रगति</Text>
              <Text style={styles.progressValueText}>
                {preOrders.filter(p => p.status === 'delivered').length} of {preOrders.length} Done
              </Text>
            </View>
            <View style={styles.progressBarBg}>
              <View 
                style={[
                  styles.progressBarFill, 
                  { 
                    width: `${preOrders.length > 0 ? (preOrders.filter(p => p.status === 'delivered').length / preOrders.length) * 100 : 0}%` 
                  }
                ]} 
              />
            </View>
          </View>
        )}

        {preOrders.length === 0 ? (
          <View style={styles.emptyState}>
            <Icon
              name="truck-check-outline"
              size={56}
              color="#94A3B8"
            />
            <Text style={styles.emptyTitle}>No assigned deliveries today</Text>
            <Text style={styles.emptySubtitle}>
              Admin will assign orders for your route here
            </Text>
          </View>
        ) : (
          preOrders.map(order => (
            <View 
              key={order.id} 
              style={[
                styles.orderCard, 
                order.status === 'delivered' && styles.orderCardDelivered
              ]}>
              <View style={styles.orderHeader}>
                <View style={styles.orderLeft}>
                  <View 
                    style={[
                      styles.orderIconWrap, 
                      order.status === 'delivered' ? styles.orderIconWrapDelivered : styles.orderIconWrapPending
                    ]}>
                    <Icon 
                      name={order.status === 'delivered' ? "check-circle" : "truck-delivery"} 
                      size={22} 
                      color={order.status === 'delivered' ? COLORS.green : COLORS.primary} 
                    />
                  </View>
                  <View style={styles.orderInfo}>
                    <Text style={styles.orderCustomer}>{order.customerName}</Text>
                    <Text style={styles.orderAddress} numberOfLines={1}>
                      📍 {order.customerAddress || 'Address not specified'}
                    </Text>
                  </View>
                </View>
                {order.status === 'delivered' && (
                  <View style={styles.deliveredBadge}>
                    <Text style={styles.deliveredBadgeText}>Delivered</Text>
                  </View>
                )}
              </View>
              
              <View style={styles.orderDivider} />
              
              <View style={styles.orderBody}>
                <View style={styles.productDetails}>
                  <Text style={styles.productLabel}>Assigned Item / सामान</Text>
                  <Text style={styles.productNameText}>{order.productName}</Text>
                </View>
                
                <View style={styles.quantityContainer}>
                  <Text style={styles.quantityValue}>{order.quantity}</Text>
                  <Text style={styles.quantityLabel}>units</Text>
                </View>
              </View>

              {order.status === 'pending' && (
                <TouchableOpacity
                  style={[
                    styles.confirmDeliveryBtn, 
                    deliveringId === order.id && styles.confirmDeliveryBtnDisabled
                  ]}
                  onPress={() => handleConfirmDelivery(order)}
                  disabled={deliveringId === order.id}
                  activeOpacity={0.85}
                >
                  {deliveringId === order.id ? (
                    <ActivityIndicator size="small" color={COLORS.white} />
                  ) : (
                    <>
                      <Icon name="check-circle-outline" size={18} color={COLORS.white} />
                      <Text style={styles.confirmDeliveryBtnText}>Confirm Delivery / डिलीवरी कन्फर्म करें</Text>
                    </>
                  )}
                </TouchableOpacity>
              )}

              {order.status === 'delivered' && (
                <TouchableOpacity
                  style={styles.viewPreOrderReceiptBtn}
                  onPress={() => {
                    const correspondingSale = todaySales.find(
                      s => s.customerId === order.customerId && 
                           s.productId === order.productId && 
                           s.quantitySold === order.quantity
                    );
                    if (correspondingSale) {
                      setSelectedReceiptSale(correspondingSale);
                      setReceiptVisible(true);
                    } else {
                      Alert.alert(
                        'Receipt Not Found / रसीद नहीं मिली', 
                        'This transaction could not be located in today\'s sales log.\n\nयह लेनदेन आज के बिक्री लॉग में नहीं मिला।'
                      );
                    }
                  }}
                  activeOpacity={0.85}
                >
                  <Icon name="receipt" size={18} color={COLORS.primary} />
                  <Text style={styles.viewPreOrderReceiptBtnText}>View Receipt / बिल रसीद देखें</Text>
                </TouchableOpacity>
              )}
            </View>
          ))
        )}

        <View style={{height: 12}} />

        {/* Recent Sales */}
        <Text style={styles.sectionTitle}>Recent Sales Today</Text>
        {todaySales.length === 0 ? (
          <View style={styles.emptyState}>
            <Icon
              name="cart-off"
              size={56}
              color="#94A3B8"
            />
            <Text style={styles.emptyTitle}>No sales yet today</Text>
            <Text style={styles.emptySubtitle}>
              Tap "New Sale" to record your first sale
            </Text>
          </View>
        ) : (
          todaySales.slice(0, 5).map(sale => (
            <TouchableOpacity 
              key={sale.id} 
              style={styles.saleCard}
              activeOpacity={0.75}
              onPress={() => {
                setSelectedReceiptSale(sale);
                setReceiptVisible(true);
              }}
            >
              <View style={styles.saleLeft}>
                <View style={styles.saleIconWrap}>
                  <Icon name="receipt" size={20} color={COLORS.primary} />
                </View>
                <View style={styles.saleInfo}>
                  <Text style={styles.saleCustomer}>{sale.customerName}</Text>
                  <Text style={styles.saleProduct}>
                    {sale.productName}
                  </Text>
                </View>
              </View>
              <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
                <Text style={styles.saleAmount}>
                  {sale.quantitySold} units
                </Text>
                <Icon name="chevron-right" size={16} color="#CBD5E1" />
              </View>
            </TouchableOpacity>
          ))
        )}

        <View style={{height: 24}} />
      </ScrollView>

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
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  header: {
    backgroundColor: COLORS.primary,
    paddingTop: 50,
    paddingBottom: 28,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    elevation: 8,
    shadowColor: COLORS.primary,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  greeting: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.75)',
    fontWeight: '600',
  },
  driverName: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.white,
    marginTop: 2,
  },
  headerIcon: {
    opacity: 0.95,
  },
  dateText: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.7)',
    marginTop: 10,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    borderRadius: 20,
    padding: 14,
    alignItems: 'flex-start',
    borderWidth: 1,
    elevation: 1,
    shadowColor: '#0F172A',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.03,
    shadowRadius: 8,
  },
  statIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 14,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 28,
  },
  actionButton: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 16,
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#0F172A',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.05,
    shadowRadius: 10,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  actionIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  actionText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.text,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
    backgroundColor: COLORS.white,
    borderRadius: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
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
  saleCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#0F172A',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.04,
    shadowRadius: 8,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    borderLeftWidth: 4,
    borderLeftColor: '#CBD5E1', // Left accent border for CRM layout consistency
  },
  saleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  saleIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.blueBg,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  saleInfo: {
    flex: 1,
  },
  saleCustomer: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  saleProduct: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
    fontWeight: '500',
  },
  saleAmount: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.green,
  },
  demoBadge: {
    backgroundColor: '#FFFBEB',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#F59E0B',
    alignSelf: 'center',
  },
  demoBadgeText: {
    color: '#F59E0B',
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  reportBanner: {
    backgroundColor: '#4F46E5', // Dark Indigo
    borderRadius: 22,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
    elevation: 4,
    shadowColor: '#4F46E5',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.15,
    shadowRadius: 10,
  },
  reportBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  reportBannerIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  reportBannerTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.white,
  },
  reportBannerSubtitle: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.85)',
    fontWeight: '600',
    marginTop: 2,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  pendingBadge: {
    backgroundColor: 'rgba(99, 102, 241, 0.1)', // Soft indigo tint
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  pendingBadgeText: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  orderCard: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    borderLeftWidth: 5,
    borderLeftColor: COLORS.primary, // Indigo visual indicator for pending
    elevation: 4,
    shadowColor: '#0F172A',
    shadowOffset: {width: 0, height: 6},
    shadowOpacity: 0.06,
    shadowRadius: 12,
  },
  orderCardDelivered: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
    borderLeftColor: COLORS.green, // Green visual indicator for delivered
    opacity: 0.85,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  orderInfo: {
    flex: 1,
  },
  orderIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  orderIconWrapPending: {
    backgroundColor: '#EFF6FF',
  },
  orderIconWrapDelivered: {
    backgroundColor: '#ECFDF5',
  },
  orderCustomer: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  orderAddress: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 4,
    fontWeight: '500',
  },
  deliveredBadge: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  deliveredBadgeText: {
    color: COLORS.green,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  orderDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 12,
  },
  orderBody: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  productDetails: {
    flex: 1,
  },
  productLabel: {
    fontSize: 10,
    color: '#94A3B8',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  productNameText: {
    fontSize: 14,
    color: '#334155',
    fontWeight: '700',
    marginTop: 2,
  },
  quantityContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFF6FF', // Light blue tint
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  quantityValue: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.primary,
  },
  quantityLabel: {
    fontSize: 9,
    color: '#3B82F6',
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  confirmDeliveryBtn: {
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 16,
    marginTop: 16,
    elevation: 3,
    shadowColor: COLORS.primary,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  confirmDeliveryBtnDisabled: {
    backgroundColor: '#94A3B8',
  },
  confirmDeliveryBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },
  viewPreOrderReceiptBtn: {
    flexDirection: 'row',
    backgroundColor: '#EFF6FF',
    borderRadius: 16,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    marginTop: 14,
  },
  viewPreOrderReceiptBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  progressContainer: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    elevation: 2,
    shadowColor: '#0F172A',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.04,
    shadowRadius: 8,
  },
  progressInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  progressLabel: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '700',
  },
  progressValueText: {
    fontSize: 12,
    color: COLORS.green,
    fontWeight: '800',
  },
  progressBarBg: {
    height: 8,
    backgroundColor: '#EEF2F6',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: COLORS.green,
    borderRadius: 4,
  },
});
