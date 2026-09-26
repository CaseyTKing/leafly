import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useStyles } from '../static/settingsStore';
import { AeroBackdrop } from '../static/aeroBackdrop';

export default function WelcomeScreen() {
  const navigation = useNavigation();
  const styles = useStyles();

  return (
    <View style={styles.container}>
      <AeroBackdrop />
      <Text style={styles.title}>Welcome to Leafly</Text>
      <Text style={styles.subtitle}>Smart plant care made simple</Text>
      
      <TouchableOpacity 
        style={styles.button} 
        onPress={() => navigation.navigate('Login')}
      >
        <Text style={styles.buttonText}>Log In!</Text>
      </TouchableOpacity>

      <TouchableOpacity 
        style={styles.button} 
        onPress={() => navigation.navigate('Signup')}
      >
        <Text style={styles.buttonText}>Sign Up!</Text>
      </TouchableOpacity>
    </View>
  );
}