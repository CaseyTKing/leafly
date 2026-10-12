import React, { useState } from 'react';
import { View, Text, TextInput , StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useStyles } from '../static/settingsStore';
import { useAuth } from '../static/authStore';
import { AeroBackdrop } from '../static/aeroBackdrop';
import { signInWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../static/firebase';


export default function LoginScreen() {
  const styles = useStyles();
  const { enterAsDevGuest } = useAuth();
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
      // The navigator switches to the app when auth state changes (App.js).
      await signInWithEmailAndPassword(auth, email.trim(), password);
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

  // Same wording whether or not the account exists, so the form can't be
  // used to find out which emails are registered.
  const handleForgotPassword = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      Alert.alert('Reset password', 'Enter your email above, then tap "Forgot password?" again.');
      return;
    }
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
    } catch (error) {
      if (error.code === 'auth/invalid-email') {
        Alert.alert('Reset password', 'That email address doesn’t look right.');
        return;
      }
      if (error.code === 'auth/network-request-failed') {
        Alert.alert('Reset password', 'Couldn’t reach the server. Check your connection and try again.');
        return;
      }
      // user-not-found etc. fall through to the neutral message
    }
    Alert.alert(
      'Check your email',
      `If an account exists for ${cleanEmail}, we've sent a link to reset its password.`
    );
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

      <TouchableOpacity style={styles.textLink} onPress={handleForgotPassword} accessibilityRole="button">
        <Text style={styles.textLinkText}>Forgot password?</Text>
      </TouchableOpacity>

      {/* Dev-only: skip auth and jump straight into the app.
          `__DEV__` is false in every release build, so this is stripped
          from anything shipped. */}
      {__DEV__ && (
        <TouchableOpacity
          style={[styles.button, styles.devButton]}
          onPress={enterAsDevGuest}
        >
          <Text style={styles.buttonText}>Developer: Skip Login</Text>
        </TouchableOpacity>
      )}

    </View>
  );
}