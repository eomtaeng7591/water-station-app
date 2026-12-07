import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ActivityIndicator, ScrollView, Modal,
  KeyboardAvoidingView, Platform, Linking,
} from 'react-native';
import Constants from 'expo-constants';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { supabase } from '../../services/supabase';
import { settingsService } from '../../services/settingsService';
import { pinService } from '../../services/pinService';
import { staffService } from '../../services/staffService';
import { getCurrentUserRole } from '../../services/storeContext';
import { COLORS } from '../../constants';
import { StoreMember } from '../../types';
import NotificationSettings from './NotificationSettings';
import PinLockScreen from '../Auth/PinLockScreen';
import { showAlert } from '../../utils/alert';

const PRIVACY_URL = 'https://watershop-platform.vercel.app/privacy';
const SUPPORT_URL = 'https://watershop-platform.vercel.app/support';
const SUPPORT_EMAIL = 'etline226@gmail.com';

export default function SettingsScreen({ onLogout }: { onLogout?: () => void }) {
  const navigation = useNavigation<any>();
  const [deliveryPrice, setDeliveryPrice] = useState('45');
  const [walkinPrice, setWalkinPrice] = useState('40');
  const [legacyDeliveryPrice, setLegacyDeliveryPrice] = useState('');
  const [priceLoading, setPriceLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  const [dailyTarget, setDailyTarget] = useState('0');
  const [monthlyTarget, setMonthlyTarget] = useState('0');
  const [targetLoading, setTargetLoading] = useState(false);
  const [targetSaved, setTargetSaved] = useState(false);

  const [pinEnabled, setPinEnabled] = useState(false);
  const [pinModal, setPinModal] = useState<'set' | 'confirm' | 'verify-old' | 'verify-disable' | null>(null);
  const [pendingPin, setPendingPin] = useState('');

  const [isOwner, setIsOwner] = useState(false);
  const [staff, setStaff] = useState<StoreMember[]>([]);
  const [staffLoading, setStaffLoading] = useState(false);
  const [staffError, setStaffError] = useState<string | null>(null);
  const [addStaffOpen, setAddStaffOpen] = useState(false);
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [addStaffLoading, setAddStaffLoading] = useState(false);

  const loadStaff = () => {
    setStaffLoading(true);
    setStaffError(null);
    staffService.listStaff()
      .then(setStaff)
      .catch(e => setStaffError(e.message || 'Failed to load staff.'))
      .finally(() => setStaffLoading(false));
  };

  useEffect(() => {
    pinService.isEnabled().then(setPinEnabled).catch(() => {});
    settingsService.getSettings().then(s => {
      setDeliveryPrice(String(s.delivery_price));
      setWalkinPrice(String(s.walkin_price));
      setLegacyDeliveryPrice(s.legacy_delivery_price === null ? '' : String(s.legacy_delivery_price));
      setDailyTarget(String(s.daily_target ?? 0));
      setMonthlyTarget(String(s.monthly_target ?? 0));
    }).catch(console.error);
    getCurrentUserRole().then(role => {
      const owner = role === 'store_owner';
      setIsOwner(owner);
      if (owner) loadStaff();
    }).catch(() => {});
  }, []);

  const handleAddStaff = async () => {
    const name = staffName.trim();
    const email = staffEmail.trim();
    if (!name) {
      showAlert('Error', 'Please enter a name.');
      return;
    }
    if (!email) {
      showAlert('Error', 'Please enter an email.');
      return;
    }
    if (staffPassword.length < 6) {
      showAlert('Error', 'Temporary password must be at least 6 characters.');
      return;
    }
    setAddStaffLoading(true);
    try {
      await staffService.addStaff(name, email, staffPassword);
      setAddStaffOpen(false);
      setStaffName('');
      setStaffEmail('');
      setStaffPassword('');
      loadStaff();
      showAlert('✅ Staff Added', `${name} can now log in with the temporary password.`);
    } catch (e: any) {
      showAlert('Error', e.message || 'Failed to add staff.');
    } finally {
      setAddStaffLoading(false);
    }
  };

  const handleSavePrices = async () => {
    const dp = parseFloat(deliveryPrice);
    const wp = parseFloat(walkinPrice);
    if (isNaN(dp) || isNaN(wp) || dp <= 0 || wp <= 0) {
      showAlert('Error', 'Please enter a valid price.');
      return;
    }
    const lp = legacyDeliveryPrice.trim() === '' ? null : parseFloat(legacyDeliveryPrice);
    if (lp !== null && (isNaN(lp) || lp <= 0)) {
      showAlert('Error', 'Please enter a valid legacy delivery price, or leave it blank to disable it.');
      return;
    }
    setPriceLoading(true);
    try {
      await settingsService.updatePrices(dp, wp);
      await settingsService.updateLegacyDeliveryPrice(lp);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      showAlert('✅ Saved', `Prices updated: Delivery ₱${dp} / Walk-in ₱${wp}` + (lp !== null ? ` / Legacy Delivery ₱${lp}` : ''));
    } catch (e: any) {
      showAlert('Error', e.message || 'Save failed');
    } finally {
      setPriceLoading(false);
    }
  };

  const handlePinAction = (action: 'enable' | 'disable' | 'change') => {
    if (action === 'enable') {
      setPinModal('set');
    } else if (action === 'disable') {
      setPinModal('verify-disable');
    } else {
      setPinModal('verify-old');
    }
  };

  const handlePinFlowSuccess = async (pin: string) => {
    if (pinModal === 'set') {
      setPendingPin(pin);
      setPinModal('confirm');
    } else if (pinModal === 'confirm') {
      if (pin !== pendingPin) {
        showAlert('Mismatch', 'PINs do not match. Try again.');
        setPinModal('set');
        setPendingPin('');
        return;
      }
      await pinService.setPin(pin);
      setPinEnabled(true);
      setPinModal(null);
      showAlert('✅ PIN Set', 'App lock is now enabled.');
    } else if (pinModal === 'verify-old') {
      const ok = await pinService.verify(pin);
      if (!ok) { showAlert('Incorrect PIN'); return; }
      setPinModal('set');
    } else if (pinModal === 'verify-disable') {
      const ok = await pinService.verify(pin);
      if (!ok) { showAlert('Incorrect PIN'); return; }
      await pinService.disable();
      setPinEnabled(false);
      setPinModal(null);
      showAlert('PIN Disabled', 'App lock has been turned off.');
    }
  };

  const handleSaveTargets = async () => {
    const dt = parseFloat(dailyTarget);
    const mt = parseFloat(monthlyTarget);
    if (isNaN(dt) || isNaN(mt) || dt < 0 || mt < 0) {
      showAlert('Error', 'Please enter valid target amounts.');
      return;
    }
    setTargetLoading(true);
    try {
      await settingsService.updateTargets(dt, mt);
      setTargetSaved(true);
      setTimeout(() => setTargetSaved(false), 2000);
    } catch (e: any) {
      showAlert('Error', e.message || 'Save failed');
    } finally {
      setTargetLoading(false);
    }
  };

  const handleDeleteAccount = () => {
    showAlert(
      'Delete Account',
      'This will request permanent deletion of your account and its data. We will process it within 30 days and confirm by email.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Request Deletion',
          style: 'destructive',
          onPress: async () => {
            const { data } = await supabase.auth.getUser();
            const email = data.user?.email ?? '';
            const subject = encodeURIComponent('Account deletion request');
            const body = encodeURIComponent(`Please delete my Purefect Water Station account.\n\nAccount email: ${email}`);
            try {
              await Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`);
            } catch {
              showAlert('Delete Account', `Please email ${SUPPORT_EMAIL} from ${email || 'your account email'} to request deletion.`);
            }
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>⚙️ Settings</Text>

        {/* Quick navigation cards */}
        <TouchableOpacity style={[styles.navCard, { backgroundColor: '#FFF7E6', borderColor: '#F59E0B40' }]} onPress={() => navigation.navigate('Riders')}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.navCardTitle, { color: '#92400E' }]}>🏍️ Rider Management</Text>
            <Text style={[styles.navCardSub, { color: '#B45309' }]}>Add, edit, stats per month</Text>
          </View>
          <Text style={[styles.navCardArrow, { color: '#B45309' }]}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.navCard} onPress={() => navigation.navigate('ContainerSummary')}>
          <View style={{ flex: 1 }}>
            <Text style={styles.navCardTitle}>🪣 Container Management</Text>
            <Text style={styles.navCardSub}>Sizes, prices, and stock by size</Text>
          </View>
          <Text style={styles.navCardArrow}>›</Text>
        </TouchableOpacity>

        {/* Staff Management */}
        {isOwner && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>👤 Staff Management</Text>
            <Text style={styles.sectionNote}>Accounts that can log in to this store.</Text>

            {staffLoading ? (
              <ActivityIndicator color={COLORS.primary} style={{ marginBottom: 12 }} />
            ) : staffError ? (
              <Text style={styles.emptyText}>{staffError}</Text>
            ) : staff.length === 0 ? (
              <Text style={styles.emptyText}>No staff accounts yet.</Text>
            ) : (
              staff.map(m => (
                <View key={m.id} style={styles.staffRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.staffName}>{m.name}</Text>
                    <Text style={styles.staffEmail}>{m.email}</Text>
                  </View>
                  <View style={styles.staffRoleBadge}>
                    <Text style={styles.staffRoleBadgeText}>
                      {m.role === 'store_owner' ? 'Owner' : m.role}
                    </Text>
                  </View>
                </View>
              ))
            )}

            {addStaffOpen ? (
              <View style={styles.staffAddBox}>
                <Text style={styles.inputLabelSm}>Name</Text>
                <TextInput
                  style={styles.staffInput}
                  value={staffName}
                  onChangeText={setStaffName}
                  placeholder="Staff Name"
                  placeholderTextColor={COLORS.textMuted}
                  autoFocus
                />
                <Text style={styles.inputLabelSm}>Email</Text>
                <TextInput
                  style={styles.staffInput}
                  value={staffEmail}
                  onChangeText={setStaffEmail}
                  placeholder="name@example.com"
                  placeholderTextColor={COLORS.textMuted}
                  autoCapitalize="none"
                  keyboardType="email-address"
                />
                <Text style={styles.inputLabelSm}>Temporary Password</Text>
                <TextInput
                  style={styles.staffInput}
                  value={staffPassword}
                  onChangeText={setStaffPassword}
                  placeholder="At least 6 characters"
                  placeholderTextColor={COLORS.textMuted}
                  secureTextEntry
                />
                <TouchableOpacity style={styles.saveBtn} onPress={handleAddStaff} disabled={addStaffLoading}>
                  {addStaffLoading ? <ActivityIndicator color="#fff" /> : (
                    <Text style={styles.saveBtnText}>Add Staff</Text>
                  )}
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.staffCancelBtn}
                  onPress={() => { setAddStaffOpen(false); setStaffName(''); setStaffEmail(''); setStaffPassword(''); }}
                >
                  <Text style={styles.staffCancelBtnText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity style={styles.saveBtn} onPress={() => setAddStaffOpen(true)}>
                <Text style={styles.saveBtnText}>+ Add Staff</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Unit Price */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Unit Price (PHP / Gallon)</Text>
          <Text style={styles.sectionNote}>Changing prices does not affect existing orders.</Text>

          <View style={styles.priceRow}>
            <View style={styles.priceCard}>
              <Text style={styles.priceLabel}>🏍️ Delivery Price</Text>
              <View style={styles.priceInputRow}>
                <Text style={styles.peso}>₱</Text>
                <TextInput
                  style={styles.priceInput}
                  value={deliveryPrice}
                  onChangeText={setDeliveryPrice}
                  keyboardType="decimal-pad"
                />
              </View>
            </View>
            <View style={styles.priceCard}>
              <Text style={styles.priceLabel}>🚶 Walk-in Price</Text>
              <View style={styles.priceInputRow}>
                <Text style={styles.peso}>₱</Text>
                <TextInput
                  style={styles.priceInput}
                  value={walkinPrice}
                  onChangeText={setWalkinPrice}
                  keyboardType="decimal-pad"
                />
              </View>
            </View>
          </View>

          <Text style={styles.priceLabel}>🏷️ Legacy Delivery Price (optional)</Text>
          <Text style={styles.sectionNote}>
            For existing customers who still pay the old delivery rate. Leave blank to hide the quick-switch button in Orders.
          </Text>
          <View style={[styles.priceCard, { marginBottom: 16 }]}>
            <View style={styles.priceInputRow}>
              <Text style={styles.peso}>₱</Text>
              <TextInput
                style={styles.priceInput}
                value={legacyDeliveryPrice}
                onChangeText={setLegacyDeliveryPrice}
                keyboardType="decimal-pad"
                placeholder="e.g. 25"
                placeholderTextColor={COLORS.textMuted}
              />
            </View>
          </View>

          <TouchableOpacity style={styles.saveBtn} onPress={handleSavePrices} disabled={priceLoading}>
            {priceLoading ? <ActivityIndicator color="#fff" /> : (
              <Text style={styles.saveBtnText}>{saved ? '✅ Saved' : 'Save Prices'}</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* App Lock (PIN) */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🔐 App Lock (PIN)</Text>
          <Text style={styles.sectionNote}>Require a 4-digit PIN to open the app.</Text>

          <View style={styles.pinStatusRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.pinStatusLabel}>
                Status: <Text style={{ color: pinEnabled ? COLORS.primary : COLORS.textMuted, fontWeight: '700' }}>
                  {pinEnabled ? 'Enabled' : 'Disabled'}
                </Text>
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.pinToggleBtn, { backgroundColor: pinEnabled ? '#FCEBEB' : '#E1F5EE' }]}
              onPress={() => handlePinAction(pinEnabled ? 'disable' : 'enable')}
            >
              <Text style={[styles.pinToggleBtnText, { color: pinEnabled ? COLORS.danger : COLORS.primary }]}>
                {pinEnabled ? 'Disable' : 'Enable PIN'}
              </Text>
            </TouchableOpacity>
          </View>

          {pinEnabled && (
            <TouchableOpacity style={styles.changePinBtn} onPress={() => handlePinAction('change')}>
              <Text style={styles.changePinText}>Change PIN</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Sales Targets */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🎯 Sales Targets</Text>
          <Text style={styles.sectionNote}>Set ₱0 to disable a target.</Text>

          <View style={styles.priceRow}>
            <View style={styles.priceCard}>
              <Text style={styles.priceLabel}>Daily Target</Text>
              <View style={styles.priceInputRow}>
                <Text style={styles.peso}>₱</Text>
                <TextInput
                  style={styles.priceInput}
                  value={dailyTarget}
                  onChangeText={setDailyTarget}
                  keyboardType="decimal-pad"
                />
              </View>
            </View>
            <View style={styles.priceCard}>
              <Text style={styles.priceLabel}>Monthly Target</Text>
              <View style={styles.priceInputRow}>
                <Text style={styles.peso}>₱</Text>
                <TextInput
                  style={styles.priceInput}
                  value={monthlyTarget}
                  onChangeText={setMonthlyTarget}
                  keyboardType="decimal-pad"
                />
              </View>
            </View>
          </View>

          <TouchableOpacity style={styles.saveBtn} onPress={handleSaveTargets} disabled={targetLoading}>
            {targetLoading ? <ActivityIndicator color="#fff" /> : (
              <Text style={styles.saveBtnText}>{targetSaved ? '✅ Saved' : 'Save Targets'}</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Notifications */}
        <NotificationSettings />

        {/* Logout */}
        {onLogout && (
          <TouchableOpacity
            style={[styles.saveBtn, { backgroundColor: COLORS.danger, marginBottom: 0 }]}
            onPress={() => {
              showAlert('Logout', 'Are you sure you want to logout?', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Logout', style: 'destructive', onPress: onLogout },
              ]);
            }}
          >
            <Text style={styles.saveBtnText}>Logout</Text>
          </TouchableOpacity>
        )}

        {/* Account & Legal */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account & Legal</Text>
          <TouchableOpacity style={styles.infoRow} onPress={() => Linking.openURL(PRIVACY_URL)}>
            <Text style={styles.infoKey}>Privacy Policy</Text><Text style={styles.infoVal}>›</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.infoRow} onPress={() => Linking.openURL(SUPPORT_URL)}>
            <Text style={styles.infoKey}>Support</Text><Text style={styles.infoVal}>›</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.infoRow} onPress={handleDeleteAccount}>
            <Text style={[styles.infoKey, { color: COLORS.danger }]}>Delete Account</Text><Text style={styles.infoVal}>›</Text>
          </TouchableOpacity>
        </View>

        {/* App Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>App Info</Text>
          <View style={styles.infoRow}><Text style={styles.infoKey}>App Name</Text><Text style={styles.infoVal}>Purefect Water Station</Text></View>
          <View style={styles.infoRow}><Text style={styles.infoKey}>Version</Text><Text style={styles.infoVal}>v{Constants.expoConfig?.version}</Text></View>
          <View style={styles.infoRow}><Text style={styles.infoKey}>Platform</Text><Text style={styles.infoVal}>iOS / Android</Text></View>
        </View>
      </ScrollView>
      </KeyboardAvoidingView>

      {/* PIN flow — full-screen modal */}
      <Modal
        visible={pinModal !== null}
        animationType="slide"
        onRequestClose={() => { setPinModal(null); setPendingPin(''); }}
      >
        {pinModal && (
          <PinLockScreen
            mode={pinModal === 'confirm' ? 'confirm' : pinModal === 'verify-disable' || pinModal === 'verify-old' ? 'verify-old' : 'set'}
            title={
              pinModal === 'set' ? 'Set New PIN'
              : pinModal === 'confirm' ? 'Confirm New PIN'
              : pinModal === 'verify-old' ? 'Enter Current PIN'
              : 'Enter PIN to Disable'
            }
            onSuccess={handlePinFlowSuccess}
            onCancel={() => { setPinModal(null); setPendingPin(''); }}
          />
        )}
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  container: { flex: 1, padding: 16 },
  title: { fontSize: 22, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 20 },
  section: { backgroundColor: COLORS.surface, borderRadius: 14, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: COLORS.border },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 4 },
  sectionNote: { fontSize: 12, color: COLORS.textMuted, marginBottom: 16 },
  priceRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  priceCard: { flex: 1, backgroundColor: COLORS.background, borderRadius: 10, padding: 12 },
  priceLabel: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 8 },
  priceInputRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  peso: { fontSize: 18, fontWeight: '700', color: COLORS.textSecondary },
  priceInput: {
    flex: 1, fontSize: 24, fontWeight: '700', color: COLORS.primary,
    borderBottomWidth: 2, borderBottomColor: COLORS.primary, paddingVertical: 4,
  },
  saveBtn: { backgroundColor: COLORS.primary, borderRadius: 12, padding: 14, alignItems: 'center' },
  saveBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  emptyText: { fontSize: 13, color: COLORS.textMuted, textAlign: 'center', paddingVertical: 12 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COLORS.background },
  infoKey: { fontSize: 13, color: COLORS.textSecondary },
  infoVal: { fontSize: 13, color: COLORS.textPrimary, fontWeight: '500' },
  pinStatusRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  pinStatusLabel: { fontSize: 14, color: COLORS.textSecondary },
  pinToggleBtn: { borderRadius: 8, paddingHorizontal: 14, paddingVertical: 8 },
  pinToggleBtnText: { fontSize: 13, fontWeight: '700' },
  changePinBtn: { borderWidth: 1, borderColor: COLORS.primary, borderRadius: 8, padding: 10, alignItems: 'center' },
  changePinText: { fontSize: 13, color: COLORS.primary, fontWeight: '600' },
  navCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#E1F5EE', borderRadius: 14, padding: 16,
    marginBottom: 12, borderWidth: 1, borderColor: COLORS.primary + '40',
  },
  navCardTitle: { fontSize: 15, fontWeight: '700', color: COLORS.primaryDark },
  navCardSub: { fontSize: 12, color: COLORS.primary, marginTop: 2 },
  navCardArrow: { fontSize: 24, color: COLORS.primary, fontWeight: '700' },
  staffRow: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: COLORS.background,
  },
  staffName: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  staffEmail: { fontSize: 12, color: COLORS.textMuted, marginTop: 1 },
  staffRoleBadge: { backgroundColor: '#E1F5EE', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  staffRoleBadgeText: { fontSize: 11, fontWeight: '700', color: COLORS.primary },
  staffAddBox: { marginTop: 12 },
  inputLabelSm: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 6, marginTop: 10 },
  staffInput: {
    borderWidth: 1, borderColor: COLORS.border, borderRadius: 10,
    padding: 12, fontSize: 14, color: COLORS.textPrimary, backgroundColor: COLORS.background,
  },
  staffCancelBtn: { alignItems: 'center', paddingVertical: 10, marginTop: 4 },
  staffCancelBtnText: { fontSize: 14, color: COLORS.textMuted },
});
