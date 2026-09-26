import React, { useState } from 'react';
import { View, Text, TextInput , StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useStyles } from '../static/settingsStore';
import { AeroBackdrop } from '../static/aeroBackdrop';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../static/firebase';


export default function LoginScreen() {
  const navigation = useNavigation();
  const styles = useStyles();
  const [email, setEmail] = useState (''); //Stores users data, starts empty hence the ('')
  const [password, setPassword] = useState (''); 
  const [loading, setLoading] = useState (false);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      Alert.alert('Login Error', 'Please enter both your email and password');
      return;
    }

    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      navigation.reset({ index: 0, routes: [{ name: 'Main' }] });
    } catch (error) {
      let message = 'Something went wrong';
      switch (error.code) {
        case 'auth/user-not-found':
          message = 'User not found';
          break;
        case 'auth/wrong-password':
        case 'auth/invalid-credential':
          message = 'Incorrect email or password';
          break;
        case 'auth/invalid-email':
          message = 'Invalid email address';
          break;
        case 'auth/too-many-requests':
          message = 'Too many attempts. Please try again later';
          break;
        default:
          message = error.message;
      }
      Alert.alert('Login Error', message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <AeroBackdrop />
      <Text style={styles.title}>Let's log you in!</Text>

    <TextInput
        style={styles.input}
        placeholder='example@Leafly.com'
        keyboardType='email-address' //provides better keyboard layout
        autoCapitalize='none'
        autoCorrect={false}
        value={email} //Stores what the user inputs
        onChangeText={setEmail}
    />

    <TextInput
        style={styles.input}
        placeholder='Password'
        secureTextEntry //Hides password
        autoCapitalize='none'
        autoCorrect={false}
        value={password}
        onChangeText={setPassword}
    />

      <TouchableOpacity
        style={[styles.button, loading && styles.buttonDisabled]}
        onPress={handleLogin}
        disabled={loading}
      >
        <Text style={styles.buttonText}>{loading ? 'Logging in...' : 'Log In!'}</Text>
      </TouchableOpacity>

      {/* Dev-only: skip auth and jump straight into the app.
          `__DEV__` is false in every release build, so this is stripped
          from anything shipped. */}
      {__DEV__ && (
        <TouchableOpacity
          style={[styles.button, styles.devButton]}
          onPress={() => navigation.reset({ index: 0, routes: [{ name: 'Main' }] })}
        >
          <Text style={styles.buttonText}>Developer: Skip Login</Text>
        </TouchableOpacity>
      )}

    </View>
  );
}