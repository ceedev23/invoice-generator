import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Settings } from 'lucide-react-native';
import { useInvoice } from '../context/InvoiceContext';
import { TemplateSettings } from '../components/TemplateSettings';
import { colors, shared } from '../theme';

export function SettingsScreen() {
  const { invoice, updateInvoice, resetInvoice, loadSample } = useInvoice();

  return (
    <SafeAreaView style={shared.screen} edges={['top']}>
      <View style={styles.header}>
        <Settings size={18} color={colors.blue500} />
        <Text style={styles.title}>Format Settings</Text>
      </View>
      <View style={styles.content}>
        <TemplateSettings
          invoice={invoice}
          onChange={updateInvoice}
          onReset={resetInvoice}
          onLoadSample={loadSample}
        />
      </View>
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
  content: { flex: 1, padding: 12 },
});
