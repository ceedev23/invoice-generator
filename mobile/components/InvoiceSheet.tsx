import React from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  ScrollView,
  StyleSheet,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Plus, RefreshCw, Trash2, Upload, X } from 'lucide-react-native';
import { Invoice, InvoiceItem, InvoiceLabels } from '../lib/types';
import { calculateInvoice, createEmptyItem, formatCurrency, getItemLineTotal } from '../lib/utils';
import { colors, shared } from '../theme';

interface Props {
  invoice: Invoice;
  onChange: (fields: Partial<Invoice>) => void;
}

export function InvoiceSheet({ invoice, onChange }: Props) {
  const calculations = calculateInvoice(invoice);

  const handleLabelChange = (key: keyof InvoiceLabels, value: string) => {
    onChange({ labels: { ...invoice.labels, [key]: value } });
  };

  const handleUpdateItem = (id: string, fields: Partial<InvoiceItem>) => {
    onChange({
      items: invoice.items.map((item) => (item.id === id ? { ...item, ...fields } : item)),
    });
  };

  const toggleItemPricingMode = (id: string) => {
    onChange({
      items: invoice.items.map((item) => {
        if (item.id !== id) return item;
        if (item.amountOnly) {
          return { ...item, amountOnly: false, quantity: 1, rate: getItemLineTotal(item) };
        }
        return { ...item, amountOnly: true, quantity: 1, rate: getItemLineTotal(item) };
      }),
    });
  };

  const pickLogo = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      const uri = asset.base64
        ? `data:${asset.mimeType ?? 'image/jpeg'};base64,${asset.base64}`
        : asset.uri;
      onChange({ logo: uri });
    }
  };

  return (
    <View style={styles.sheet}>
      {/* Logo + title */}
      <View style={styles.headerRow}>
        <View style={styles.logoCol}>
          {invoice.logo ? (
            <View>
              <Image source={{ uri: invoice.logo }} style={styles.logo} resizeMode="contain" />
              <TouchableOpacity style={styles.removeLogo} onPress={() => onChange({ logo: null })}>
                <X size={14} color={colors.red500} />
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity style={styles.logoUpload} onPress={pickLogo}>
              <Upload size={20} color={colors.gray400} />
              <Text style={styles.logoUploadTitle}>Add Your Logo</Text>
              <Text style={styles.logoUploadHint}>JPG, PNG</Text>
            </TouchableOpacity>
          )}
        </View>
        <View style={styles.titleCol}>
          <TextInput
            value={invoice.labels.documentTitle}
            onChangeText={(v) => handleLabelChange('documentTitle', v)}
            style={[styles.docTitle, { color: invoice.primaryColor }]}
          />
          <View style={styles.numberRow}>
            <Text style={styles.hash}>#</Text>
            <TextInput style={styles.number} accessibilityLabel="Document number"
              value={invoice.number} onChangeText={(number) => onChange({ number })} />
          </View>
        </View>
      </View>

      {/* From / To */}
      <View style={styles.section}>
        <TextInput
          value={invoice.labels.from}
          onChangeText={(v) => handleLabelChange('from', v)}
          style={shared.addressLabel}
        />
        <TextInput
          value={invoice.from}
          onChangeText={(v) => onChange({ from: v })}
          multiline
          placeholder="Your Company Name&#10;123 Business Rd..."
          placeholderTextColor={colors.gray300}
          style={shared.addressInput}
        />
      </View>

      <View style={styles.section}>
        <TextInput
          value={invoice.labels.to}
          onChangeText={(v) => handleLabelChange('to', v)}
          style={shared.addressLabel}
        />
        <TextInput
          value={invoice.to}
          onChangeText={(v) => onChange({ to: v })}
          multiline
          placeholder="Client Name&#10;Client Address..."
          placeholderTextColor={colors.gray300}
          style={shared.addressInput}
        />
      </View>

      {/* Dates */}
      <View style={styles.dateGrid}>
        <View style={styles.dateField}>
          <TextInput
            value={invoice.labels.date}
            onChangeText={(v) => handleLabelChange('date', v)}
            style={shared.label}
          />
          <TextInput
            value={invoice.date}
            onChangeText={(v) => onChange({ date: v })}
            placeholder="YYYY-MM-DD"
            style={shared.input}
          />
        </View>
        <View style={styles.dateField}>
          <TextInput
            value={invoice.labels.paymentTerms}
            onChangeText={(v) => handleLabelChange('paymentTerms', v)}
            style={shared.label}
          />
          <TextInput
            value={invoice.paymentTerms}
            onChangeText={(v) => onChange({ paymentTerms: v })}
            style={shared.input}
          />
        </View>
        <View style={styles.dateField}>
          <TextInput
            value={invoice.labels.dueDate}
            onChangeText={(v) => handleLabelChange('dueDate', v)}
            style={shared.label}
          />
          <TextInput
            value={invoice.dueDate}
            onChangeText={(v) => onChange({ dueDate: v })}
            placeholder="YYYY-MM-DD"
            style={shared.input}
          />
        </View>
        {invoice.showPoNumber && (
          <View style={styles.dateField}>
            <TextInput
              value={invoice.labels.poNumber}
              onChangeText={(v) => handleLabelChange('poNumber', v)}
              style={shared.label}
            />
            <TextInput
              value={invoice.poNumber}
              onChangeText={(v) => onChange({ poNumber: v })}
              style={shared.input}
            />
          </View>
        )}
      </View>

      {invoice.showShipTo && (
        <View style={styles.section}>
          <TextInput
            value={invoice.labels.shipTo}
            onChangeText={(v) => handleLabelChange('shipTo', v)}
            style={shared.addressLabel}
          />
          <TextInput
            value={invoice.shipTo}
            onChangeText={(v) => onChange({ shipTo: v })}
            multiline
            placeholder="(optional)"
            placeholderTextColor={colors.gray400}
            style={shared.addressInput}
          />
        </View>
      )}

      {/* Line items */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tableScroll}>
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <TextInput
              value={invoice.labels.itemHeader}
              onChangeText={(v) => handleLabelChange('itemHeader', v)}
              style={[styles.th, styles.thItem]}
            />
            <TextInput
              value={invoice.labels.quantityHeader}
              onChangeText={(v) => handleLabelChange('quantityHeader', v)}
              style={[styles.th, styles.thQty]}
            />
            <TextInput
              value={invoice.labels.rateHeader}
              onChangeText={(v) => handleLabelChange('rateHeader', v)}
              style={[styles.th, styles.thRate]}
            />
            <Text style={[styles.th, styles.thAmt]}>{invoice.labels.amountHeader}</Text>
          </View>

          {invoice.items.map((item) => (
            <View key={item.id} style={styles.tableRow}>
              <View style={[styles.td, styles.tdItem]}>
                <TextInput
                  value={item.name}
                  onChangeText={(v) => handleUpdateItem(item.id, { name: v })}
                  placeholder="Item description"
                  multiline
                  style={styles.tdItemInput}
                />
                <TouchableOpacity onPress={() => toggleItemPricingMode(item.id)}>
                  <Text style={styles.pricingToggle}>
                    {item.amountOnly ? 'Switch to qty × rate' : 'Enter total amount only'}
                  </Text>
                </TouchableOpacity>
              </View>
              {item.amountOnly ? (
                <Text style={[styles.td, styles.tdQty, styles.dashCell]}>—</Text>
              ) : (
                <TextInput
                  value={item.quantity === 0 ? '' : String(item.quantity)}
                  onChangeText={(v) => handleUpdateItem(item.id, { quantity: parseFloat(v) || 0 })}
                  keyboardType="decimal-pad"
                  style={[styles.td, styles.tdQty]}
                />
              )}
              {item.amountOnly ? (
                <Text style={[styles.td, styles.tdRate, styles.dashCell]}>—</Text>
              ) : (
                <View style={[styles.td, styles.tdRate]}>
                  <Text style={styles.currencyPrefix}>{invoice.currencySymbol}</Text>
                  <TextInput
                    value={item.rate === 0 ? '' : String(item.rate)}
                    onChangeText={(v) => handleUpdateItem(item.id, { rate: parseFloat(v) || 0 })}
                    keyboardType="decimal-pad"
                    style={styles.rateInput}
                  />
                </View>
              )}
              <View style={[styles.td, styles.tdAmt]}>
                {item.amountOnly ? (
                  <View style={styles.flatAmountInput}>
                    <Text style={styles.currencyPrefix}>{invoice.currencySymbol}</Text>
                    <TextInput
                      value={item.rate === 0 ? '' : String(item.rate)}
                      onChangeText={(v) => handleUpdateItem(item.id, { rate: parseFloat(v) || 0 })}
                      keyboardType="decimal-pad"
                      style={styles.rateInput}
                    />
                  </View>
                ) : (
                  <Text style={styles.amountText}>
                    {formatCurrency(getItemLineTotal(item), invoice.currencySymbol, invoice.currencyCode)}
                  </Text>
                )}
                <TouchableOpacity onPress={() => onChange({ items: invoice.items.filter((i) => i.id !== item.id) })}>
                  <Trash2 size={14} color={colors.gray400} />
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={styles.addItemRow}>
        <TouchableOpacity
          style={styles.addItemBtn}
          onPress={() => onChange({ items: [...invoice.items, createEmptyItem()] })}
        >
          <Plus size={16} color={colors.emerald600} />
          <Text style={styles.addItemText}>Line Item</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.addItemBtn}
          onPress={() => onChange({ items: [...invoice.items, createEmptyItem(true)] })}
        >
          <Plus size={16} color={colors.emerald600} />
          <Text style={styles.addItemText}>Flat Amount</Text>
        </TouchableOpacity>
      </View>

      {/* Notes */}
      <View style={styles.section}>
        <Text style={shared.label}>Notes</Text>
        <TextInput
          value={invoice.notes}
          onChangeText={(v) => onChange({ notes: v })}
          multiline
          placeholder="Notes - any relevant information"
          placeholderTextColor={colors.gray400}
          style={[shared.input, styles.multiline]}
        />
      </View>
      <View style={styles.section}>
        <Text style={shared.label}>Terms</Text>
        <TextInput
          value={invoice.terms}
          onChangeText={(v) => onChange({ terms: v })}
          multiline
          placeholder="Terms and conditions"
          placeholderTextColor={colors.gray400}
          style={[shared.input, styles.multiline]}
        />
      </View>

      {/* Totals */}
      <View style={styles.totals}>
        <TotalRow label="Subtotal" value={formatCurrency(calculations.subtotal, invoice.currencySymbol, invoice.currencyCode)} />

        {invoice.showTax && (
          <View style={styles.totalEditable}>
            <Text style={styles.totalLabel}>Tax</Text>
            <View style={styles.inlineInput}>
              <TextInput
                value={invoice.taxValue === 0 ? '' : String(invoice.taxValue)}
                onChangeText={(v) => onChange({ taxValue: parseFloat(v) || 0 })}
                keyboardType="decimal-pad"
                style={styles.smallInput}
              />
              <Text style={styles.smallSuffix}>{invoice.taxType === 'percentage' ? '%' : invoice.currencySymbol}</Text>
              <TouchableOpacity
                onPress={() => onChange({ taxType: invoice.taxType === 'percentage' ? 'fixed' : 'percentage' })}
              >
                <RefreshCw size={14} color={colors.gray400} />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {invoice.showDiscount && (
          <View style={styles.totalEditable}>
            <Text style={styles.totalLabel}>Discount</Text>
            <View style={styles.inlineInput}>
              <TextInput
                value={invoice.discountValue === 0 ? '' : String(invoice.discountValue)}
                onChangeText={(v) => onChange({ discountValue: parseFloat(v) || 0 })}
                keyboardType="decimal-pad"
                style={styles.smallInput}
              />
              <Text style={styles.smallSuffix}>{invoice.discountType === 'percentage' ? '%' : invoice.currencySymbol}</Text>
              <TouchableOpacity
                onPress={() =>
                  onChange({ discountType: invoice.discountType === 'percentage' ? 'fixed' : 'percentage' })
                }
              >
                <RefreshCw size={14} color={colors.gray400} />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {invoice.showShipping && (
          <View style={styles.totalEditable}>
            <Text style={styles.totalLabel}>Shipping</Text>
            <View style={styles.inlineInput}>
              <Text style={styles.smallSuffix}>{invoice.currencySymbol}</Text>
              <TextInput
                value={invoice.shippingValue === 0 ? '' : String(invoice.shippingValue)}
                onChangeText={(v) => onChange({ shippingValue: parseFloat(v) || 0 })}
                keyboardType="decimal-pad"
                style={styles.smallInput}
              />
            </View>
          </View>
        )}

        {!invoice.showDiscount && (
          <TouchableOpacity onPress={() => onChange({ showDiscount: true })}>
            <Text style={styles.addFieldLink}>+ Discount</Text>
          </TouchableOpacity>
        )}
        {!invoice.showShipping && (
          <TouchableOpacity onPress={() => onChange({ showShipping: true })}>
            <Text style={styles.addFieldLink}>+ Shipping</Text>
          </TouchableOpacity>
        )}

        <View style={styles.divider} />
        <TotalRow label="Total" value={formatCurrency(calculations.total, invoice.currencySymbol, invoice.currencyCode)} bold />

        {invoice.showAmountPaid && (
          <View style={styles.totalEditable}>
            <Text style={styles.totalLabel}>Amount Paid</Text>
            <View style={styles.inlineInput}>
              <Text style={styles.smallSuffix}>{invoice.currencySymbol}</Text>
              <TextInput
                value={invoice.amountPaid === 0 ? '' : String(invoice.amountPaid)}
                onChangeText={(v) => onChange({ amountPaid: parseFloat(v) || 0 })}
                keyboardType="decimal-pad"
                style={styles.smallInput}
              />
            </View>
          </View>
        )}

        <View style={styles.divider} />
        <TotalRow
          label="Balance Due"
          value={formatCurrency(calculations.balanceDue, invoice.currencySymbol, invoice.currencyCode)}
          bold
        />
      </View>
    </View>
  );
}

function TotalRow({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <View style={styles.totalRow}>
      <Text style={[styles.totalLabel, bold && styles.bold]}>{label}</Text>
      <Text style={[styles.totalValue, bold && styles.bold]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    backgroundColor: colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.gray200,
    padding: 16,
  },
  headerRow: { flexDirection: 'row', gap: 16, marginBottom: 24 },
  logoCol: { flex: 1 },
  titleCol: { flex: 1, alignItems: 'flex-end' },
  logo: { width: 120, height: 72 },
  removeLogo: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: '#fee2e2',
    borderRadius: 12,
    padding: 4,
  },
  logoUpload: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.gray200,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    maxWidth: 160,
  },
  logoUploadTitle: { fontSize: 11, fontWeight: '600', color: colors.gray600, marginTop: 6 },
  logoUploadHint: { fontSize: 9, color: colors.gray400, marginTop: 2 },
  docTitle: { fontSize: 24, fontWeight: '800', textTransform: 'uppercase', textAlign: 'right' },
  numberRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  hash: { fontSize: 14, fontWeight: '600', color: colors.gray500 },
  number: { fontSize: 18, fontWeight: '700', color: colors.gray800 },
  section: { marginBottom: 20 },
  dateGrid: { marginBottom: 20, gap: 12 },
  dateField: { marginBottom: 8 },
  tableScroll: { marginBottom: 12 },
  table: { minWidth: 480 },
  tableHeader: { flexDirection: 'row', backgroundColor: colors.tableHeader, borderTopLeftRadius: 6, borderTopRightRadius: 6 },
  th: { color: colors.white, fontSize: 12, fontWeight: '600', padding: 10 },
  thItem: { width: 200 },
  thQty: { width: 70, textAlign: 'center' },
  thRate: { width: 90, textAlign: 'right' },
  thAmt: { width: 100, textAlign: 'right', paddingRight: 12 },
  tableRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.gray200, alignItems: 'center' },
  td: { padding: 6 },
  tdItem: { width: 200, borderWidth: 1, borderColor: colors.gray200, borderRadius: 6, padding: 6 },
  tdItemInput: { fontSize: 13, minHeight: 40 },
  pricingToggle: { fontSize: 10, fontWeight: '600', color: colors.emerald600, marginTop: 4 },
  dashCell: { textAlign: 'center', fontSize: 13, color: colors.gray400, paddingVertical: 8 },
  flatAmountInput: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.gray200,
    borderRadius: 6,
    paddingHorizontal: 6,
    flex: 1,
  },
  tdQty: { width: 70, textAlign: 'center', fontSize: 13, borderWidth: 1, borderColor: colors.gray200, borderRadius: 6, paddingVertical: 8 },
  tdRate: { width: 90, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.gray200, borderRadius: 6, paddingHorizontal: 6 },
  tdAmt: { width: 100, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 6, paddingRight: 8 },
  currencyPrefix: { color: colors.gray500, fontSize: 13 },
  rateInput: { flex: 1, textAlign: 'right', fontSize: 13, paddingVertical: 8 },
  amountText: { fontSize: 13, color: colors.gray800 },
  addItemRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  addItemBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.emerald500,
    borderRadius: 6,
  },
  addItemText: { color: colors.emerald600, fontSize: 13, fontWeight: '500' },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  totals: { marginTop: 8 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  totalEditable: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
  totalLabel: { fontSize: 14, color: colors.gray700 },
  totalValue: { fontSize: 14, color: colors.gray900 },
  bold: { fontWeight: '700' },
  inlineInput: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderColor: colors.gray200, borderRadius: 6, paddingHorizontal: 6 },
  smallInput: { width: 48, textAlign: 'center', fontSize: 13, paddingVertical: 6 },
  smallSuffix: { fontSize: 13, color: colors.gray500 },
  addFieldLink: { color: colors.emerald600, fontSize: 13, paddingVertical: 4 },
  divider: { height: 1, backgroundColor: colors.gray200, marginVertical: 8 },
});
