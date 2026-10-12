import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useStyles } from './settingsStore';

// Shown instead of weather when we have neither location permission nor a
// town/postcode in Settings. The OS permission prompt only appears after
// the user taps the button, so they know why it's being asked.
export function LocationPrompt({ onUseLocation }) {
  const styles = useStyles();
  return (
    <View>
      <Text style={styles.dashboardEmpty}>
        Set your location to see local weather. Tap below, or add a town or
        postcode in Settings → Preferences.
      </Text>
      <TouchableOpacity
        style={[styles.waterButton, styles.locationPromptButton]}
        onPress={onUseLocation}
        accessibilityRole="button"
      >
        <Text style={styles.waterButtonText}>Use my location</Text>
      </TouchableOpacity>
    </View>
  );
}
