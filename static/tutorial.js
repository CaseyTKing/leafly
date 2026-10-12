import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, Modal, ScrollView } from 'react-native';
import {
  Sprout,
  House,
  Leaf,
  Droplets,
  Thermometer,
  Palette,
  Bell,
  CircleCheck,
  ChevronUp,
  ChevronDown,
} from 'lucide-react-native';
import { useSettings, useStyles, useTutorial } from './settingsStore';
import { useReminderToggle } from './useReminderToggle';
import { ToggleRow, OptionRow } from './settingsControls';

// Global tutorial overlay. Its open/step state lives in SettingsProvider
// (not here) so it can be started from anywhere — e.g. right after signup —
// not just from the Settings screen.

// Steps that carry `controls` render the real setting controls inline, bound
// to live settings state — anything the user changes here saves immediately,
// exactly as it would on the Measurements / Preferences screens.
export const TUTORIAL_STEPS = [
  {
    icon: Sprout,
    title: 'Welcome to Leafly',
    body:
      'Leafly keeps your plants alive by tracking when each one needs water and ' +
      "matching it to the weather. Here's a quick tour — and you can set up your " +
      'measurement units and preferences as we go. Everything you pick is saved.',
  },
  {
    icon: House,
    title: 'Your Home tab',
    body:
      'Home lists the plants that need water first, each with its own "Water" ' +
      'button, plus a live weather summary. Tap any plant to open its full care sheet.',
  },
  {
    icon: Leaf,
    title: 'My Plants',
    body:
      'The My Plants tab is your collection. Search the plant database to add one — ' +
      'Leafly pulls in its watering schedule, sunlight needs and hardiness automatically.',
  },
  {
    icon: Droplets,
    title: 'Water Levels',
    body:
      'The Water Levels tab shows the current soil moisture reported by each plant ' +
      'sensor, so a thirsty plant is obvious at a glance.',
  },
  {
    icon: Thermometer,
    title: 'Measurements',
    body:
      'Leafly can show weather, moisture and dates in your preferred units. ' +
      'Open the options below to set them now, or skip and carry on.',
    controls: [
      {
        type: 'option',
        key: 'tempUnit',
        label: 'Temperature',
        options: [
          { label: '°C', value: 'C' },
          { label: '°F', value: 'F' },
        ],
      },
      {
        type: 'option',
        key: 'moistureFormat',
        label: 'Moisture display',
        options: [
          { label: 'Percent', value: 'percent' },
          { label: 'Dry / Moist / Wet', value: 'band' },
        ],
      },
      {
        type: 'option',
        key: 'dateFormat',
        label: 'Date format',
        options: [
          { label: 'DD/MM/YYYY', value: 'DMY' },
          { label: 'MM/DD/YYYY', value: 'MDY' },
        ],
      },
    ],
  },
  {
    icon: Palette,
    title: 'Preferences',
    body:
      'Theme, plant-list sorting and your default view. Open the options below ' +
      'to adjust them — changes save as you tap.',
    controls: [
      {
        type: 'option',
        key: 'theme',
        label: 'Theme',
        options: [
          { label: 'Light', value: 'light' },
          { label: 'Dark', value: 'dark' },
        ],
      },
      {
        type: 'option',
        key: 'sortBy',
        label: 'Sort plants by',
        options: [
          { label: 'Needs water', value: 'needsWater' },
          { label: 'Name', value: 'name' },
          { label: 'Recent', value: 'recent' },
        ],
      },
      {
        type: 'option',
        key: 'defaultFilter',
        label: 'Default view',
        options: [
          { label: 'All', value: 'all' },
          { label: 'Indoor', value: 'indoor' },
          { label: 'Outdoor', value: 'outdoor' },
        ],
      },
    ],
  },
  {
    icon: Bell,
    title: 'Notifications',
    body:
      'Choose how Leafly reminds you. Open the options below to set reminders, ' +
      'quiet hours and alerts.',
    controls: [
      { type: 'toggle', key: 'wateringReminders', label: 'Watering reminders' },
      { type: 'toggle', key: 'sensorAlerts', label: 'Sensor offline / low battery (needs a Leafly sensor)' },
      { type: 'toggle', key: 'quietHours', label: 'Quiet hours (10pm – 8am)' },
      {
        type: 'option',
        key: 'notificationStyle',
        label: 'Reminder style',
        options: [
          { label: 'Per plant', value: 'perPlant' },
          { label: 'Daily digest', value: 'digest' },
        ],
      },
    ],
  },
  {
    icon: CircleCheck,
    title: "You're all set",
    body:
      'That\'s the tour. Your measurement and preference choices are already saved. ' +
      'You can change any of them again any time from this Settings screen.',
    final: true,
  },
];

export function TutorialOverlay() {
  const styles = useStyles();
  const { settings, colors, setSetting: set } = useSettings();
  const reminders = useReminderToggle();
  const { tutorialStep, setTutorialStep, endTutorial } = useTutorial();

  const visible = tutorialStep !== null;
  const index = tutorialStep ?? 0;
  const data = visible ? TUTORIAL_STEPS[index] : null;

  // Controls stay tucked away by default; collapse again on every step change.
  const [showControls, setShowControls] = useState(false);
  useEffect(() => setShowControls(false), [index]);

  if (!visible || !data) return null;

  const StepIcon = data.icon;
  const isFirst = index === 0;
  const nextStep = () =>
    setTutorialStep(prev => Math.min((prev ?? 0) + 1, TUTORIAL_STEPS.length - 1));
  const prevStep = () => setTutorialStep(prev => Math.max((prev ?? 0) - 1, 0));

  return (
    <Modal animationType="fade" transparent visible={visible} onRequestClose={endTutorial}>
      <View style={styles.modalOverlay}>
        <View style={[styles.tutorialCard, showControls && styles.tutorialCardExpanded]}>
          <View style={styles.tutorialProgressRow}>
            {TUTORIAL_STEPS.map((_, i) => (
              <View
                key={i}
                style={[styles.tutorialDot, i === index && styles.tutorialDotActive]}
              />
            ))}
          </View>

          <ScrollView
            style={[styles.tutorialScroll, showControls && styles.tutorialScrollExpanded]}
            contentContainerStyle={styles.tutorialBody}
          >
            <View style={styles.tutorialIcon}>
              <StepIcon size={38} color={colors.accent} strokeWidth={2} />
            </View>
            <Text style={styles.modalTitle}>{data.title}</Text>
            <Text style={styles.tutorialText}>{data.body}</Text>

            {data.controls ? (
              <View style={styles.tutorialControls}>
                <TouchableOpacity
                  style={styles.tutorialDisclosure}
                  onPress={() => setShowControls(v => !v)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.tutorialDisclosureText}>
                    {showControls
                      ? 'Hide options'
                      : `Change ${data.title.toLowerCase()}`}
                  </Text>
                  {showControls ? (
                    <ChevronUp
                      size={16}
                      color={colors.accent}
                      strokeWidth={2}
                      style={styles.tutorialDisclosureChevron}
                    />
                  ) : (
                    <ChevronDown
                      size={16}
                      color={colors.accent}
                      strokeWidth={2}
                      style={styles.tutorialDisclosureChevron}
                    />
                  )}
                </TouchableOpacity>

                {showControls ? (
                  <View style={styles.tutorialDisclosureBody}>
                    {data.controls.map(ctrl =>
                      ctrl.type === 'toggle' ? (
                        <ToggleRow
                          key={ctrl.key}
                          label={ctrl.label}
                          value={settings[ctrl.key]}
                          onValueChange={
                            // Turning reminders on asks for permission.
                            ctrl.key === 'wateringReminders'
                              ? reminders.setWateringReminders
                              : set(ctrl.key)
                          }
                        />
                      ) : (
                        <OptionRow
                          key={ctrl.key}
                          label={ctrl.label}
                          options={ctrl.options}
                          value={settings[ctrl.key]}
                          onChange={set(ctrl.key)}
                        />
                      )
                    )}
                  </View>
                ) : null}
              </View>
            ) : null}
          </ScrollView>

          {data.final ? (
            <TouchableOpacity style={styles.modalCloseButton} onPress={endTutorial}>
              <Text style={styles.buttonText}>Done</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.tutorialNavRow}>
              <TouchableOpacity
                style={[styles.tutorialNavButton, isFirst && styles.tutorialNavButtonHidden]}
                onPress={prevStep}
                disabled={isFirst}
              >
                <Text style={styles.tutorialNavText}>Back</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.tutorialSkip} onPress={endTutorial}>
                <Text style={styles.tutorialSkipText}>Skip</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.tutorialNavButton, styles.tutorialNavPrimary]}
                onPress={nextStep}
              >
                <Text style={[styles.tutorialNavText, styles.tutorialNavPrimaryText]}>
                  Next
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}
