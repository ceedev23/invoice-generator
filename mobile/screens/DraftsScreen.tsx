import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { History } from 'lucide-react-native';
import { useInvoice } from '../context/InvoiceContext';
import { InvoiceHistory } from '../components/InvoiceHistory';
import { colors, shared } from '../theme';

export function DraftsScreen() {
  const navigation = useNavigation();
  const { savedList, saveCurrent, loadSaved, deleteSaved } = useInvoice();

  return (
    <SafeAreaView style={shared.screen} edges={['top']}>
      <View style={styles.header}>
        <History size={18} color={colors.blue500} />
        <Text style={styles.title}>My Drafts ({savedList.length})</Text>
      </View>
      <View style={styles.content}>
        <InvoiceHistory
          savedList={savedList}
          onSave={saveCurrent}
          onLoad={async (id) => {
            const ok = await loadSaved(id);
            if (ok) navigation.navigate('Invoice' as never);
          }}
          onDelete={deleteSaved}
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
