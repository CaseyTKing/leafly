import React from 'react';
import { View, Text, TouchableOpacity, Switch } from 'react-native';
import { useStyles, useThemeColors } from './settingsStore';

// Shared setting-row controls used by both the Settings screen modals and
// the tutorial's inline controls, so the two stay visually identical.

export function ToggleRow({ label, value, onValueChange }) {
  const styles = useStyles();
  const colors = useThemeColors();
  return (
    <View style={styles.settingRow}>
      <Text style={styles.settingLabel}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ true: colors.accent, false: colors.chip }}
      />
    </View>
  );
}

export function OptionRow({ label, options, value, onChange }) {
  const styles = useStyles();
  return (
    <View style={styles.settingBlock}>
      <Text style={styles.settingLabel}>{label}</Text>
      <View style={styles.optionGroup}>
        {options.map(opt => {
          const active = value === opt.value;
          return (
            <TouchableOpacity
              key={opt.value}
              style={[styles.optionButton, active && styles.optionButtonActive]}
              onPress={() => onChange(opt.value)}
            >
              <Text style={[styles.optionText, active && styles.optionTextActive]}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}
