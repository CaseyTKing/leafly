import React, { useMemo } from 'react';
import { View, Text, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Droplets } from 'lucide-react-native';
import { useStyles, useThemeColors, useSettings } from '../static/settingsStore';
import { usePlants } from '../static/plantsStore';
import { getSensors, moistureLevel, formatMoisture } from '../static/sensors';
import { PlantTypeBadge } from '../static/plantBadge';
import { EmptyState } from '../static/emptyState';
import { ScreenFooter } from '../static/screenFooter';
import { AeroBackdrop } from '../static/aeroBackdrop';

const STATUS_LABEL = {
  dry: 'Needs water soon',
  moist: 'Moisture healthy',
  wet: 'Well watered',
};

function MoistureRow({ sensor, format, styles, colors, last }) {
  const level = moistureLevel(sensor.moisture);
  const barColor =
    level === 'dry' ? colors.danger : level === 'wet' ? colors.warn : colors.accent;

  return (
    <View style={[styles.waterRow, last && styles.waterRowLast]}>
      <View style={styles.waterRowTouchable}>
        <PlantTypeBadge type={sensor.type} />
        <View style={styles.waterRowBody}>
          <Text style={styles.waterPlantName}>{sensor.name}</Text>
          <Text style={styles.waterPlantMeta}>{STATUS_LABEL[level]}</Text>
        </View>
      </View>

      <View style={styles.waterMoisture}>
        <View style={styles.waterMoistureTrack}>
          <View
            style={[
              styles.waterMoistureFill,
              { width: `${sensor.moisture}%`, backgroundColor: barColor },
            ]}
          />
        </View>
        <Text style={[styles.waterMoisturePct, { color: barColor }]}>
          {formatMoisture(sensor.moisture, format)}
        </Text>
      </View>
    </View>
  );
}

export default function WaterScreen() {
  const styles = useStyles();
  const colors = useThemeColors();
  const { settings } = useSettings();
  const { plants, hydrated } = usePlants();

  // Driest-first, matching the "needs water first" convention on the Dashboard.
  const sensors = useMemo(
    () => [...getSensors(plants)].sort((a, b) => a.moisture - b.moisture),
    [plants]
  );

  const dryCount = sensors.filter(s => moistureLevel(s.moisture) === 'dry').length;

  return (
    <SafeAreaView style={styles.waterScreen} edges={['top']}>
      <AeroBackdrop />
      <ScrollView style={styles.screenScroll} contentContainerStyle={styles.waterContent}>
        <Text style={styles.screenTitle}>Water Levels</Text>

        <View style={styles.dashboardCard}>
          <Text style={styles.dashboardSectionTitle}>
            Soil moisture{dryCount ? ` · ${dryCount} low` : ''}
          </Text>

          {!hydrated ? (
            <ActivityIndicator />
          ) : sensors.length === 0 ? (
            <EmptyState
              icon={Droplets}
              text="Add a plant from My Plants to see its moisture level here"
            />
          ) : (
            sensors.map((sensor, i) => (
              <MoistureRow
                key={sensor.id}
                sensor={sensor}
                format={settings.moistureFormat}
                styles={styles}
                colors={colors}
                last={i === sensors.length - 1}
              />
            ))
          )}

          <Text style={styles.waterDisclaimer}>
            Demo data — no moisture sensors connected yet
          </Text>
        </View>

        <ScreenFooter icon={Droplets} />
      </ScrollView>
    </SafeAreaView>
  );
}
