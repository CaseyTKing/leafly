import React from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { useStyles } from '../static/settingsStore';
import { useWeather } from '../static/useWeather';
import { AeroBackdrop } from '../static/aeroBackdrop';
import { LocationPrompt } from '../static/locationPrompt';

export default function WeatherScreen() {
  const styles = useStyles();
  const { weather, needsLocation, loading, error, requestLocation } = useWeather();

  if (loading) {
    return (
      <View style={styles.container}>
        <AeroBackdrop />
        <ActivityIndicator size="large" />
        <Text style={styles.label}>Loading Weather...</Text>
      </View>
    );
  }

  const current = weather?.current;

  if (needsLocation) {
    return (
      <View style={styles.container}>
        <AeroBackdrop />
        <LocationPrompt onUseLocation={requestLocation} />
      </View>
    );
  }

  if (error || !current) {
    return (
      <View style={styles.container}>
        <AeroBackdrop />
        <Text style={styles.weather}>Weather unavailable</Text>
        <Text style={styles.noDataText}>Check your connection and try again.</Text>
      </View>
    );
  }

  return (
    <View style={styles.grid}>
      <AeroBackdrop />
      <View style={styles.box}>
        <Text style={styles.label}>Temp</Text>
        <Text style={styles.weather}>{current.temperature_2m}°C</Text>
      </View>

      <View style={styles.box}>
        <Text style={styles.label}>Humidity</Text>
        <Text style={styles.weather}>{current.relative_humidity_2m}%</Text>
      </View>

      <View style={styles.box}>
        <Text style={styles.label}>Rain</Text>
        <Text style={styles.weather}>{current.precipitation} mm</Text>
      </View>

      <View style={styles.box}>
        <Text style={styles.label}>Wind</Text>
        <Text style={styles.weather}>{current.wind_speed_10m} m/s</Text>
      </View>
    </View>
  );
}
