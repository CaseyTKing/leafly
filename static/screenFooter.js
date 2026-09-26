import React from 'react';
import { View } from 'react-native';
import { Leaf } from 'lucide-react-native';
import { useStyles, useThemeColors } from './settingsStore';

// A quiet brand accent — a small leaf on a soft tinted circle — placed
// after a screen's last card so the trailing blank space below shorter
// lists reads as a deliberate sign-off rather than leftover empty canvas.
// Unlike EmptyState, this always renders; it isn't conditional on a list
// being empty.
export function ScreenFooter({ icon: Icon = Leaf }) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <View style={styles.screenFooter} pointerEvents="none">
      <View style={[styles.screenFooterBadge, { backgroundColor: `${colors.accent}14` }]}>
        <View style={styles.screenFooterIcon}>
          <Icon size={20} color={colors.accent} strokeWidth={2} />
        </View>
      </View>
    </View>
  );
}
