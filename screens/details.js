import React, { useMemo, useLayoutEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { TriangleAlert, Lock } from 'lucide-react-native';
import { useStyles, useThemeColors, useSettings } from '../static/settingsStore';
import { PlantTypeBadge } from '../static/plantBadge';
import { getPlantTypeInfo } from '../static/plantType';
import { AeroBackdrop } from '../static/aeroBackdrop';
import { ScreenFooter } from '../static/screenFooter';
import { getSensors, moistureLevel, formatMoisture } from '../static/sensors';
import { getWateringStatus } from '../static/watering';
import { getCareHistory, careTrendSummary } from '../static/careHistory';
import { CareHistoryChart } from '../static/careChart';
import { hasCareHistory } from '../static/shop';
import { usePlants } from '../static/plantsStore';
import { formatDate } from '../static/dates';

const TREND_LABEL = { wetter: 'Wetter', drier: 'Drier', steady: 'Steady' };
const MOISTURE_STATUS = {
  dry: 'Needs water soon',
  moist: 'Moisture healthy',
  wet: 'Well watered',
};

const cap = s => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const yesNo = v => (v === null || v === undefined ? 'Unknown' : v ? 'Yes' : 'No');

/* ---------- Small reusable pieces ---------- */

function DetailRow({ label, value, danger, last }) {
  const styles = useStyles();
  return (
    <View style={[styles.detailRow, !last && styles.detailRowDivider]}>
      <Text style={styles.detailRowLabel}>{label}</Text>
      <Text style={[styles.detailRowValue, danger && styles.warningLabel]}>{value}</Text>
    </View>
  );
}

function Chip({ children }) {
  const styles = useStyles();
  return (
    <View style={styles.detailsChip}>
      <Text style={styles.detailsChipText}>{children}</Text>
    </View>
  );
}

function CareStat({ value, label }) {
  const styles = useStyles();
  return (
    <View style={styles.careStat}>
      <Text style={styles.careStatValue}>{value}</Text>
      <Text style={styles.careStatLabel}>{label}</Text>
    </View>
  );
}

function CareLegendItem({ swatch, label }) {
  const styles = useStyles();
  return (
    <View style={styles.careLegendItem}>
      {swatch}
      <Text style={styles.careLegendText}>{label}</Text>
    </View>
  );
}

/* ---------- Cards ---------- */

function MoistureCard({ plant }) {
  const styles = useStyles();
  const colors = useThemeColors();
  const { settings } = useSettings();

  // Deterministic demo reading — same source the Dashboard and Water screen use.
  const sensor = useMemo(() => getSensors([plant])[0], [plant]);
  const level = moistureLevel(sensor.moisture);
  const barColor =
    level === 'dry' ? colors.danger : level === 'wet' ? colors.warn : colors.accent;

  return (
    <View style={styles.dashboardCard}>
      <Text style={styles.dashboardSectionTitle}>Soil moisture</Text>

      <View style={styles.detailsMoistureRow}>
        <Text style={styles.detailsMoistureValue}>
          {formatMoisture(sensor.moisture, settings.moistureFormat)}
        </Text>
        <Text style={styles.detailsMoistureBand}>{MOISTURE_STATUS[level]}</Text>
      </View>

      <View style={styles.waterMoistureTrack}>
        <View
          style={[
            styles.waterMoistureFill,
            { width: `${sensor.moisture}%`, backgroundColor: barColor },
          ]}
        />
      </View>

      <Text style={styles.waterDisclaimer}>
        Demo data — no moisture sensors connected yet
      </Text>
    </View>
  );
}

function WateringCard({ plant }) {
  const styles = useStyles();
  const colors = useThemeColors();
  const { settings } = useSettings();
  const { wateringLabel, wateringIntervalDays, lastWateredAt } = plant;
  const status = getWateringStatus(plant);
  const isOverdue = status.state === 'overdue';
  const lastWatered = formatDate(lastWateredAt, settings.dateFormat);
  const nextDate =
    lastWatered && wateringIntervalDays
      ? (() => {
          const next = new Date(lastWateredAt);
          next.setDate(next.getDate() + wateringIntervalDays);
          return formatDate(next, settings.dateFormat);
        })()
      : null;

  return (
    <View style={styles.dashboardCard}>
      <Text style={styles.dashboardSectionTitle}>Watering</Text>

      <DetailRow label="Frequency" value={wateringLabel ?? 'No data available'} />
      <DetailRow
        label="Typical interval"
        value={wateringIntervalDays ? `Every ${wateringIntervalDays} days` : 'Unknown'}
      />
      <DetailRow label="Last watered" value={lastWatered ?? 'Not yet'} />
      <DetailRow label="Next watering" value={status.label} danger={isOverdue} last={!nextDate} />
      {nextDate ? <DetailRow label="Due on" value={nextDate} danger={isOverdue} last /> : null}

      {isOverdue && (
        <View style={styles.overdueWarningRow}>
          <TriangleAlert size={16} color={colors.danger} strokeWidth={2} />
          <Text style={styles.overdueWarning}>
            This plant is past its expected watering window — it may need attention.
          </Text>
        </View>
      )}
    </View>
  );
}

// "Care history & trends" is a Grove (paid) feature — free users get a
// locked preview that points at the Shop; paid users get the chart.
function CareHistoryCard({ plant }) {
  const styles = useStyles();
  const colors = useThemeColors();
  const navigation = useNavigation();
  const { settings } = useSettings();
  const unlocked = hasCareHistory(settings.subscriptionPlan);

  const history = useMemo(() => getCareHistory(plant), [plant]);

  if (!unlocked) {
    return (
      <View style={styles.dashboardCard}>
        <Text style={styles.dashboardSectionTitle}>Care history &amp; trends</Text>
        <View style={styles.careLockRow}>
          <Lock size={15} color={colors.textMuted} strokeWidth={2} />
          <Text style={styles.careLockText}>
            Part of Grove — upgrade to chart this plant's last two weeks of soil
            moisture and watering.
          </Text>
        </View>
        <TouchableOpacity
          style={styles.careUpgradeButton}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('Main', { screen: 'Shop' })}
        >
          <Text style={styles.careUpgradeButtonText}>See plans</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.dashboardCard}>
      <Text style={styles.dashboardSectionTitle}>Care history &amp; trends</Text>

      <CareHistoryChart points={history.points} />

      <View style={styles.careLegendRow}>
        <CareLegendItem
          swatch={<View style={[styles.careLegendLine, { backgroundColor: colors.accent }]} />}
          label="Soil moisture"
        />
        <CareLegendItem swatch={<View style={styles.careLegendDot} />} label="Watered" />
        <CareLegendItem
          swatch={
            <View
              style={[styles.careLegendLine, styles.careLegendDash, { backgroundColor: colors.danger }]}
            />
          }
          label="Dry threshold"
        />
      </View>

      <View style={styles.careStatRow}>
        <CareStat value={`${history.avgIntervalDays}d`} label="Avg between waterings" />
        <CareStat
          value={history.recommendedIntervalDays ? `${history.recommendedIntervalDays}d` : '—'}
          label="Suggested interval"
        />
        <CareStat value={TREND_LABEL[history.moistureTrend]} label="Moisture trend" />
      </View>

      <Text style={styles.careTrendText}>{careTrendSummary(history)}</Text>
      <Text style={styles.careChartDisclaimer}>
        Demo data — modelled on typical care for this plant, not live sensor readings.
      </Text>
    </View>
  );
}

function FactsCard({ plant }) {
  const styles = useStyles();
  const {
    sunlight,
    cycle,
    hardinessMin,
    hardinessMax,
    edibleFruit,
    poisonousToHumans,
    poisonousToPets,
    pruningMonths,
  } = plant;

  const rows = [
    {
      label: 'Sunlight',
      value: Array.isArray(sunlight) && sunlight.length ? sunlight.join(', ') : 'No data available',
    },
    { label: 'Life cycle', value: cycle ?? 'Unknown' },
    {
      label: 'Hardiness zone',
      value: hardinessMin && hardinessMax ? `${hardinessMin}–${hardinessMax}` : 'Unknown',
    },
    { label: 'Edible fruit', value: yesNo(edibleFruit) },
    { label: 'Toxic to humans', value: yesNo(poisonousToHumans), danger: !!poisonousToHumans },
    { label: 'Toxic to pets', value: yesNo(poisonousToPets), danger: !!poisonousToPets },
  ];
  if (Array.isArray(pruningMonths) && pruningMonths.length) {
    rows.push({ label: 'Pruning months', value: pruningMonths.join(', ') });
  }

  return (
    <View style={styles.dashboardCard}>
      <Text style={styles.dashboardSectionTitle}>Plant facts</Text>
      {rows.map((row, i) => (
        <DetailRow key={row.label} {...row} last={i === rows.length - 1} />
      ))}
    </View>
  );
}

/* ---------- Screen ---------- */

export default function DetailsScreen() {
  const styles = useStyles();
  const route = useRoute();
  const navigation = useNavigation();
  // Only the id travels through navigation; the plant itself comes from the
  // store, so edits made elsewhere (watering, moving, syncing from another
  // device) show up here, and a removed plant isn't shown as a stale copy.
  const { plantId } = route.params ?? {};
  const { plants, removePlant } = usePlants();
  const plant = plants.find(p => p.id === plantId);

  const confirmRemove = () =>
    Alert.alert('Remove plant', `Remove ${plant.name} from your plants? This can't be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          removePlant(plant.id);
          navigation.goBack();
        },
      },
    ]);

  useLayoutEffect(() => {
    navigation.setOptions({ title: plant?.name ?? 'Plant' });
  }, [navigation, plant]);

  if (!plant) {
    return (
      <View style={styles.container}>
        <AeroBackdrop />
        <Text style={styles.title}>Plant not found</Text>
      </View>
    );
  }

  const { name, type, indoor, careLevel, location } = plant;

  return (
    <View style={styles.detailsScreen}>
      <AeroBackdrop />
      <ScrollView style={styles.screenScroll} contentContainerStyle={styles.detailsContent}>
        <View style={styles.detailsHero}>
          <PlantTypeBadge type={type} size="large" />
          <Text style={styles.detailsName}>{name}</Text>
          <View style={styles.detailsChipRow}>
            {location ? <Chip>{location}</Chip> : null}
            {type ? <Chip>{cap(type)}</Chip> : null}
            {indoor === null || indoor === undefined ? null : (
              <Chip>{indoor ? 'Indoor' : 'Outdoor'}</Chip>
            )}
            {careLevel ? <Chip>{cap(careLevel)} care</Chip> : null}
          </View>
        </View>

        <MoistureCard plant={plant} />
        <WateringCard plant={plant} />
        <CareHistoryCard plant={plant} />
        <FactsCard plant={plant} />

        <TouchableOpacity
          style={[styles.settingsActionButton, styles.settingsActionLast, styles.dangerAction, styles.removePlantButton]}
          onPress={confirmRemove}
          accessibilityRole="button"
        >
          <Text style={[styles.settingsActionText, styles.dangerActionText]}>Remove plant</Text>
        </TouchableOpacity>

        <ScreenFooter icon={getPlantTypeInfo(type).icon} />
      </ScrollView>
    </View>
  );
}
