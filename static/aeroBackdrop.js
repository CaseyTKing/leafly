import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useThemeColors } from './settingsStore';

// Purely decorative Frutiger-Aero backdrop: a few oversized, low-opacity
// green discs bleeding well off the screen edges so the translucent glass
// panels have a faint ambient wash to sit over. Absolute-fill layer with
// pointerEvents="none" — never affects layout or intercepts touches. Drop it
// in as the first child of a screen's root, behind the ScrollView.
export function AeroBackdrop() {
  const c = useThemeColors();
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View
        style={[
          s.orb,
          { width: 460, height: 460, top: -300, right: -240, backgroundColor: c.tint },
        ]}
      />
      <View
        style={[
          s.orb,
          { width: 380, height: 380, top: 200, left: -260, backgroundColor: c.tintSoft },
        ]}
      />
      <View
        style={[
          s.orb,
          { width: 560, height: 560, bottom: -400, right: -280, backgroundColor: c.tint },
        ]}
      />
    </View>
  );
}

const s = StyleSheet.create({
  orb: {
    position: 'absolute',
    borderRadius: 999,
  },
});
