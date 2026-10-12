import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Leaf, RadioTower, Zap, Sparkles } from 'lucide-react-native';
import { useStyles, useThemeColors, useSettings } from '../static/settingsStore';
import { usePlants } from '../static/plantsStore';
import { useWeather, formatTemperature } from '../static/useWeather';
import { sortByThirst, splitForDashboard } from '../static/watering';
import { PlantTypeBadge } from '../static/plantBadge';
import { EmptyState } from '../static/emptyState';
import { ScreenFooter } from '../static/screenFooter';
import { AeroBackdrop } from '../static/aeroBackdrop';
import { PlantAssistantModal } from '../static/plantAssistant';
import { getSensors, batteryLevel } from '../static/sensors';
import { SyncNotice } from '../static/syncNotice';
import { LocationPrompt } from '../static/locationPrompt';
import { filterByIndoor } from '../static/plantGroups';
import { useToday } from '../static/useToday';

const WEEKDAYS = [
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function formatToday(d = new Date()) {
  return `${WEEKDAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

function WeatherStat({ value, label }) {
  const styles = useStyles();
  return (
    <View style={styles.dashboardWeatherStat}>
      <Text style={styles.dashboardWeatherValue}>{value}</Text>
      <Text style={styles.dashboardWeatherLabel}>{label}</Text>
    </View>
  );
}

function WeatherCard({ onPress }) {
  const styles = useStyles();
  const { settings } = useSettings();
  const { weather, place, needsLocation, loading, error, requestLocation } = useWeather();
  const current = weather?.current;

  return (
    <TouchableOpacity style={styles.dashboardCard} activeOpacity={0.7} onPress={onPress}>
      <Text style={styles.dashboardSectionTitle}>
        Weather{place ? ` · ${place.label}` : ''}
      </Text>

      {loading ? (
        <ActivityIndicator />
      ) : needsLocation ? (
        <LocationPrompt onUseLocation={requestLocation} />
      ) : error || !current ? (
        <Text style={styles.dashboardEmpty}>Weather unavailable right now</Text>
      ) : (
        <View style={styles.dashboardWeatherRow}>
          <WeatherStat
            value={formatTemperature(current.temperature_2m, settings.tempUnit)}
            label="Temp"
          />
          <WeatherStat value={`${current.relative_humidity_2m}%`} label="Humidity" />
          <WeatherStat value={`${current.precipitation} mm`} label="Rain" />
          <WeatherStat value={`${current.wind_speed_10m} m/s`} label="Wind" />
        </View>
      )}
    </TouchableOpacity>
  );
}

function PlantRow({ plant, status, showWater, onWater, onOpen, last }) {
  const styles = useStyles();
  const urgent = status.state === 'overdue' || status.state === 'today';

  return (
    <View style={[styles.plantRow, last && styles.plantRowLast]}>
      <TouchableOpacity
        style={styles.plantRowTouchable}
        activeOpacity={0.6}
        onPress={() => onOpen(plant)}
      >
        <PlantTypeBadge type={plant.type} />
        <View style={styles.plantRowBody}>
          <Text style={styles.plantRowName}>{plant.name}</Text>
          <Text style={[styles.plantRowStatus, urgent && styles.plantRowStatusOverdue]}>
            {status.label}
          </Text>
        </View>
      </TouchableOpacity>

      {showWater && (
        <TouchableOpacity style={styles.waterButton} onPress={() => onWater(plant.id)}>
          <Text style={styles.waterButtonText}>Water</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

function SensorRow({ sensor, last }) {
  const styles = useStyles();
  const colors = useThemeColors();
  const level = batteryLevel(sensor.battery);
  const barColor =
    level === 'critical' ? colors.danger : level === 'low' ? colors.warn : colors.accent;

  return (
    <View style={[styles.sensorRow, last && styles.sensorRowLast]}>
      <View style={styles.sensorRowBody}>
        <Text style={styles.sensorName}>{sensor.name}</Text>
        <Text style={styles.sensorMeta}>Signal: {sensor.signal}</Text>
      </View>

      <View style={styles.sensorBattery}>
        <View style={styles.sensorBatteryTrack}>
          <View
            style={[
              styles.sensorBatteryFill,
              { width: `${sensor.battery}%`, backgroundColor: barColor },
            ]}
          />
        </View>
        <View style={styles.sensorBatteryPctRow}>
          {sensor.charging ? (
            <Zap size={12} color={barColor} fill={barColor} strokeWidth={2} />
          ) : null}
          <Text style={[styles.sensorBatteryPct, { color: barColor }]}>
            {sensor.battery}%
          </Text>
        </View>
      </View>
    </View>
  );
}

function SensorBatteryCard() {
  const styles = useStyles();
  const { plants, hydrated } = usePlants();
  const sensors = useMemo(() => getSensors(plants), [plants]);
  const lowCount = sensors.filter(s => batteryLevel(s.battery) !== 'ok').length;

  return (
    <View style={styles.dashboardCard}>
      <Text style={styles.dashboardSectionTitle}>
        Sensor batteries{lowCount ? ` · ${lowCount} low` : ''}
      </Text>

      {!hydrated ? (
        <ActivityIndicator />
      ) : sensors.length === 0 ? (
        <EmptyState icon={RadioTower} text="No sensors paired yet" />
      ) : (
        sensors.map((s, i) => (
          <SensorRow key={s.id} sensor={s} last={i === sensors.length - 1} />
        ))
      )}

      <Text style={styles.sensorDisclaimer}>
        Demo data — no moisture sensors connected yet
      </Text>
    </View>
  );
}

export default function DashboardScreen() {
  const navigation = useNavigation();
  const styles = useStyles();
  const colors = useThemeColors();
  const { settings } = useSettings();
  const { plants, waterPlant, hydrated } = usePlants();
  const [assistantOpen, setAssistantOpen] = useState(false);
  // Changes at midnight / on reopening next day, so statuses stay current.
  const today = useToday();
  // Pull-to-refresh refetches the weather (shared cache with WeatherCard,
  // which shows its own spinner while it reloads).
  const { refresh: refreshWeather } = useWeather();

  const { thirsty, upcoming, noSchedule } = useMemo(() => {
    const filtered = filterByIndoor(plants, settings.defaultFilter);

    // The current time, not `today` itself: `today` is when the day was
    // last detected, which can be earlier than a watering done since.
    // (Reading `today` here also makes this recompute when the date changes.)
    const now = new Date(Math.max(today.getTime(), Date.now()));
    const groups = splitForDashboard(sortByThirst(filtered, now));
    return {
      thirsty: orderEntries(groups.thirsty, settings.sortBy),
      upcoming: orderEntries(groups.upcoming, settings.sortBy).slice(0, 3),
      noSchedule: orderEntries(groups.noSchedule, settings.sortBy),
    };
  }, [plants, settings.defaultFilter, settings.sortBy, today]);

  const openDetails = plant => navigation.navigate('Details', { plantId: plant.id });

  return (
    <SafeAreaView style={styles.dashboardScreen} edges={['top']}>
      <AeroBackdrop />
      <ScrollView
        style={styles.screenScroll}
        contentContainerStyle={styles.dashboardContent}
        refreshControl={
          <RefreshControl refreshing={false} onRefresh={refreshWeather} tintColor={colors.accent} />
        }
      >
        <View style={styles.dashboardHeaderRow}>
          <View style={styles.dashboardHeaderText}>
            <Text style={styles.screenTitle}>Dashboard</Text>
            <Text style={styles.dashboardDate}>{formatToday(today)}</Text>
          </View>
          <TouchableOpacity
            style={styles.askAiButton}
            activeOpacity={0.85}
            onPress={() => setAssistantOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Ask Willow, the plant assistant"
          >
            <Sparkles size={16} color={colors.onAccent} strokeWidth={2} />
            <Text style={styles.askAiButtonText}>Ask Willow</Text>
          </TouchableOpacity>
        </View>
        <SyncNotice />

        <WeatherCard onPress={() => navigation.navigate('Weather')} />

        <View style={styles.dashboardCard}>
          <Text style={styles.dashboardSectionTitle}>
            Needs water{thirsty.length ? ` (${thirsty.length})` : ''}
          </Text>

          {!hydrated ? (
            <ActivityIndicator />
          ) : thirsty.length === 0 ? (
            <EmptyState icon={Leaf} text="All your plants are happy" />
          ) : (
            thirsty.map((entry, i) => (
              <PlantRow
                key={entry.plant.id}
                plant={entry.plant}
                status={entry.status}
                showWater
                onWater={waterPlant}
                onOpen={openDetails}
                last={i === thirsty.length - 1}
              />
            ))
          )}
        </View>

        {upcoming.length > 0 && (
          <View style={styles.dashboardCard}>
            <Text style={styles.dashboardSectionTitle}>Coming up</Text>
            {upcoming.map((entry, i) => (
              <PlantRow
                key={entry.plant.id}
                plant={entry.plant}
                status={entry.status}
                onOpen={openDetails}
                last={i === upcoming.length - 1}
              />
            ))}
          </View>
        )}

        {/* Species with no known watering interval: listed so they aren't
            lost, but never in "Needs water" since we can't say when. */}
        {noSchedule.length > 0 && (
          <View style={styles.dashboardCard}>
            <Text style={styles.dashboardSectionTitle}>No watering schedule</Text>
            {noSchedule.map((entry, i) => (
              <PlantRow
                key={entry.plant.id}
                plant={entry.plant}
                status={entry.status}
                onOpen={openDetails}
                last={i === noSchedule.length - 1}
              />
            ))}
          </View>
        )}

        <SensorBatteryCard />

        <ScreenFooter />
      </ScrollView>

      <PlantAssistantModal
        visible={assistantOpen}
        onClose={() => setAssistantOpen(false)}
      />
    </SafeAreaView>
  );
}

function orderEntries(entries, sortBy) {
  if (sortBy === 'name') {
    return [...entries].sort((a, b) => (a.plant.name ?? '').localeCompare(b.plant.name ?? ''));
  }
  if (sortBy === 'recent') {
    return [...entries].sort(
      (a, b) => new Date(b.plant.lastWateredAt ?? 0) - new Date(a.plant.lastWateredAt ?? 0)
    );
  }
  // 'needsWater' (default): already thirstiest-first from sortByThirst
  return entries;
}
