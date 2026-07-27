import React from 'react';
import { ScrollView, View, Text, TouchableOpacity, ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Download, Info } from 'lucide-react-native';
import { useInvoice } from '../context/InvoiceContext';
import { InvoiceSheet } from '../components/InvoiceSheet';
import { formatCurrency } from '../lib/utils';
import { colors, shared } from '../theme';

export function InvoiceScreen() {
  const { invoice, calculations, updateInvoice, downloadPdf, isExporting } = useInvoice();

  return (
    <SafeAreaView style={shared.screen} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.logo}>
            <Text style={styles.logoText}>iG</Text>
          </View>
          <View>
            <Text style={styles.headerTitle}>
              {invoice.title} #{invoice.number}
            </Text>
            <Text style={styles.headerSub}>Tap fields to edit</Text>
          </View>
        </View>
        <View style={styles.headerRight}>
          <Text style={styles.balanceLabel}>Balance Due</Text>
          <Text style={styles.balanceValue}>
            {formatCurrency(calculations.balanceDue, invoice.currencySymbol, invoice.currencyCode)}
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={shared.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={shared.infoBanner}>
          <Info size={16} color={colors.blue500} />
          <Text style={shared.infoBannerText}>
            <Text style={{ fontWeight: '700' }}>WYSIWYG: </Text>
            Tap any label or field to edit it directly on the invoice.
          </Text>
        </View>

        <InvoiceSheet invoice={invoice} onChange={updateInvoice} />

        <View style={[shared.card, { marginTop: 12 }]}>
          <Text style={shared.sectionTitle}>Export</Text>
          <TouchableOpacity
            style={[shared.primaryBtn, { backgroundColor: invoice.primaryColor }]}
            onPress={downloadPdf}
            disabled={isExporting}
          >
            {isExporting ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <>
                <Download size={18} color={colors.white} />
                <Text style={shared.primaryBtnText}>Download & Share PDF</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  logo: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.blue600,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: { color: colors.white, fontWeight: '800', fontStyle: 'italic', fontSize: 16 },
  headerTitle: { fontSize: 14, fontWeight: '800', color: colors.slate800 },
  headerSub: { fontSize: 10, color: colors.gray500 },
  headerRight: { alignItems: 'flex-end' },
  balanceLabel: { fontSize: 10, color: colors.gray400, fontWeight: '500' },
  balanceValue: { fontSize: 14, fontWeight: '800', color: colors.gray800 },
});
