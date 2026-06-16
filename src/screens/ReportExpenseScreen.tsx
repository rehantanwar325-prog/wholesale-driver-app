import React, {useState, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Image,
  ActivityIndicator,
  ScrollView,
  Alert,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  PermissionsAndroid,
  FlatList,
  Modal,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {launchCamera} from 'react-native-image-picker';
import {useFocusEffect} from '@react-navigation/native';
import {firestore} from '../config/firebase';
import {useAuthStore} from '../store/authStore';
import {useDemoDataStore} from '../store/demoDataStore';
import type {ExpenseReport} from '../types';

const COLORS = {
  primary: '#6366F1', // Indigo
  primaryDark: '#4F46E5',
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
  purple: '#8B5CF6',
  purpleBg: '#F5F3FF',
  border: '#E2E8F0', // Slate-200
  shadow: '#0F172A',
};

type Category = 'petrol' | 'repair' | 'defective' | 'other';

export default function ReportExpenseScreen({navigation}: any) {
  const {driver, isDemoMode} = useAuthStore();
  const addExpenseReport = useDemoDataStore(state => state.addExpenseReport);
  const demoReports = useDemoDataStore(state => state.expenseReports);

  // Tab State
  const [activeTab, setActiveTab] = useState<'new' | 'history'>('new');

  // Form States
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [photoBase64, setPhotoBase64] = useState<string | null>(null);
  const [category, setCategory] = useState<Category | null>(null);
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  
  // Submit & Loading States
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  
  // History States
  const [historyReports, setHistoryReports] = useState<ExpenseReport[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  // Full Screen Photo View Modal
  const [selectedPhotoForModal, setSelectedPhotoForModal] = useState<string | null>(null);

  // Reset screen states and fetch history whenever screen is focused
  useFocusEffect(
    useCallback(() => {
      // 1. Reset Form
      setPhotoUri(null);
      setPhotoBase64(null);
      setCategory(null);
      setAmount('');
      setNotes('');
      setIsSubmitting(false);
      setIsSubmitted(false);

      // 2. Fetch History
      if (!driver) {
        return;
      }
      
      setLoadingHistory(true);

      if (isDemoMode) {
        setHistoryReports(demoReports);
        setLoadingHistory(false);
      } else {
        const unsubscribe = firestore()
          .collection('reports')
          .where('driverId', '==', driver.id)
          .orderBy('timestamp', 'desc')
          .onSnapshot(
            snapshot => {
              const data: ExpenseReport[] = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data(),
              })) as ExpenseReport[];
              setHistoryReports(data);
              setLoadingHistory(false);
            },
            err => {
              console.error('Error fetching reports history:', err);
              setLoadingHistory(false);
            },
          );
        
        return () => unsubscribe();
      }
    }, [driver, isDemoMode, demoReports])
  );

  // Function to launch the device camera directly (Force Camera Only - No Gallery)
  const requestCameraPermission = async () => {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.CAMERA,
          {
            title: 'Camera Permission / कैमरा अनुमति',
            message: 'App needs camera access to take photos of bills or damages.\nऐप को बिल या खराब सामान की फोटो लेने के लिए कैमरे की अनुमति चाहिए।',
            buttonNeutral: 'Later / बाद में',
            buttonNegative: 'Cancel / रद्द करें',
            buttonPositive: 'OK',
          },
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch (err) {
        console.warn(err);
        return false;
      }
    }
    return true;
  };

  const handleTakePhoto = async () => {
    const hasPermission = await requestCameraPermission();
    if (!hasPermission) {
      Alert.alert(
        'Permission Denied / अनुमति नहीं मिली',
        'Camera permission was denied. Please allow it in device settings.\nकैमरा अनुमति नहीं मिली। कृपया सेटिंग में जाकर अनुमति दें।',
      );
      return;
    }

    launchCamera(
      {
        mediaType: 'photo',
        cameraType: 'back',
        quality: 0.5, // High compression
        maxWidth: 800, // Reasonable resolution for bills & vehicle parts
        maxHeight: 800,
        includeBase64: true, // Needed for direct Firestore upload
      },
      response => {
        if (response.didCancel) {
          return;
        }
        if (response.errorCode) {
          Alert.alert(
            'Camera Error / कैमरा खराब',
            'Cannot open camera. Please allow permissions in Settings.\nकैमरा नहीं खुल सका।',
          );
          return;
        }
        if (response.assets && response.assets.length > 0) {
          const asset = response.assets[0];
          if (asset.uri && asset.base64) {
            setPhotoUri(asset.uri);
            setPhotoBase64(asset.base64);
          }
        }
      },
    );
  };

  const handleCategorySelect = (selectedCategory: Category) => {
    setCategory(selectedCategory);
    if (selectedCategory === 'repair' || selectedCategory === 'defective') {
      setAmount(''); // Amount is often unknown or paid later for repairs/defective reports
    }
  };

  const handleSubmit = async () => {
    if (!driver) {
      Alert.alert('Error', 'No driver session found.');
      return;
    }
    if (!photoBase64) {
      Alert.alert('Required / ज़रूरी है', 'Please click a photo first.\nकृपया पहले फोटो खींचे!');
      return;
    }
    if (!category) {
      Alert.alert('Required / ज़रूरी है', 'Please choose a category.\nकृपया खर्च का प्रकार चुनें!');
      return;
    }
    if ((category === 'petrol' || category === 'other') && !amount) {
      Alert.alert('Required / ज़रूरी है', 'Please enter the amount.\nकृपया अमाउंट भरें!');
      return;
    }
    if ((category === 'repair' || category === 'defective') && !notes.trim()) {
      Alert.alert(
        'Required / ज़रूरी है',
        category === 'repair'
          ? 'Please enter repair details.\nकृपया गाड़ी के काम या नुकसान की जानकारी लिखें!'
          : 'Please enter defective item details.\nकृपया खराब सामान की जानकारी लिखें!',
      );
      return;
    }

    setIsSubmitting(true);

    try {
      const parsedAmount = amount ? parseFloat(amount) : null;
      const dataUrl = `data:image/jpeg;base64,${photoBase64}`;

      if (isDemoMode) {
        // Mock demo upload
        const demoReport: ExpenseReport = {
          id: `report-${Date.now()}`,
          driverId: driver.id,
          driverName: driver.name,
          type: category,
          amount: parsedAmount || undefined,
          notes: notes.trim() || undefined,
          photoBase64: dataUrl,
          timestamp: new Date(),
          status: 'pending',
        };
        addExpenseReport(demoReport);
        
        // Emulate network latency
        await new Promise<void>(resolve => {
          setTimeout(() => resolve(), 1200);
        });
      } else {
        // Upload to Firebase Firestore
        await firestore()
          .collection('reports')
          .add({
            driverId: driver.id,
            driverName: driver.name,
            type: category,
            amount: parsedAmount,
            notes: notes.trim(),
            photoBase64: dataUrl,
            timestamp: firestore.FieldValue.serverTimestamp(),
            status: 'pending',
          });
      }

      setIsSubmitted(true);
    } catch (error) {
      console.error('Submission failed:', error);
      Alert.alert('Error / गड़बड़ हुई', 'Could not upload report. Try again.\nरिपोर्ट नहीं भेजी जा सकी।');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Date Formatting Helper
  const formatDate = (timestamp: any) => {
    if (!timestamp) return '';
    let date: Date;
    if (timestamp instanceof Date) {
      date = timestamp;
    } else if (timestamp && typeof timestamp.toDate === 'function') {
      date = timestamp.toDate();
    } else if (timestamp && timestamp.seconds) {
      date = new Date(timestamp.seconds * 1000);
    } else {
      date = new Date(timestamp);
    }
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Helper to format Category Cards in List
  const getCategoryDetails = (type: Category) => {
    switch (type) {
      case 'petrol':
        return {en: 'Petrol / Fuel', hi: 'गाड़ी का तेल', color: COLORS.orange, icon: 'gas-station', bg: COLORS.orangeBg};
      case 'repair':
        return {en: 'Repair / Damage', hi: 'सामान खराब / गाड़ी काम', color: COLORS.red, icon: 'wrench', bg: COLORS.redBg};
      case 'defective':
        return {en: 'Defective Product', hi: 'खराब या टूटा माल', color: '#0EA5E9', icon: 'package-variant-remove', bg: '#F0F9FF'};
      case 'other':
        return {en: 'Other Expense', hi: 'अन्य खर्च', color: COLORS.purple, icon: 'cash-multiple', bg: COLORS.purpleBg};
    }
  };

  // Helper to format Status badges in List
  const getStatusDetails = (status: 'pending' | 'approved' | 'rejected') => {
    switch (status) {
      case 'pending':
        return {label: 'Pending / पेंडिंग', color: COLORS.orange, bg: COLORS.orangeBg};
      case 'approved':
        return {label: 'Approved / मंज़ूर', color: COLORS.green, bg: COLORS.greenBg};
      case 'rejected':
        return {label: 'Rejected / नामंज़ूर', color: COLORS.red, bg: COLORS.redBg};
    }
  };

  // Render Success Screen Overlay
  if (isSubmitted) {
    return (
      <View style={styles.successContainer}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.greenBg} />
        <View style={styles.successIconWrap}>
          <Icon name="check-circle" size={88} color={COLORS.green} />
        </View>
        <Text style={styles.successTitle}>Report Sent! 🎉</Text>
        <Text style={styles.successHindiTitle}>सफलतापूर्वक भेजा गया</Text>
        <Text style={styles.successSubtitle}>
          Details have been sent to the admin.
        </Text>
        
        <View style={styles.successActionsContainer}>
          <TouchableOpacity
            style={styles.successActionBtnPrimary}
            onPress={() => {
              // Reset Form for another report
              setPhotoUri(null);
              setPhotoBase64(null);
              setCategory(null);
              setAmount('');
              setNotes('');
              setIsSubmitted(false);
            }}
            activeOpacity={0.85}>
            <Icon name="plus-circle" size={20} color={COLORS.white} />
            <Text style={styles.successActionBtnTextPrimary}>Report Another (एक और रिपोर्ट भेजें)</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.successActionBtnSecondary}
            onPress={() => {
              setIsSubmitted(false);
              setActiveTab('history');
            }}
            activeOpacity={0.85}>
            <Icon name="history" size={20} color={COLORS.primary} />
            <Text style={styles.successActionBtnTextSecondary}>View History (पुराने रिपोर्ट देखें)</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.successActionBtnOutline}
            onPress={() => {
              setIsSubmitted(false);
              navigation.navigate('Dashboard');
            }}
            activeOpacity={0.85}>
            <Icon name="home" size={20} color={COLORS.textSecondary} />
            <Text style={styles.successActionBtnTextOutline}>Go to Home (होम स्क्रीन)</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.primary} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          activeOpacity={0.7}>
          <Icon name="arrow-left" size={24} color={COLORS.white} />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle}>Expense & Damage Report</Text>
          <Text style={styles.headerSubtitle}>खर्चा और नुकसान की रिपोर्ट</Text>
        </View>
      </View>

      {/* Navigation Segmented Tab Control */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'new' && styles.tabButtonActive]}
          onPress={() => setActiveTab('new')}
          activeOpacity={0.8}>
          <Icon name="file-document-edit" size={20} color={activeTab === 'new' ? COLORS.white : COLORS.textSecondary} />
          <Text style={[styles.tabButtonText, activeTab === 'new' && styles.tabButtonTextActive]}>
            New Report (नया)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'history' && styles.tabButtonActive]}
          onPress={() => setActiveTab('history')}
          activeOpacity={0.8}>
          <Icon name="history" size={20} color={activeTab === 'history' ? COLORS.white : COLORS.textSecondary} />
          <Text style={[styles.tabButtonText, activeTab === 'history' && styles.tabButtonTextActive]}>
            History (पुराने)
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'new' ? (
        // Form View
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          {/* Step 1: Capture Photo */}
          <Text style={styles.sectionTitle}>1. Photo Click Karein (फोटो खींचें) <Text style={styles.requiredAsterisk}>*</Text></Text>
          
          {photoUri ? (
            <View style={styles.imageCard}>
              <Image source={{uri: photoUri}} style={styles.previewImage} resizeMode="cover" />
              <TouchableOpacity
                style={styles.retakeBtn}
                onPress={handleTakePhoto}
                activeOpacity={0.8}>
                <Icon name="camera-retake" size={22} color={COLORS.white} />
                <Text style={styles.retakeBtnText}>Change Photo (दूसरा फोटो लें)</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.cameraPlaceholder}
              onPress={handleTakePhoto}
              activeOpacity={0.8}>
              <View style={styles.cameraIconWrap}>
                <Icon name="camera" size={42} color={COLORS.primary} />
              </View>
              <Text style={styles.cameraPlaceholderText}>Click Photo of Receipt / Damage</Text>
              <Text style={styles.cameraPlaceholderHindi}>बिल या खराब सामान की फोटो खींचें</Text>
            </TouchableOpacity>
          )}

          {/* Step 2: Choose Category */}
          <Text style={styles.sectionTitle}>2. Choose Category (खर्च का प्रकार) <Text style={styles.requiredAsterisk}>*</Text></Text>
          <View style={styles.categoryContainer}>
            {/* Petrol Card */}
            <TouchableOpacity
              style={[
                styles.categoryCard,
                category === 'petrol' && styles.categoryCardSelected,
                {backgroundColor: category === 'petrol' ? COLORS.orangeBg : COLORS.white}
              ]}
              onPress={() => handleCategorySelect('petrol')}
              activeOpacity={0.8}>
              <View style={[styles.catIconWrap, {backgroundColor: COLORS.orange}]}>
                <Icon name="gas-station" size={24} color={COLORS.white} />
              </View>
              <View style={styles.catTextWrap}>
                <Text style={styles.catEnglish}>Petrol / Diesel</Text>
                <Text style={styles.catHindi}>गाड़ी का तेल</Text>
              </View>
              {category === 'petrol' && <Icon name="check-circle" size={20} color={COLORS.orange} />}
            </TouchableOpacity>

            {/* Repair Card */}
            <TouchableOpacity
              style={[
                styles.categoryCard,
                category === 'repair' && styles.categoryCardSelected,
                {backgroundColor: category === 'repair' ? COLORS.redBg : COLORS.white}
              ]}
              onPress={() => handleCategorySelect('repair')}
              activeOpacity={0.8}>
              <View style={[styles.catIconWrap, {backgroundColor: COLORS.red}]}>
                <Icon name="wrench" size={24} color={COLORS.white} />
              </View>
              <View style={styles.catTextWrap}>
                <Text style={styles.catEnglish}>Gadi Repair / Damage</Text>
                <Text style={styles.catHindi}>सामान खराब / गाड़ी काम</Text>
              </View>
              {category === 'repair' && <Icon name="check-circle" size={20} color={COLORS.red} />}
            </TouchableOpacity>

            {/* Defective Product Card */}
            <TouchableOpacity
              style={[
                styles.categoryCard,
                category === 'defective' && styles.categoryCardSelected,
                {backgroundColor: category === 'defective' ? '#F0F9FF' : COLORS.white}
              ]}
              onPress={() => handleCategorySelect('defective')}
              activeOpacity={0.8}>
              <View style={[styles.catIconWrap, {backgroundColor: '#0EA5E9'}]}>
                <Icon name="package-variant-remove" size={24} color={COLORS.white} />
              </View>
              <View style={styles.catTextWrap}>
                <Text style={styles.catEnglish}>Defective Product</Text>
                <Text style={styles.catHindi}>खराब या टूटा माल</Text>
              </View>
              {category === 'defective' && <Icon name="check-circle" size={20} color="#0EA5E9" />}
            </TouchableOpacity>

            {/* Other Card */}
            <TouchableOpacity
              style={[
                styles.categoryCard,
                category === 'other' && styles.categoryCardSelected,
                {backgroundColor: category === 'other' ? COLORS.purpleBg : COLORS.white}
              ]}
              onPress={() => handleCategorySelect('other')}
              activeOpacity={0.8}>
              <View style={[styles.catIconWrap, {backgroundColor: COLORS.purple}]}>
                <Icon name="cash-multiple" size={24} color={COLORS.white} />
              </View>
              <View style={styles.catTextWrap}>
                <Text style={styles.catEnglish}>Other Expense</Text>
                <Text style={styles.catHindi}>कोई अन्य खर्च</Text>
              </View>
              {category === 'other' && <Icon name="check-circle" size={20} color={COLORS.purple} />}
            </TouchableOpacity>
          </View>

          {/* Step 3: Enter Amount (Petrol and Other ONLY) */}
          {(category === 'petrol' || category === 'other') && (
            <View>
              <Text style={styles.sectionTitle}>
                3. Enter Amount (कितने पैसे लगे) <Text style={styles.requiredAsterisk}>*</Text>
              </Text>
              <View style={styles.amountInputWrap}>
                <Text style={styles.currencySymbol}>₹</Text>
                <TextInput
                  style={styles.amountInput}
                  placeholder="0"
                  placeholderTextColor={COLORS.textSecondary}
                  value={amount}
                  onChangeText={setAmount}
                  keyboardType="numeric"
                  maxLength={6}
                />
              </View>
            </View>
          )}

          {/* Optional notes step */}
          {category && (
            <View style={{marginTop: 10}}>
              <Text style={styles.sectionTitle}>
                {category === 'repair'
                  ? '3. Repair Details (क्या खराब हुआ लिखें) *'
                  : category === 'defective'
                  ? '3. Defective Details (क्या खराब/टूटा है लिखें) *'
                  : '4. Expense Notes (खर्च की जानकारी - Optional)'}
              </Text>
              <TextInput
                style={styles.notesInput}
                placeholder={
                  category === 'repair'
                    ? "Describe damage (e.g., Tyre puncture, front glass crack)..."
                    : category === 'defective'
                    ? "Describe defective item (e.g., 2 broken packages of salt, damaged sunflower oil box)..."
                    : "Write details if any..."
                }
                placeholderTextColor={COLORS.textSecondary}
                value={notes}
                onChangeText={setNotes}
                multiline
                numberOfLines={3}
              />
            </View>
          )}

          {/* Submit Button */}
          <TouchableOpacity
            style={[
              styles.submitBtn,
              (!photoBase64 || !category || ((category === 'petrol' || category === 'other') && !amount) || ((category === 'repair' || category === 'defective') && !notes.trim()) || isSubmitting) && styles.submitBtnDisabled,
            ]}
            onPress={handleSubmit}
            disabled={isSubmitting || !photoBase64 || !category || ((category === 'petrol' || category === 'other') && !amount) || ((category === 'repair' || category === 'defective') && !notes.trim())}
            activeOpacity={0.85}>
            {isSubmitting ? (
              <ActivityIndicator color={COLORS.white} size="small" />
            ) : (
              <>
                <Icon name="cloud-upload" size={22} color={COLORS.white} />
                <Text style={styles.submitBtnText}>Submit Report (एडमिन को भेजें)</Text>
              </>
            )}
          </TouchableOpacity>

          <View style={{height: 40}} />
        </ScrollView>
      ) : (
        // History List View
        <View style={styles.historyContainer}>
          {loadingHistory ? (
            <View style={styles.historyLoader}>
              <ActivityIndicator size="large" color={COLORS.primary} />
              <Text style={styles.loadingText}>Loading history... (पुराने रिपोर्ट लोड हो रहे हैं)</Text>
            </View>
          ) : (
            <FlatList
              data={historyReports}
              keyExtractor={item => item.id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.historyList}
              renderItem={({item}) => {
                const cat = getCategoryDetails(item.type);
                const statusBadge = getStatusDetails(item.status);
                
                return (
                  <View style={styles.historyCard}>
                    <View style={styles.cardHeader}>
                      <View style={[styles.cardCatIconWrap, {backgroundColor: cat.color}]}>
                        <Icon name={cat.icon} size={20} color={COLORS.white} />
                      </View>
                      <View style={styles.cardHeaderInfo}>
                        <Text style={styles.cardCategoryTitle}>{cat.en}</Text>
                        <Text style={styles.cardCategoryHindi}>{cat.hi}</Text>
                      </View>
                      <View style={styles.amountWrap}>
                        {item.amount !== undefined && item.amount !== null ? (
                          <Text style={styles.cardAmount}>₹{item.amount.toLocaleString('en-IN')}</Text>
                        ) : (
                          <Text style={styles.cardNoAmount}>No Amount</Text>
                        )}
                      </View>
                    </View>

                    {item.notes ? (
                      <View style={styles.cardNotesContainer}>
                        <Text style={styles.cardNotes}>{item.notes}</Text>
                      </View>
                    ) : null}

                    <View style={styles.cardFooter}>
                      <View style={styles.footerLeft}>
                        <Text style={styles.cardDate}>{formatDate(item.timestamp)}</Text>
                        <View style={[styles.statusBadge, {backgroundColor: statusBadge.bg}]}>
                          <Text style={[styles.statusBadgeText, {color: statusBadge.color}]}>
                            {statusBadge.label}
                          </Text>
                        </View>
                      </View>
                      
                      {item.photoBase64 ? (
                        <TouchableOpacity
                          style={styles.thumbnailWrap}
                          onPress={() => setSelectedPhotoForModal(item.photoBase64)}
                          activeOpacity={0.85}>
                          <Image source={{uri: item.photoBase64}} style={styles.thumbnailImage} />
                          <View style={styles.thumbnailOverlay}>
                            <Icon name="eye" size={14} color={COLORS.white} />
                          </View>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  </View>
                );
              }}
              ListEmptyComponent={
                <View style={styles.emptyStateContainer}>
                  <Icon name="history" size={64} color="#94A3B8" />
                  <Text style={styles.emptyStateTitle}>No reports found</Text>
                  <Text style={styles.emptyStateSubtitle}>
                    Aapne abhi tak koi report nahi bheji hai.
                  </Text>
                </View>
              }
            />
          )}
        </View>
      )}

      {/* Fullscreen Photo Modal */}
      <Modal
        visible={selectedPhotoForModal !== null}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setSelectedPhotoForModal(null)}>
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalCloseArea}
            onPress={() => setSelectedPhotoForModal(null)}
            activeOpacity={1}>
            <View style={styles.modalContent}>
              {selectedPhotoForModal && (
                <Image source={{uri: selectedPhotoForModal}} style={styles.modalImage} resizeMode="contain" />
              )}
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => setSelectedPhotoForModal(null)}
                activeOpacity={0.85}>
                <Icon name="close-circle" size={48} color={COLORS.white} />
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </View>
      </Modal>
    </KeyboardAvoidingView>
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
    paddingBottom: 18,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    elevation: 8,
    shadowColor: COLORS.primary,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.15,
    shadowRadius: 12,
    gap: 12,
  },
  backBtn: {
    padding: 6,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  headerTitleContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.white,
  },
  headerSubtitle: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.75)',
    fontWeight: '600',
    marginTop: 1,
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginTop: 18,
    marginBottom: 6,
    backgroundColor: '#E2E8F0',
    borderRadius: 16,
    padding: 4,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
  },
  tabButtonActive: {
    backgroundColor: COLORS.primary,
    elevation: 4,
    shadowColor: COLORS.primary,
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.15,
    shadowRadius: 6,
  },
  tabButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  tabButtonTextActive: {
    color: COLORS.white,
  },
  scrollContent: {
    padding: 20,
    paddingTop: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 14,
    marginBottom: 8,
  },
  requiredAsterisk: {
    color: COLORS.red,
  },
  cameraPlaceholder: {
    height: 180,
    backgroundColor: COLORS.white,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
    shadowColor: COLORS.shadow,
    shadowOffset: {width: 0, height: 3},
    shadowOpacity: 0.04,
    shadowRadius: 8,
    padding: 16,
  },
  cameraIconWrap: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  cameraPlaceholderText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  cameraPlaceholderHindi: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
    marginTop: 3,
  },
  imageCard: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: COLORS.shadow,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.06,
    shadowRadius: 10,
    position: 'relative',
    height: 220,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  retakeBtn: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    right: 12,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 14,
    gap: 8,
  },
  retakeBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },
  categoryContainer: {
    gap: 10,
  },
  categoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    elevation: 2,
    shadowColor: COLORS.shadow,
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.03,
    shadowRadius: 6,
    gap: 14,
  },
  categoryCardSelected: {
    borderColor: COLORS.primary,
    borderWidth: 2,
  },
  catIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  catTextWrap: {
    flex: 1,
  },
  catEnglish: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
  },
  catHindi: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
    marginTop: 1,
  },
  amountInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 16,
    height: 60,
    gap: 10,
    elevation: 3,
    shadowColor: COLORS.shadow,
    shadowOffset: {width: 0, height: 3},
    shadowOpacity: 0.04,
    shadowRadius: 8,
  },
  currencySymbol: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.primary,
  },
  amountInput: {
    flex: 1,
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
  },
  notesInput: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    fontSize: 14,
    color: COLORS.text,
    textAlignVertical: 'top',
    elevation: 2,
    shadowColor: COLORS.shadow,
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.03,
    shadowRadius: 6,
  },
  submitBtn: {
    backgroundColor: COLORS.green,
    borderRadius: 22,
    height: 56,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
    gap: 10,
    elevation: 6,
    shadowColor: COLORS.green,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.25,
    shadowRadius: 10,
  },
  submitBtnDisabled: {
    backgroundColor: '#A7F3D0',
    elevation: 0,
    shadowOpacity: 0,
  },
  submitBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '800',
  },
  successContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.greenBg,
    padding: 24,
  },
  successIconWrap: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#D1FAE5',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  successTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: COLORS.text,
    marginBottom: 4,
  },
  successHindiTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.green,
    marginBottom: 16,
  },
  successSubtitle: {
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'center',
    fontWeight: '600',
  },
  successActionsContainer: {
    width: '100%',
    gap: 12,
    marginTop: 32,
    paddingHorizontal: 16,
  },
  successActionBtnPrimary: {
    backgroundColor: COLORS.green,
    borderRadius: 18,
    height: 52,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    elevation: 3,
    shadowColor: COLORS.green,
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.2,
    shadowRadius: 6,
  },
  successActionBtnTextPrimary: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '800',
  },
  successActionBtnSecondary: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    height: 52,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    elevation: 1,
    shadowColor: COLORS.shadow,
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  successActionBtnTextSecondary: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: '800',
  },
  successActionBtnOutline: {
    backgroundColor: 'transparent',
    borderRadius: 18,
    height: 52,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  successActionBtnTextOutline: {
    color: COLORS.textSecondary,
    fontSize: 15,
    fontWeight: '700',
  },
  
  // History Styles
  historyContainer: {
    flex: 1,
  },
  historyLoader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  historyList: {
    padding: 20,
    paddingTop: 10,
    gap: 14,
  },
  historyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 16,
    elevation: 3,
    shadowColor: COLORS.shadow,
    shadowOffset: {width: 0, height: 3},
    shadowOpacity: 0.05,
    shadowRadius: 8,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cardCatIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardHeaderInfo: {
    flex: 1,
  },
  cardCategoryTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
  },
  cardCategoryHindi: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
    marginTop: 1,
  },
  amountWrap: {
    alignItems: 'flex-end',
  },
  cardAmount: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.primary,
  },
  cardNoAmount: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
    fontWeight: '600',
  },
  cardNotesContainer: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 12,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  cardNotes: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '600',
    lineHeight: 18,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: 12,
  },
  footerLeft: {
    flex: 1,
    gap: 6,
    alignItems: 'flex-start',
  },
  cardDate: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  thumbnailWrap: {
    width: 48,
    height: 48,
    borderRadius: 10,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
  },
  thumbnailOverlay: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyStateContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
    gap: 12,
  },
  emptyStateTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  emptyStateSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    fontWeight: '600',
  },
  
  // Fullscreen Photo Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCloseArea: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    height: '80%',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  modalImage: {
    width: '100%',
    height: '100%',
  },
  modalCloseButton: {
    position: 'absolute',
    bottom: -60,
    alignSelf: 'center',
  },
});
