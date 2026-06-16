import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  StatusBar,
  TextInput,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {firestore} from '../config/firebase';
import {useAuthStore} from '../store/authStore';
import {useDemoDataStore} from '../store/demoDataStore';
import type {Product} from '../types';

const COLORS = {
  primary: '#6366F1', // Indigo
  white: '#FFFFFF',
  background: '#F8FAFC', // Slate-50
  text: '#0F172A', // Slate-900
  textSecondary: '#475569', // Slate-600
  green: '#10B981', // Emerald
  greenBg: '#ECFDF5',
  orange: '#F59E0B',
  orangeBg: '#FFFBEB',
  red: '#EF4444',
  redBg: '#FEF2F2',
  border: '#E2E8F0',
};

function getStockBadge(remaining: number, total: number) {
  const percent = total > 0 ? (remaining / total) * 100 : 0;
  if (percent <= 5) {
    return {label: 'Critical', color: COLORS.red, bg: COLORS.redBg};
  }
  if (percent <= 20) {
    return {label: 'Low Stock', color: COLORS.orange, bg: COLORS.orangeBg};
  }
  return {label: 'In Stock', color: COLORS.green, bg: COLORS.greenBg};
}

export default function ProductsScreen() {
  const {isDemoMode} = useAuthStore();
  const demoProducts = useDemoDataStore(state => state.products);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (isDemoMode) {
      setProducts(demoProducts);
      setIsLoading(false);
      setRefreshing(false);
      return;
    }

    const unsubscribe = firestore()
      .collection('products')
      .orderBy('name', 'asc')
      .onSnapshot(
        snapshot => {
          const data: Product[] = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
          })) as Product[];
          setProducts(data);
          setIsLoading(false);
          setRefreshing(false);
        },
        error => {
          console.error('Error fetching products:', error);
          setIsLoading(false);
          setRefreshing(false);
        },
      );

    return () => unsubscribe();
  }, [isDemoMode, demoProducts]);

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const renderProduct = ({item}: {item: Product}) => {
    const badge = getStockBadge(item.remainingQuantity, item.totalQuantity);

    return (
      <View style={styles.productCard}>
        <View style={styles.productTop}>
          <View style={styles.productIconWrap}>
            <Icon name="package-variant-closed" size={24} color={COLORS.primary} />
          </View>
          <View style={styles.productInfo}>
            <Text style={styles.productName}>{item.name}</Text>
            <Text style={styles.productUnit}>
              Unit: {item.unit}
            </Text>
          </View>
          <View style={[styles.badge, {backgroundColor: badge.bg}]}>
            <Text style={[styles.badgeText, {color: badge.color}]}>
              {badge.label}
            </Text>
          </View>
        </View>

        <View style={styles.stockBar}>
          <View style={styles.stockBarBg}>
            <View
              style={[
                styles.stockBarFill,
                {
                  width: `${
                    item.totalQuantity > 0
                      ? Math.min(
                          (item.remainingQuantity / item.totalQuantity) * 100,
                          100,
                        )
                      : 0
                  }%`,
                  backgroundColor: badge.color,
                },
              ]}
            />
          </View>
          <Text style={styles.stockText}>
            {item.remainingQuantity} / {item.totalQuantity} {item.unit} available
          </Text>
        </View>
      </View>
    );
  };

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
        <Text style={styles.headerTitle}>Products & Stock</Text>
        <Text style={styles.headerSubtitle}>
          {products.length} products available in distribution
        </Text>
      </View>

      {/* Search */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBox}>
          <Icon name="magnify" size={20} color={COLORS.textSecondary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search products..."
            placeholderTextColor={COLORS.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <Icon
              name="close-circle"
              size={18}
              color={COLORS.textSecondary}
              onPress={() => setSearchQuery('')}
            />
          )}
        </View>
      </View>

      <FlatList
        data={filteredProducts}
        keyExtractor={item => item.id}
        renderItem={renderProduct}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              if (isDemoMode) {
                setRefreshing(true);
                setTimeout(() => setRefreshing(false), 500);
              } else {
                setRefreshing(true);
              }
            }}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Icon name="package-variant-remove" size={56} color="#94A3B8" />
            <Text style={styles.emptyTitle}>
              {searchQuery ? 'No products found' : 'No products available'}
            </Text>
            <Text style={styles.emptySubtitle}>
              {searchQuery
                ? 'Try a different search term'
                : 'Products will appear when admin adds them'}
            </Text>
          </View>
        }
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
    paddingBottom: 24,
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
  searchContainer: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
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
  list: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 20,
  },
  productCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#0F172A',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.04,
    shadowRadius: 8,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  productTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  productIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#EEF2F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  productUnit: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
    fontWeight: '600',
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  stockBar: {
    gap: 6,
  },
  stockBarBg: {
    height: 6,
    backgroundColor: '#F1F5F9',
    borderRadius: 3,
    overflow: 'hidden',
  },
  stockBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  stockText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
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
    textAlign: 'center',
  },
});
