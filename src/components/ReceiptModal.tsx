import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Share,
  Dimensions,
  ScrollView,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import type {Sale} from '../types';

const {width} = Dimensions.get('window');

interface ReceiptModalProps {
  visible: boolean;
  onClose: () => void;
  sale: Sale | null;
}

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

export default function ReceiptModal({visible, onClose, sale}: ReceiptModalProps) {
  if (!sale) {
    return null;
  }

  const handleShare = async () => {
    const invoiceId = sale.id.toUpperCase().replace('DEMO-SALE-', 'REC-').slice(0, 14);
    const dateStr = formatDate(sale.saleTimestamp);
    const timeStr = formatTime(sale.saleTimestamp);

    const shareMessage = `🧾 *DIGITAL RECEIPT / डिजिटल रसीद*
----------------------------------------
*Receipt No:* ${invoiceId}
*Date:* ${dateStr} ${timeStr}
*Customer:* ${sale.customerName}
*Driver:* ${sale.driverName}
----------------------------------------
*Item / सामान:* ${sale.productName}
*Quantity / मात्रा:* ${sale.quantitySold} units
*Status / स्थिति:* DELIVERED & PAID (सफल)
----------------------------------------
Thank you for your business! 🙏
_Powered by DriverApp_`;

    try {
      await Share.share({
        message: shareMessage,
        title: 'Digital Bill / डिजिटल रसीद',
      });
    } catch (error) {
      console.error('Error sharing receipt:', error);
    }
  };

  const invoiceId = sale.id.toUpperCase().replace('DEMO-SALE-', 'REC-').slice(0, 14);

  return (
    <Modal
      animationType="fade"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            
            {/* Paper Ticket Card */}
            <View style={styles.receiptPaper}>
              {/* Receipt Header Icon */}
              <View style={styles.headerIconWrap}>
                <View style={styles.iconCircle}>
                  <Icon name="receipt" size={30} color="#6366F1" />
                </View>
              </View>

              <Text style={styles.receiptTitle}>DIGITAL RECEIPT</Text>
              <Text style={styles.receiptHindiTitle}>डिजिटल बिल रसीद</Text>
              <Text style={styles.networkLabel}>DriverApp Delivery Network</Text>

              <View style={styles.dividerDashed} />

              {/* Invoice Metadata */}
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Receipt No / बिल नं:</Text>
                <Text style={styles.detailValue}>{invoiceId}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Date / दिनांक:</Text>
                <Text style={styles.detailValue}>{formatDate(sale.saleTimestamp)}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Time / समय:</Text>
                <Text style={styles.detailValue}>{formatTime(sale.saleTimestamp)}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Customer / ग्राहक:</Text>
                <Text style={styles.detailValueBold}>{sale.customerName}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Driver / ड्राइवर:</Text>
                <Text style={styles.detailValue}>{sale.driverName}</Text>
              </View>

              <View style={styles.dividerDashed} />

              {/* Product Info Header */}
              <View style={styles.tableHeader}>
                <Text style={styles.tableHeaderLabel}>Item / सामान</Text>
                <Text style={[styles.tableHeaderLabel, {textAlign: 'right'}]}>Qty / मात्रा</Text>
              </View>

              {/* Product Info Row */}
              <View style={styles.tableRow}>
                <Text style={styles.productName}>{sale.productName}</Text>
                <Text style={styles.productQty}>{sale.quantitySold} units</Text>
              </View>

              <View style={styles.dividerDashed} />

              {/* Status Section */}
              <View style={styles.statusSection}>
                <View style={styles.statusPill}>
                  <Icon name="check-decagram" size={16} color="#10B981" />
                  <Text style={styles.statusText}>DELIVERED & PAID / सफल</Text>
                </View>
              </View>

              <View style={styles.dividerDashed} />

              {/* Mock Barcode Graphic */}
              <View style={styles.barcodeSection}>
                <View style={styles.barcodeGraphic}>
                  {/* Alternating stripes representing a barcode */}
                  <View style={{flexDirection: 'row', height: 40, alignItems: 'center', opacity: 0.85}}>
                    <View style={{width: 3, height: '100%', backgroundColor: '#000', marginRight: 1}} />
                    <View style={{width: 1, height: '100%', backgroundColor: '#000', marginRight: 2}} />
                    <View style={{width: 4, height: '100%', backgroundColor: '#000', marginRight: 1}} />
                    <View style={{width: 2, height: '100%', backgroundColor: '#000', marginRight: 3}} />
                    <View style={{width: 1, height: '100%', backgroundColor: '#000', marginRight: 1}} />
                    <View style={{width: 3, height: '100%', backgroundColor: '#000', marginRight: 2}} />
                    <View style={{width: 5, height: '100%', backgroundColor: '#000', marginRight: 1}} />
                    <View style={{width: 2, height: '100%', backgroundColor: '#000', marginRight: 2}} />
                    <View style={{width: 1, height: '100%', backgroundColor: '#000', marginRight: 1}} />
                    <View style={{width: 4, height: '100%', backgroundColor: '#000', marginRight: 3}} />
                    <View style={{width: 3, height: '100%', backgroundColor: '#000', marginRight: 1}} />
                    <View style={{width: 1, height: '100%', backgroundColor: '#000', marginRight: 2}} />
                    <View style={{width: 2, height: '100%', backgroundColor: '#000', marginRight: 1}} />
                    <View style={{width: 4, height: '100%', backgroundColor: '#000', marginRight: 2}} />
                    <View style={{width: 1, height: '100%', backgroundColor: '#000', marginRight: 1}} />
                    <View style={{width: 3, height: '100%', backgroundColor: '#000', marginRight: 2}} />
                  </View>
                </View>
                <Text style={styles.barcodeText}>{invoiceId}</Text>
              </View>
            </View>

            {/* Actions Panel */}
            <View style={styles.actionsPanel}>
              <TouchableOpacity
                style={styles.shareBtn}
                onPress={handleShare}
                activeOpacity={0.85}>
                <Icon name="share-variant" size={20} color="#FFFFFF" />
                <Text style={styles.shareBtnText}>Share Receipt / व्हाट्सएप्प बिल भेजें</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.closeBtn}
                onPress={onClose}
                activeOpacity={0.85}>
                <Text style={styles.closeBtnText}>Close / बंद करें</Text>
              </TouchableOpacity>
            </View>

          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)', // Soft overlay
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: width - 40,
    maxHeight: '90%',
    borderRadius: 28,
    overflow: 'hidden',
  },
  scrollContent: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  receiptPaper: {
    backgroundColor: '#FFFFFF',
    width: '100%',
    borderRadius: 24,
    padding: 22,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 10},
    shadowOpacity: 0.15,
    shadowRadius: 15,
  },
  headerIconWrap: {
    alignItems: 'center',
    marginTop: -42,
    marginBottom: 10,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: '#FFFFFF',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  receiptTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#0F172A',
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  receiptHindiTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6366F1',
    textAlign: 'center',
    marginTop: 2,
  },
  networkLabel: {
    fontSize: 10,
    color: '#94A3B8',
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 4,
    textTransform: 'uppercase',
  },
  dividerDashed: {
    height: 1,
    borderStyle: 'dashed',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginVertical: 14,
    width: '100%',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  detailLabel: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
  },
  detailValue: {
    fontSize: 12,
    color: '#334155',
    fontWeight: '700',
  },
  detailValueBold: {
    fontSize: 13,
    color: '#0F172A',
    fontWeight: '800',
  },
  tableHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  tableHeaderLabel: {
    fontSize: 11,
    color: '#94A3B8',
    fontWeight: '700',
    textTransform: 'uppercase',
    flex: 1,
  },
  tableRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 2,
  },
  productName: {
    fontSize: 14,
    color: '#334155',
    fontWeight: '700',
    flex: 1,
  },
  productQty: {
    fontSize: 14,
    color: '#10B981',
    fontWeight: '800',
    textAlign: 'right',
  },
  statusSection: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  statusText: {
    color: '#10B981',
    fontSize: 11,
    fontWeight: '800',
  },
  barcodeSection: {
    alignItems: 'center',
    marginTop: 6,
  },
  barcodeGraphic: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  barcodeText: {
    fontSize: 10,
    color: '#94A3B8',
    fontWeight: '700',
    marginTop: 4,
    letterSpacing: 2,
  },
  actionsPanel: {
    width: '100%',
    marginTop: 16,
    gap: 10,
  },
  shareBtn: {
    backgroundColor: '#10B981', // Clean WhatsApp green color
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 18,
    elevation: 3,
    shadowColor: '#10B981',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  shareBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  closeBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingVertical: 12,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
  },
  closeBtnText: {
    color: '#64748B',
    fontSize: 13,
    fontWeight: '700',
  },
});
