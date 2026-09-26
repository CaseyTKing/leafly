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
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { signOut, deleteUser } from 'firebase/auth';
import { doc, deleteDoc } from 'firebase/firestore';
import { Settings as SettingsIcon, ChevronRight } from 'lucide-react-native';
import { auth, db } from '../static/firebase';
import { userScopeKeys } from '../static/userScope';
import { useSettings, useStyles, useThemeColors, useTutorial } from '../static/settingsStore';
import { ToggleRow, OptionRow } from '../static/settingsControls';
import { ScreenFooter } from '../static/screenFooter';
import { AeroBackdrop } from '../static/aeroBackdrop';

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
  const navigation = useNavigation();
  const styles = useStyles();

  // Settings live in the app-wide store so the theme choice repaints everything.
  const { settings, setSetting: set } = useSettings();
  const { startTutorial } = useTutorial();

  const [openModal, setOpenModal] = useState(null);

  const closeModal = () => setOpenModal(null);

  const goToWelcome = () =>
    (navigation.getParent() ?? navigation).reset({
      index: 0,
      routes: [{ name: 'Welcome' }],
    });

  const handleSignOut = () => {
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: async () => {
          try {
            await signOut(auth);
          } catch (e) {
            // Return to Welcome regardless
          }
          goToWelcome();
        },
      },
    ]);
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete account',
      'This permanently deletes your account, your plants and your settings. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const user = auth.currentUser;
            if (!user) return goToWelcome();
            const { uid } = user;

            // Delete the Firestore doc first, while the auth token is still
            // valid — once deleteUser() resolves we're signed out and the
            // rules on users/{uid} would reject the write.
            try {
              await deleteDoc(doc(db, 'users', uid));
            } catch (e) {
              Alert.alert(
                'Could not delete account',
                'Something went wrong reaching the server. Check your connection and try again.'
              );
              return;
            }

            try {
              await deleteUser(user);
            } catch (e) {
              // The account still exists (and the stores will recreate the
              // doc on the next change) — the user retries after signing in
              // again.
              Alert.alert(
                'Please sign in again',
                'For security, deleting your account requires a recent sign-in. Sign out, log back in, and try again.'
              );
              return;
            }

            // Account is gone — drop this user's on-device cache too.
            await AsyncStorage.multiRemove(userScopeKeys(uid)).catch(() => {});
            goToWelcome();
          },
        },
      ]
    );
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
        <TouchableOpacity
          style={styles.settingsActionButton}
          onPress={() => comingSoon('Change email')}
        >
          <Text style={styles.settingsActionText}>Change email</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.settingsActionButton}
          onPress={() => comingSoon('Change password')}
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
          value={settings.wateringReminders}
          onValueChange={set('wateringReminders')}
        />

        <ToggleRow
          label="Sensor offline / low battery"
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
