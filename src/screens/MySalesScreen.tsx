import React, {useEffect, useState, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  StatusBar,
  TouchableOpacity,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {firestore} from '../config/firebase';
import {useAuthStore} from '../store/authStore';
import {useDemoDataStore} from '../store/demoDataStore';
import type {Sale} from '../types';
import ReceiptModal from '../components/ReceiptModal';

const COLORS = {
  primary: '#6366F1', // Indigo
  white: '#FFFFFF',
  background: '#F8FAFC', // Slate-50
  text: '#0F172A', // Slate-900
  textSecondary: '#475569', // Slate-600
  green: '#10B981', // Emerald
  greenBg: '#ECFDF5',
  border: '#E2E8F0', // Slate-200
};

function formatDate(timestamp: any): string {
  if (!timestamp) {
    return '';
  }
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatTime(timestamp: any): string {
  if (!timestamp) {
    return '';
  }
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function getDateLabel(timestamp: any): string {
  if (!timestamp) {
    return 'Unknown';
  }
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);

  if (date.toDateString() === today.toDateString()) {
    return 'Today';
  }
  if (date.toDateString() === yesterday.toDateString()) {
    return 'Yesterday';
  }
  return formatDate(timestamp);
}

interface GroupedSales {
  label: string;
  data: Sale[];
  totalQty: number;
}

function groupSalesByDate(sales: Sale[]): GroupedSales[] {
  const groups: Record<string, Sale[]> = {};

  sales.forEach(sale => {
    const label = getDateLabel(sale.saleTimestamp);
    if (!groups[label]) {
      groups[label] = [];
    }
    groups[label].push(sale);
  });

  return Object.entries(groups).map(([label, data]) => ({
    label,
    data,
    totalQty: data.reduce((sum, s) => sum + s.quantitySold, 0),
  }));
}

export default function MySalesScreen() {
  const {driver, isDemoMode} = useAuthStore();
  const demoSales = useDemoDataStore(state => state.sales);
  const [sales, setSales] = useState<Sale[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedReceiptSale, setSelectedReceiptSale] = useState<Sale | null>(null);
  const [receiptVisible, setReceiptVisible] = useState(false);

  const fetchSales = useCallback(() => {
    if (!driver) {
      return () => {};
    }

    if (isDemoMode) {
      const driverSales = demoSales.filter(s => s.driverId === driver.id);
      setSales(driverSales);
      setIsLoading(false);
      setRefreshing(false);
      return () => {};
    }

    const unsubscribe = firestore()
      .collection('sales')
      .where('driverId', '==', driver.id)
      .orderBy('saleTimestamp', 'desc')
      .limit(100)
      .onSnapshot(
        snapshot => {
          const data: Sale[] = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
          })) as Sale[];
          setSales(data);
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

  useEffect(() => {
    const unsubscribe = fetchSales();
    return () => unsubscribe();
  }, [fetchSales]);

  const totalQtySold = sales.reduce((sum, s) => sum + s.quantitySold, 0);
  const groupedSales = groupSalesByDate(sales);

  if (isLoading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.primary} />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Sales</Text>
        <Text style={styles.headerSubtitle}>
          {sales.length} total recorded transactions
        </Text>

        {/* Total Earnings Card */}
        <View style={styles.earningsCard}>
          <View>
            <Text style={styles.earningsLabel}>Total Quantity Sold</Text>
            <Text style={styles.earningsValue}>
              {totalQtySold.toLocaleString('en-IN')}
            </Text>
          </View>
          <View style={styles.earningsIcon}>
            <Icon name="scale-balance" size={28} color={COLORS.primary} />
          </View>
        </View>
      </View>

      <FlatList
        data={groupedSales}
        keyExtractor={(item, index) => `${item.label}-${index}`}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchSales();
            }}
          />
        }
        renderItem={({item: group}) => (
          <View>
            {/* Date Header */}
            <View style={styles.dateHeader}>
              <Text style={styles.dateLabel}>{group.label}</Text>
              <Text style={styles.dateTotal}>
                {group.totalQty.toLocaleString('en-IN')} units
              </Text>
            </View>

            {/* Sales */}
            {group.data.map(sale => (
              <TouchableOpacity
                key={sale.id}
                style={styles.saleCard}
                activeOpacity={0.75}
                onPress={() => {
                  setSelectedReceiptSale(sale);
                  setReceiptVisible(true);
                }}>
                <View style={styles.saleIconWrap}>
                  <Icon name="receipt" size={20} color={COLORS.primary} />
                </View>
                <View style={styles.saleInfo}>
                  <Text style={styles.saleCustomer}>{sale.customerName}</Text>
                  <Text style={styles.saleProduct}>
                    {sale.productName}
                  </Text>
                  <Text style={styles.saleTime}>
                    {formatTime(sale.saleTimestamp)}
                  </Text>
                </View>
                <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
                  <Text style={styles.saleAmount}>
                    {sale.quantitySold} units
                  </Text>
                  <Icon name="chevron-right" size={16} color="#CBD5E1" />
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Icon name="cart-off" size={56} color="#94A3B8" />
            <Text style={styles.emptyTitle}>No sales yet</Text>
            <Text style={styles.emptySubtitle}>
              Your completed sales will appear here
            </Text>
          </View>
        }
      />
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
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  header: {
    backgroundColor: COLORS.primary,
    paddingTop: 50,
    paddingBottom: 60,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    elevation: 8,
    shadowColor: COLORS.primary,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.white,
  },
  headerSubtitle: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.75)',
    marginTop: 4,
    fontWeight: '600',
  },
  earningsCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 18,
    marginTop: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#0F172A',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.06,
    shadowRadius: 12,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  earningsLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  earningsValue: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 4,
  },
  earningsIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  list: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 20,
    marginTop: -36,
  },
  dateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  dateLabel: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  dateTotal: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.green,
  },
  saleCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 14,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#0F172A',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.04,
    shadowRadius: 8,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  saleIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#EEF2F6',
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
  saleTime: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
    fontWeight: '500',
  },
  saleAmount: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.green,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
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
});
