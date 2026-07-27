import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { History, Save, Trash2, Calendar, User, ArrowUpRight } from 'lucide-react-native';
import { SavedInvoiceListItem } from '../lib/types';
import { colors, shared } from '../theme';

interface Props {
  savedList: SavedInvoiceListItem[];
  onSave: () => void;
  onLoad: (id: string) => void;
  onDelete: (id: string) => void;
}

export function InvoiceHistory({ savedList, onSave, onLoad, onDelete }: Props) {
  return (
    <View>
      <View style={shared.card}>
        <View style={styles.header}>
          <Save size={16} color={colors.emerald500} />
          <Text style={styles.title}>Save Current Invoice</Text>
        </View>
        <Text style={styles.hint}>Save this draft to device storage so you can reload it later.</Text>
        <TouchableOpacity style={styles.saveBtn} onPress={onSave}>
          <Save size={16} color={colors.white} />
          <Text style={styles.saveBtnText}>Save Current to History</Text>
        </TouchableOpacity>
      </View>

      <View style={shared.card}>
        <View style={styles.header}>
          <History size={16} color={colors.blue500} />
          <Text style={styles.title}>Recent Documents ({savedList.length})</Text>
        </View>

        {savedList.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No saved invoices yet.</Text>
          </View>
        ) : (
          <ScrollView style={styles.list} nestedScrollEnabled>
            {savedList.map((item) => {
              const clientLine = item.to.split('\n')[0] || 'Unknown Client';
              const cleanClient = clientLine.length > 22 ? clientLine.substring(0, 22) + '...' : clientLine;

              return (
                <View key={item.id} style={styles.listItem}>
                  <View style={styles.listItemBody}>
                    <View style={styles.listItemTop}>
                      <Text style={styles.listItemNumber}>#{item.number || 'Unnamed'}</Text>
                      <Text style={styles.listItemTotal}>
                        {item.currencySymbol}
                        {item.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </Text>
                    </View>
                    <View style={styles.metaRow}>
                      <User size={10} color={colors.gray400} />
                      <Text style={styles.metaText}>{cleanClient}</Text>
                    </View>
                    <View style={styles.metaRow}>
                      <Calendar size={10} color={colors.gray400} />
                      <Text style={styles.metaText}>{item.date || 'No Date'}</Text>
                    </View>
                  </View>
                  <View style={styles.listItemActions}>
                    <TouchableOpacity style={styles.loadBtn} onPress={() => onLoad(item.id)}>
                      <Text style={styles.loadBtnText}>Load</Text>
                      <ArrowUpRight size={12} color={colors.blue600} />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.deleteBtn} onPress={() => onDelete(item.id)}>
                      <Trash2 size={16} color={colors.gray400} />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </ScrollView>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  title: { fontSize: 14, fontWeight: '600', color: colors.gray700 },
  hint: { fontSize: 12, color: colors.gray400, marginBottom: 12, lineHeight: 18 },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.emerald500,
    paddingVertical: 12,
    borderRadius: 8,
  },
  saveBtnText: { color: colors.white, fontSize: 12, fontWeight: '600' },
  empty: {
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.gray100,
    borderRadius: 8,
    backgroundColor: '#f9fafb',
  },
  emptyText: { fontSize: 12, color: colors.gray400, fontStyle: 'italic' },
  list: { maxHeight: 360 },
  listItem: {
    flexDirection: 'row',
    padding: 12,
    backgroundColor: colors.gray100,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.gray100,
  },
  listItemBody: { flex: 1, minWidth: 0 },
  listItemTop: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  listItemNumber: { fontSize: 12, fontWeight: '700', color: colors.gray700 },
  listItemTotal: { fontSize: 10, color: colors.gray400, fontWeight: '500' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  metaText: { fontSize: 10, color: colors.gray400 },
  listItemActions: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  loadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: colors.blue50,
    borderRadius: 6,
  },
  loadBtnText: { fontSize: 10, fontWeight: '700', color: colors.blue600 },
  deleteBtn: { padding: 6 },
});
