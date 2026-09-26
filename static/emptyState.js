import React from 'react';
import { View, Text } from 'react-native';
import { useStyles, useThemeColors } from './settingsStore';

// A small decorated "nothing here yet" block — a Lucide icon on a soft tinted
// circle plus a message — used wherever a list/card has no content, so
// those spots read as a deliberate, friendly state rather than blank space.
export function EmptyState({ icon: Icon, text }) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <View style={styles.emptyState}>
      <View style={[styles.emptyStateIcon, { backgroundColor: `${colors.accent}1f` }]}>
        {Icon ? <Icon size={26} color={colors.accent} strokeWidth={2} /> : null}
      </View>
      <Text style={styles.emptyStateText}>{text}</Text>
    </View>
  );
}
