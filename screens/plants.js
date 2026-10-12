import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Keyboard,
  Modal,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Sprout, Search, MapPin, Plus } from 'lucide-react-native';
import { useStyles, useThemeColors, useSettings } from '../static/settingsStore';
import { canAddPlant, planLimits, getPlan } from '../static/shop';
import { getPlantDetails } from '../static/perenual';
import { usePlantSearch } from '../static/usePlantSearch';
import { buildPlant } from '../static/buildPlant';
import { logError } from '../static/log';
import { cloudErrorMessage } from '../static/cloudCall';
import { getAllPlantTypes } from '../static/plantType';
import { usePlants } from '../static/plantsStore';
import { groupPlantsByLocation, getLocations, UNSORTED } from '../static/plantGroups';
import { PlantTypeBadge } from '../static/plantBadge';
import { EmptyState } from '../static/emptyState';
import { ScreenFooter } from '../static/screenFooter';
import { AeroBackdrop } from '../static/aeroBackdrop';
import { SyncNotice } from '../static/syncNotice';

function PlantRow({ plant, last, onOpen, onMove }) {
  const styles = useStyles();
  const colors = useThemeColors();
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
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.plantMoveButton}
        onPress={() => onMove(plant)}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <MapPin size={16} color={colors.textMuted} strokeWidth={2} />
      </TouchableOpacity>
    </View>
  );
}

// Sheet for filing one plant into a room: tap an existing room, "Unsorted"
// to clear it, or type a new room name.
function LocationPickerModal({ plant, locations, onClose, onPick }) {
  const styles = useStyles();
  const colors = useThemeColors();
  const [text, setText] = useState('');

  // Fresh draft whenever a different plant opens the sheet.
  useEffect(() => {
    setText('');
  }, [plant?.id]);

  const current = (plant?.location ?? '').trim();

  const submitNew = () => {
    const next = text.trim();
    if (next) onPick(next);
  };

  return (
    <Modal animationType="fade" transparent visible={!!plant} onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>
            {plant ? `Move ${plant.name}` : 'Move plant'}
          </Text>

          <ScrollView
            style={styles.modalScroll}
            contentContainerStyle={styles.modalScrollContent}
          >
            <Text style={styles.settingLabel}>Choose a room</Text>
            <View style={styles.optionGroup}>
              {locations.map(loc => {
                const active = loc === current;
                return (
                  <TouchableOpacity
                    key={loc}
                    style={[styles.optionButton, active && styles.optionButtonActive]}
                    onPress={() => onPick(loc)}
                  >
                    <Text style={[styles.optionText, active && styles.optionTextActive]}>
                      {loc}
                    </Text>
                  </TouchableOpacity>
                );
              })}

              <TouchableOpacity
                style={[styles.optionButton, !current && styles.optionButtonActive]}
                onPress={() => onPick(null)}
              >
                <Text style={[styles.optionText, !current && styles.optionTextActive]}>
                  Unsorted
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.locationAddRow}>
              <TextInput
                style={[styles.settingsInput, styles.locationAddInput]}
                placeholder="New room…"
                placeholderTextColor={colors.textMuted}
                value={text}
                onChangeText={setText}
                onSubmitEditing={submitNew}
                returnKeyType="done"
              />
              <TouchableOpacity
                style={[styles.locationAddButton, !text.trim() && styles.buttonDisabled]}
                onPress={submitNew}
                disabled={!text.trim()}
              >
                <Plus size={18} color={colors.onAccent} strokeWidth={2.5} />
              </TouchableOpacity>
            </View>
          </ScrollView>

          <TouchableOpacity style={styles.modalCloseButton} onPress={onClose}>
            <Text style={styles.buttonText}>Done</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

export default function PlantsScreen() {
  const navigation = useNavigation();
  const styles = useStyles();
  const colors = useThemeColors();
  const { plants, addPlant, setPlantLocation } = usePlants();
  const { settings } = useSettings();

  const [query, setQuery] = useState('');
  const { results, loading, error: searchError, clearResults } = usePlantSearch(query);
  const [moving, setMoving] = useState(null); // plant currently being re-homed

  const groups = useMemo(() => groupPlantsByLocation(plants), [plants]);
  const locations = useMemo(() => getLocations(plants), [plants]);
  const onlyUnsorted = groups.length === 1 && groups[0].key === UNSORTED;

  // One add at a time: a second tap while the details request is running
  // would otherwise add a duplicate. The ref blocks taps in the same frame;
  // the state drives the row's spinner.
  const addingRef = useRef(false);
  const [addingId, setAddingId] = useState(null);

  async function handleSelectPlant(item) {
    if (addingRef.current) return;
    if (!canAddPlant(plants, settings.subscriptionPlan)) {
      const { maxPlants } = planLimits(settings.subscriptionPlan);
      Alert.alert(
        'Plant limit reached',
        `The ${getPlan(settings.subscriptionPlan).name} plan tracks up to ${maxPlants} plants. Upgrade to add more.`,
        [
          { text: 'Not now', style: 'cancel' },
          { text: 'See plans', onPress: () => navigation.navigate('Main', { screen: 'Shop' }) },
        ]
      );
      return;
    }
    addingRef.current = true;
    setAddingId(item.id);
    try {
      const details = await getPlantDetails(item.id);
      const newPlant = buildPlant(details, item);

      addPlant(newPlant);
      setQuery('');
      clearResults();
      Keyboard.dismiss();
    } catch (err) {
      logError('addPlant', err);
      Alert.alert(
        "Couldn't add plant",
        cloudErrorMessage(err, "Leafly couldn't load this plant's details. Check your connection and try again.")
      );
    } finally {
      addingRef.current = false;
      setAddingId(null);
    }
  }

  const handlePick = location => {
    if (moving) setPlantLocation(moving.id, location);
    setMoving(null);
  };

  return (
    <SafeAreaView style={styles.plantsScreen} edges={['top']}>
      <AeroBackdrop />
      <ScrollView
        style={styles.screenScroll}
        contentContainerStyle={styles.plantsContent}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.screenTitle}>My Plants</Text>
        <SyncNotice />

        <View style={styles.legendContainer}>
          {getAllPlantTypes().map(t => (
            <View key={t.label} style={styles.legendItem}>
              <t.icon size={14} color={t.color} strokeWidth={2} />
              <Text style={[styles.legendText, { color: t.color }]}>{t.label}</Text>
            </View>
          ))}
        </View>

        {/* Wrap input + dropdown so the dropdown can position relative to it */}
        <View style={[styles.input, styles.plantsSearchInput]}>
          <TextInput
            placeholder="Search to add a plant..."
            placeholderTextColor={colors.textMuted}
            style={{ color: colors.textBody }}
            value={query}
            onChangeText={setQuery}
          />

          {query.length > 0 && (
            <View style={styles.plantsSearchDropdown}>
              {loading && <ActivityIndicator style={{ padding: 14 }} />}

              {/* A plain map, not a FlatList: this sits inside the screen's
                  ScrollView (nested virtualised lists break scrolling), and a
                  search returns at most a few dozen rows. */}
              {!loading &&
                (results.length === 0 ? (
                  <View style={styles.plantsSearchEmptyRow}>
                    <Search size={14} color={colors.textMuted} strokeWidth={2} />
                    <Text style={styles.plantsSearchEmpty}>{searchError ?? 'No results found'}</Text>
                  </View>
                ) : (
                  results.map(item => (
                    <TouchableOpacity
                      key={String(item.id)}
                      style={[styles.plantsSearchRow, addingId != null && addingId !== item.id && styles.buttonDisabled]}
                      onPress={() => handleSelectPlant(item)}
                      disabled={addingId != null}
                    >
                      <PlantTypeBadge type={item.type} />
                      <Text style={styles.plantsSearchRowText}>{item.common_name}</Text>
                      {addingId === item.id && <ActivityIndicator size="small" />}
                    </TouchableOpacity>
                  ))
                ))}
            </View>
          )}
        </View>

        {plants.length === 0 ? (
          <View style={styles.dashboardCard}>
            <Text style={styles.dashboardSectionTitle}>Your plants</Text>
            <EmptyState icon={Sprout} text="Search above to add your first plant" />
          </View>
        ) : (
          groups.map(group => (
            <View key={group.key} style={styles.dashboardCard}>
              <Text style={styles.dashboardSectionTitle}>
                {group.label} ({group.plants.length})
              </Text>

              {onlyUnsorted && (
                <Text style={styles.plantsGroupHint}>
                  Tap the pin on a plant to group it by room.
                </Text>
              )}

              {group.plants.map((plant, i) => (
                <PlantRow
                  key={plant.id}
                  plant={plant}
                  last={i === group.plants.length - 1}
                  onOpen={p => navigation.navigate('Details', { plantId: p.id })}
                  onMove={setMoving}
                />
              ))}
            </View>
          ))
        )}

        <ScreenFooter icon={Sprout} />
      </ScrollView>

      <LocationPickerModal
        plant={moving}
        locations={locations}
        onClose={() => setMoving(null)}
        onPick={handlePick}
      />
    </SafeAreaView>
  );
}
