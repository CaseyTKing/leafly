import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { styles } from '../static/styles';

export default function HomeScreen() {
  const navigation = useNavigation();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Welcome </Text>


      <TouchableOpacity 
        style={styles.button} 
        onPress={() => navigation.navigate('Weather')}
      >
        <Text style={styles.buttonText}>Weather</Text>
      </TouchableOpacity>
      
      
      <TouchableOpacity 
        style={styles.button} 
        onPress={() => navigation.navigate('MyPlants')}
      >
        <Text style={styles.buttonText}>My Plants</Text>
      </TouchableOpacity>

      <TouchableOpacity 
        style={styles.button} 
        onPress={() => navigation.navigate('Water')}
      >
        <Text style={styles.buttonText}>Water Levels</Text>
      </TouchableOpacity>

      <TouchableOpacity 
        style={styles.button} 
        onPress={() => navigation.navigate('Settings')}
      >
        <Text style={styles.buttonText}>Settings</Text>
      </TouchableOpacity>
    

    </View>
  );
}