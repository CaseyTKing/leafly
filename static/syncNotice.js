import React from 'react';
import { Text } from 'react-native';
import { usePlants } from './plantsStore';
import { useStyles } from './settingsStore';

// One-line banner shown while the cloud copy can't be reached, so an empty
// or out-of-date list on a new phone isn't mistaken for lost plants.
export function SyncNotice() {
  const { syncStatus } = usePlants();
  const styles = useStyles();
  if (syncStatus !== 'offline') return null;
  return (
    <Text style={styles.syncNotice} accessibilityRole="alert">
      {"Can't reach Leafly's servers. Showing what's on this phone; changes will sync when you're back online."}
    </Text>
  );
}
