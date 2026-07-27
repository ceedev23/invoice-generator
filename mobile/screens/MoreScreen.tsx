import React from 'react';
import { ScrollView, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HelpCircle, Sparkles } from 'lucide-react-native';
import { useInvoice } from '../context/InvoiceContext';
import { colors, shared } from '../theme';

export function MoreScreen() {
  const { loadSample } = useInvoice();

  return (
    <SafeAreaView style={shared.screen} edges={['top']}>
      <View style={styles.header}>
        <HelpCircle size={18} color={colors.blue500} />
        <Text style={styles.title}>Guide & Tips</Text>
      </View>
      <ScrollView contentContainerStyle={shared.scrollContent}>
        <View style={styles.tipCard}>
          <View style={styles.tipHeader}>
            <Sparkles size={14} color="#ca8a04" />
            <Text style={styles.tipTitle}>Localization Secret</Text>
          </View>
          <Text style={styles.tipBody}>
            Translate your entire invoice with ease. Standard labels (e.g. &quot;Bill To&quot;, &quot;Date&quot;) can be modified by typing directly on them.
          </Text>
        </View>

        <View style={shared.card}>
          <Text style={shared.sectionTitle}>Helpful Tips</Text>
          <Text style={styles.bullet}>• Auto-Save: Your draft is saved automatically on device.</Text>
          <Text style={styles.bullet}>• Branded Styling: Pick accent colors in the Style tab.</Text>
          <Text style={styles.bullet}>• Logo: Tap &quot;Add Your Logo&quot; on the invoice to upload an image.</Text>
          <Text style={styles.bullet}>• PDF Export: Download & share PDFs via the Export button.</Text>
          <Text style={styles.bullet}>• Expo Go: Scan the QR code from your dev server to run on your phone.</Text>
        </View>

        <TouchableOpacity style={styles.demoBtn} onPress={loadSample}>
          <Text style={styles.demoBtnText}>Reset to Demo Data</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
  },
  title: { fontSize: 16, fontWeight: '700', color: colors.slate800 },
  tipCard: {
    backgroundColor: '#fefce8',
    borderWidth: 1,
    borderColor: '#fef08a',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  tipHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  tipTitle: { fontSize: 13, fontWeight: '700', color: '#854d0e' },
  tipBody: { fontSize: 12, color: '#854d0e', lineHeight: 18 },
  bullet: { fontSize: 12, color: colors.gray600, lineHeight: 22 },
  demoBtn: {
    backgroundColor: colors.blue50,
    borderWidth: 1,
    borderColor: colors.blue100,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  demoBtnText: { fontSize: 12, fontWeight: '700', color: colors.blue700 },
});
