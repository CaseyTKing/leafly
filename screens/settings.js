import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  ScrollView,
  TextInput,
  Linking,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { signOut, sendPasswordResetEmail } from 'firebase/auth';
import { Settings as SettingsIcon, ChevronRight } from 'lucide-react-native';
import { auth } from '../static/firebase';
import { useAuth } from '../static/authStore';
import { deleteAccount } from '../static/deleteAccount';
import { usePlants } from '../static/plantsStore';
import { useReminderToggle } from '../static/useReminderToggle';
import { useSettings, useStyles, useThemeColors, useTutorial } from '../static/settingsStore';
import { ToggleRow, OptionRow } from '../static/settingsControls';
import { ScreenFooter } from '../static/screenFooter';
import { AeroBackdrop } from '../static/aeroBackdrop';

const SIGN_OUT_FLUSH_TIMEOUT_MS = 4000;

/* ---------- Small reusable pieces ---------- */

function SettingsRow({ label, subtitle, onPress, last }) {
  const styles = useStyles();
  const colors = useThemeColors();
  return (
    <TouchableOpacity
      style={[styles.settingsRow, !last && styles.settingsRowDivider]}
      onPress={onPress}
      activeOpacity={0.6}
    >
      <View style={styles.settingsRowBody}>
        <Text style={styles.settingsRowLabel}>{label}</Text>
        {subtitle ? <Text style={styles.settingsRowSubtitle}>{subtitle}</Text> : null}
      </View>
      <ChevronRight
        size={20}
        color={colors.textFaint}
        strokeWidth={2}
        style={styles.settingsRowChevron}
      />
    </TouchableOpacity>
  );
}

function SettingsModal({ visible, onClose, title, children }) {
  const styles = useStyles();
  return (
    <Modal animationType="fade" transparent visible={visible} onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>{title}</Text>

          <ScrollView
            style={styles.modalScroll}
            contentContainerStyle={styles.modalScrollContent}
          >
            {children}
          </ScrollView>

          <TouchableOpacity style={styles.modalCloseButton} onPress={onClose}>
            <Text style={styles.buttonText}>Done</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

/* ---------- Screen ---------- */

export default function SettingsScreen() {
  const styles = useStyles();

  // Settings live in the app-wide store so the theme choice repaints everything.
  const { settings, setSetting: set, flush: flushSettings } = useSettings();
  const { flush: flushPlants } = usePlants();
  const reminders = useReminderToggle();
  const { startTutorial } = useTutorial();

  const [openModal, setOpenModal] = useState(null);

  const closeModal = () => {
    setOpenModal(null);
    setConfirmingDelete(false);
  };

  // Signing out / deleting changes auth state and the navigator returns to
  // Welcome by itself (App.js). Only the dev-guest path needs a nudge.
  const { leaveDevGuest } = useAuth();

  const handleSignOut = () => {
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: async () => {
          leaveDevGuest();
          // Push the last few seconds of changes first — once signed out the
          // stores switch user and those debounced writes would be dropped.
          // Capped so a dead connection doesn't block signing out.
          let capTimer;
          await Promise.race([
            Promise.all([flushPlants(), flushSettings()]),
            new Promise(resolve => {
              capTimer = setTimeout(resolve, SIGN_OUT_FLUSH_TIMEOUT_MS);
            }),
          ]);
          clearTimeout(capTimer);
          try {
            await signOut(auth);
          } catch {
            // Firebase clears the local session even if the network call fails.
          }
        },
      },
    ]);
  };

  // Deleting needs the password: Firebase only allows it after a recent
  // sign-in, and re-authenticating up front means a failure deletes nothing
  // (see static/deleteAccount.js).
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState(null);
  const [deleting, setDeleting] = useState(false);
  // The password form replaces the Account sheet's buttons rather than
  // opening a second modal (iOS can't present one while another dismisses).
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete account',
      'This permanently deletes your account, your plants and your settings. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Continue',
          style: 'destructive',
          onPress: () => {
            if (!auth.currentUser) return leaveDevGuest();
            setDeletePassword('');
            setDeleteError(null);
            setConfirmingDelete(true);
          },
        },
      ]
    );
  };

  const confirmDeleteAccount = async () => {
    const user = auth.currentUser;
    if (!user) return leaveDevGuest();
    setDeleting(true);
    setDeleteError(null);
    const res = await deleteAccount(user, deletePassword);
    setDeleting(false);
    if (res.ok) {
      closeModal();
      return;
    }
    if (res.step === 'reauth') {
      setDeleteError(
        res.code === 'auth/wrong-password' || res.code === 'auth/invalid-credential'
          ? 'That password is incorrect. Nothing was deleted.'
          : 'Could not confirm your password. Check your connection and try again. Nothing was deleted.'
      );
    } else if (res.step === 'data') {
      setDeleteError('Could not reach the server. Check your connection and try again. Nothing was deleted.');
    } else {
      setDeleteError(
        'Your cloud data was removed but the account could not be deleted. Try again; your plants are still on this phone and will re-sync if you keep the account.'
      );
    }
  };

  // Password changes go through Firebase's reset email, which also works
  // for a user who's signed in on a device but has forgotten the password.
  const handleChangePassword = async () => {
    const email = auth.currentUser?.email;
    if (!email) return comingSoon('Change password');
    try {
      await sendPasswordResetEmail(auth, email);
      Alert.alert('Check your email', `We've sent a link to ${email} to set a new password.`);
    } catch {
      Alert.alert('Change password', 'Couldn’t send the email. Check your connection and try again.');
    }
  };

  const comingSoon = feature =>
    Alert.alert(feature, 'This feature is coming soon.');

  return (
    <SafeAreaView style={styles.settingsScreen} edges={['top']}>
    <AeroBackdrop />
    <ScrollView style={styles.screenScroll} contentContainerStyle={styles.settingsContent}>
      <Text style={styles.screenTitle}>Settings</Text>

      <Text style={styles.settingsGroupHeader}>Account</Text>
      <View style={styles.settingsGroup}>
        <SettingsRow
          label="Account"
          subtitle="Email, password, sign out"
          onPress={() => setOpenModal('account')}
          last
        />
      </View>

      <Text style={styles.settingsGroupHeader}>App</Text>
      <View style={styles.settingsGroup}>
        <SettingsRow
          label="Measurements"
          subtitle="Temperature, moisture, dates"
          onPress={() => setOpenModal('measurements')}
        />
        <SettingsRow
          label="Notifications"
          subtitle="Reminders and alerts"
          onPress={() => setOpenModal('notifications')}
        />
        <SettingsRow
          label="Preferences"
          subtitle="Theme, sorting, location"
          onPress={() => setOpenModal('preferences')}
          last
        />
      </View>

      <Text style={styles.settingsGroupHeader}>About</Text>
      <View style={styles.settingsGroup}>
        <SettingsRow
          label="Tutorial"
          subtitle="Take a guided tour of Leafly"
          onPress={startTutorial}
        />
        <SettingsRow
          label="Support"
          subtitle="Help, contact, legal"
          onPress={() => setOpenModal('support')}
          last
        />
      </View>

      <ScreenFooter icon={SettingsIcon} />

      {/* ---------- ACCOUNT ---------- */}
      <SettingsModal
        visible={openModal === 'account'}
        onClose={closeModal}
        title="Account Settings"
      >
        {confirmingDelete ? (
          <>
            <View style={[styles.settingBlock, styles.settingsActionLast]}>
              <Text style={styles.settingLabel}>Enter your password to delete your account</Text>
              <TextInput
                style={styles.settingsInput}
                placeholder="Password"
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                value={deletePassword}
                onChangeText={setDeletePassword}
                editable={!deleting}
              />
              {deleteError ? <Text style={styles.overdueWarning}>{deleteError}</Text> : null}
            </View>

            <TouchableOpacity
              style={[
                styles.settingsActionButton,
                styles.settingsActionLast,
                styles.dangerAction,
                (deleting || !deletePassword) && styles.buttonDisabled,
              ]}
              onPress={confirmDeleteAccount}
              disabled={deleting || !deletePassword}
            >
              <Text style={[styles.settingsActionText, styles.dangerActionText]}>
                {deleting ? 'Deleting…' : 'Delete my account'}
              </Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <TouchableOpacity
              style={styles.settingsActionButton}
              onPress={() => comingSoon('Change email')}
            >
              <Text style={styles.settingsActionText}>Change email</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.settingsActionButton}
              onPress={handleChangePassword}
            >
              <Text style={styles.settingsActionText}>Change password</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.settingsActionButton} onPress={handleSignOut}>
              <Text style={styles.settingsActionText}>Sign out</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.settingsActionButton, styles.settingsActionLast, styles.dangerAction]}
              onPress={handleDeleteAccount}
            >
              <Text style={[styles.settingsActionText, styles.dangerActionText]}>
                Delete account
              </Text>
            </TouchableOpacity>
          </>
        )}
      </SettingsModal>

      {/* ---------- MEASUREMENTS ---------- */}
      <SettingsModal
        visible={openModal === 'measurements'}
        onClose={closeModal}
        title="Measurement Units"
      >
        <OptionRow
          label="Temperature"
          value={settings.tempUnit}
          onChange={set('tempUnit')}
          options={[
            { label: '°C', value: 'C' },
            { label: '°F', value: 'F' },
          ]}
        />

        <OptionRow
          label="Moisture display"
          value={settings.moistureFormat}
          onChange={set('moistureFormat')}
          options={[
            { label: 'Percent', value: 'percent' },
            { label: 'Dry / Moist / Wet', value: 'band' },
          ]}
        />

        <OptionRow
          label="Date format"
          value={settings.dateFormat}
          onChange={set('dateFormat')}
          options={[
            { label: 'DD/MM/YYYY', value: 'DMY' },
            { label: 'MM/DD/YYYY', value: 'MDY' },
          ]}
        />
      </SettingsModal>

      {/* ---------- NOTIFICATIONS ---------- */}
      <SettingsModal
        visible={openModal === 'notifications'}
        onClose={closeModal}
        title="Notifications"
      >
        <ToggleRow
          label="Watering reminders"
          value={reminders.wateringReminders}
          onValueChange={reminders.setWateringReminders}
        />
        {reminders.blocked ? (
          <TouchableOpacity
            onPress={() => reminders.setWateringReminders(true)}
            style={styles.settingBlock}
            accessibilityRole="button"
          >
            <Text style={styles.overdueWarning}>
              Leafly isn’t allowed to send notifications yet, so reminders can’t be delivered.
              Tap to allow them.
            </Text>
          </TouchableOpacity>
        ) : null}

        <ToggleRow
          label="Sensor offline / low battery (needs a Leafly sensor)"
          value={settings.sensorAlerts}
          onValueChange={set('sensorAlerts')}
        />

        <ToggleRow
          label="Quiet hours (10pm – 8am)"
          value={settings.quietHours}
          onValueChange={set('quietHours')}
        />

        <OptionRow
          label="Reminder style"
          value={settings.notificationStyle}
          onChange={set('notificationStyle')}
          options={[
            { label: 'Per plant', value: 'perPlant' },
            { label: 'Daily digest', value: 'digest' },
          ]}
        />
      </SettingsModal>

      {/* ---------- PREFERENCES ---------- */}
      <SettingsModal
        visible={openModal === 'preferences'}
        onClose={closeModal}
        title="Preferences"
      >
        <OptionRow
          label="Theme"
          value={settings.theme}
          onChange={set('theme')}
          options={[
            { label: 'Light', value: 'light' },
            { label: 'Dark', value: 'dark' },
          ]}
        />

        <OptionRow
          label="Sort plants by"
          value={settings.sortBy}
          onChange={set('sortBy')}
          options={[
            { label: 'Needs water', value: 'needsWater' },
            { label: 'Name', value: 'name' },
            { label: 'Recent', value: 'recent' },
          ]}
        />

        <OptionRow
          label="Default view"
          value={settings.defaultFilter}
          onChange={set('defaultFilter')}
          options={[
            { label: 'All', value: 'all' },
            { label: 'Indoor', value: 'indoor' },
            { label: 'Outdoor', value: 'outdoor' },
          ]}
        />

        <View style={[styles.settingBlock, styles.settingsActionLast]}>
          <Text style={styles.settingLabel}>Location (for hardiness &amp; weather)</Text>
          <TextInput
            style={styles.settingsInput}
            placeholder="e.g. SW1A 1AA"
            value={settings.location}
            onChangeText={set('location')}
            autoCapitalize="characters"
            autoCorrect={false}
          />
        </View>
      </SettingsModal>

      {/* ---------- SUPPORT ---------- */}
      <SettingsModal
        visible={openModal === 'support'}
        onClose={closeModal}
        title="Support"
      >
        <TouchableOpacity
          style={styles.settingsActionButton}
          onPress={() => comingSoon('FAQ / Help')}
        >
          <Text style={styles.settingsActionText}>FAQ / Help</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.settingsActionButton}
          onPress={() => Linking.openURL('mailto:support@example.com')}
        >
          <Text style={styles.settingsActionText}>Contact us</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.settingsActionButton}
          onPress={() => comingSoon('Report a bug')}
        >
          <Text style={styles.settingsActionText}>Report a bug</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.settingsActionButton}
          onPress={() => comingSoon('Privacy policy')}
        >
          <Text style={styles.settingsActionText}>Privacy policy</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.settingsActionButton, styles.settingsActionLast]}
          onPress={() => comingSoon('Terms of service')}
        >
          <Text style={styles.settingsActionText}>Terms of service</Text>
        </TouchableOpacity>

        <Text style={styles.versionText}>Leafly v0.1.0</Text>
      </SettingsModal>
    </ScrollView>
    </SafeAreaView>
  );
}
