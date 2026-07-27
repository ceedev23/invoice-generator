import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Switch, StyleSheet, ScrollView } from 'react-native';
import { FileText, Palette, Settings, RotateCcw, FileSpreadsheet } from 'lucide-react-native';
import { Invoice } from '../lib/types';
import {
  COMMON_CURRENCIES,
  COLOR_OPTIONS,
  FONT_OPTIONS,
  DOCUMENT_TEMPLATES,
  generateInvoiceNumber,
} from '../lib/utils';
import { colors, shared } from '../theme';

interface Props {
  invoice: Invoice;
  onChange: (fields: Partial<Invoice>) => void;
  onReset: () => void;
  onLoadSample: () => void;
}

export function TemplateSettings({ invoice, onChange, onReset, onLoadSample }: Props) {
  const [customCurrency, setCustomCurrency] = useState(false);

  const handleTemplateChange = (title: string) => {
    const template = DOCUMENT_TEMPLATES.find((t) => t.title === title);
    if (template) {
      onChange({
        title,
        number: generateInvoiceNumber(invoice.date),
        labels: { ...invoice.labels, documentTitle: template.title },
      });
    }
  };

  return (
    <ScrollView showsVerticalScrollIndicator={false}>
      <View style={shared.card}>
        <View style={styles.cardHeader}>
          <FileText size={16} color={colors.blue500} />
          <Text style={styles.cardTitle}>Document Type</Text>
        </View>
        <View style={styles.templateGrid}>
          {DOCUMENT_TEMPLATES.map((tpl) => (
            <TouchableOpacity
              key={tpl.title}
              style={[styles.templateBtn, invoice.title === tpl.title && styles.templateBtnActive]}
              onPress={() => handleTemplateChange(tpl.title)}
            >
              <Text style={[styles.templateBtnText, invoice.title === tpl.title && styles.templateBtnTextActive]}>
                {tpl.title}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={shared.card}>
        <View style={styles.cardHeader}>
          <Palette size={16} color={colors.blue500} />
          <Text style={styles.cardTitle}>Design & Currency</Text>
        </View>

        <Text style={shared.label}>Currency</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
          {COMMON_CURRENCIES.map((c) => (
            <TouchableOpacity
              key={c.code}
              style={[styles.chip, invoice.currencyCode === c.code && !customCurrency && styles.chipActive]}
              onPress={() => {
                setCustomCurrency(false);
                onChange({ currencyCode: c.code, currencySymbol: c.symbol });
              }}
            >
              <Text style={[styles.chipText, invoice.currencyCode === c.code && !customCurrency && styles.chipTextActive]}>
                {c.code}
              </Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity
            style={[styles.chip, customCurrency && styles.chipActive]}
            onPress={() => setCustomCurrency(true)}
          >
            <Text style={[styles.chipText, customCurrency && styles.chipTextActive]}>Custom</Text>
          </TouchableOpacity>
        </ScrollView>

        {customCurrency && (
          <View style={styles.customCurrency}>
            <View style={styles.customField}>
              <Text style={styles.customLabel}>Symbol</Text>
              <TextInput
                value={invoice.currencySymbol}
                onChangeText={(v) => onChange({ currencySymbol: v })}
                maxLength={5}
                style={shared.input}
              />
            </View>
            <View style={styles.customField}>
              <Text style={styles.customLabel}>Code</Text>
              <TextInput
                value={invoice.currencyCode}
                onChangeText={(v) => onChange({ currencyCode: v.toUpperCase() })}
                maxLength={3}
                autoCapitalize="characters"
                style={shared.input}
              />
            </View>
          </View>
        )}

        <Text style={[shared.label, { marginTop: 16 }]}>Accent Color</Text>
        <View style={styles.colorRow}>
          {COLOR_OPTIONS.map((col) => (
            <TouchableOpacity
              key={col.value}
              style={[
                styles.colorSwatch,
                { backgroundColor: col.value },
                invoice.primaryColor === col.value && styles.colorSwatchActive,
              ]}
              onPress={() => onChange({ primaryColor: col.value })}
            />
          ))}
        </View>

        <Text style={[shared.label, { marginTop: 16 }]}>Typography</Text>
        <View style={styles.fontGrid}>
          {FONT_OPTIONS.map((f) => (
            <TouchableOpacity
              key={f.value}
              style={[styles.fontBtn, invoice.fontFamily === f.value && styles.fontBtnActive]}
              onPress={() => onChange({ fontFamily: f.value })}
            >
              <Text style={[styles.fontBtnText, invoice.fontFamily === f.value && styles.fontBtnTextActive]}>
                {f.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={shared.card}>
        <View style={styles.cardHeader}>
          <Settings size={16} color={colors.blue500} />
          <Text style={styles.cardTitle}>Optional Fields</Text>
        </View>
        <ToggleRow label='Include "Ship To"' value={invoice.showShipTo} onChange={(v) => onChange({ showShipTo: v })} />
        <ToggleRow label='Include "PO Number"' value={invoice.showPoNumber} onChange={(v) => onChange({ showPoNumber: v })} />
        <ToggleRow label="Add Discount" value={invoice.showDiscount} onChange={(v) => onChange({ showDiscount: v })} />
        <ToggleRow label="Add Taxes" value={invoice.showTax} onChange={(v) => onChange({ showTax: v })} />
        <ToggleRow label="Add Shipping" value={invoice.showShipping} onChange={(v) => onChange({ showShipping: v })} />
        <ToggleRow label="Amount Paid" value={invoice.showAmountPaid} onChange={(v) => onChange({ showAmountPaid: v })} />
      </View>

      <View style={styles.actionRow}>
        <TouchableOpacity style={[shared.secondaryBtn, { flex: 1 }]} onPress={onReset}>
          <RotateCcw size={14} color={colors.gray600} />
          <Text style={shared.secondaryBtnText}>Clear Form</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[shared.secondaryBtn, { flex: 1 }]} onPress={onLoadSample}>
          <FileSpreadsheet size={14} color={colors.gray600} />
          <Text style={shared.secondaryBtnText}>Example Data</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

function ToggleRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <View style={styles.toggleRow}>
      <Text style={styles.toggleLabel}>{label}</Text>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: colors.blue500 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  cardTitle: { fontSize: 14, fontWeight: '600', color: colors.gray700 },
  templateGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  templateBtn: {
    width: '48%',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.gray200,
    backgroundColor: colors.white,
  },
  templateBtnActive: { borderColor: colors.blue500, backgroundColor: colors.blue50 },
  templateBtnText: { fontSize: 11, fontWeight: '500', color: colors.gray600 },
  templateBtnTextActive: { color: colors.blue700 },
  chipScroll: { marginBottom: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.gray200,
    marginRight: 8,
  },
  chipActive: { borderColor: colors.blue500, backgroundColor: colors.blue50 },
  chipText: { fontSize: 12, fontWeight: '600', color: colors.gray600 },
  chipTextActive: { color: colors.blue700 },
  customCurrency: { flexDirection: 'row', gap: 12, marginTop: 8, padding: 12, backgroundColor: colors.gray100, borderRadius: 8 },
  customField: { flex: 1 },
  customLabel: { fontSize: 10, fontWeight: '600', color: colors.gray400, marginBottom: 4 },
  colorRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  colorSwatch: { width: 28, height: 28, borderRadius: 14 },
  colorSwatchActive: { borderWidth: 2, borderColor: colors.gray800, transform: [{ scale: 1.1 }] },
  fontGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  fontBtn: {
    width: '48%',
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.gray100,
  },
  fontBtnActive: { borderColor: colors.blue500, backgroundColor: colors.blue50 },
  fontBtnText: { fontSize: 11, fontWeight: '500', color: colors.gray600 },
  fontBtnTextActive: { color: colors.blue700 },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
  },
  toggleLabel: { fontSize: 12, fontWeight: '500', color: colors.gray600, flex: 1 },
  actionRow: { flexDirection: 'row', gap: 8, marginBottom: 24 },
});
