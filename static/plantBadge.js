import React from 'react';
import { View, StyleSheet } from 'react-native';
import { getPlantTypeInfo } from './plantType';

// A small colored "avatar" for a plant — its type icon on a soft tint of
// that type's legend color — used anywhere a plant is listed (Dashboard,
// Water Levels, My Plants, Details) so the same visual identity follows a
// plant across the app instead of a bare icon + name.

const SIZES = {
  small: { box: 34, icon: 18 },
  large: { box: 60, icon: 30 },
};

// React Native accepts 8-digit hex (#RRGGBBAA); appending an alpha suffix to
// the type's solid legend color gives a soft tinted circle without a second
// color token per type.
function softTint(hex) {
  return `${hex}24`; // ~14% opacity
}

export function PlantTypeBadge({ type, size = 'small' }) {
  const { icon: Icon, color } = getPlantTypeInfo(type);
  const { box, icon: iconSize } = SIZES[size] ?? SIZES.small;

  return (
    <View
      style={[
        styles.badge,
        { width: box, height: box, borderRadius: box / 2, backgroundColor: softTint(color) },
      ]}
    >
      <Icon size={iconSize} color={color} strokeWidth={2} />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
