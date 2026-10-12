import React, { useState } from 'react';
import { View, Text, TextInput , StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useStyles, useTutorial } from '../static/settingsStore';
import { AeroBackdrop } from '../static/aeroBackdrop';
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { auth, db } from '../static/firebase';
import { doc, setDoc } from 'firebase/firestore';



export default function SignupScreen() {
  const navigation = useNavigation();
  const styles = useStyles();
  const { startTutorial } = useTutorial();
  const [email, setEmail] = useState (''); //Stores users data, starts empty hence the ('')
  const [password, setPassword] = useState (''); 
  const [loading, setLoading] = useState (false);

const handleSignUp = async () => {
  console.log('Starting signup...');

  if (!email.trim()) {
    Alert.alert('Error', 'Please enter your email');
    return;
  }

  if (password.length < 6) {
    Alert.alert('Error', 'Password must be at least 6 characters');
    return;
  }

  const cleanEmail = email.trim();
  setLoading(true);

  try {
    console.log('Creating user...');
    const userCredential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
    const user = userCredential.user;
    console.log('User created:', user.uid);

    console.log('Updating profile...');
    await updateProfile(user, {
      displayName: cleanEmail.split('@')[0],
    });
    console.log('Profile updated');

    console.log('Saving to Firestore...');
    // `merge` because the stores start syncing as soon as auth fires (before
    // this line runs) and may already have written `plants` / `settings`.
    // A missing doc is treated as an empty collection, so there's nothing
    // to seed here (see static/useSyncedState.js).
    await setDoc(
      doc(db, 'users', user.uid),
      {
        uid: user.uid,
        email: cleanEmail,
        username: cleanEmail.split('@')[0],
        createdAt: new Date().toISOString(),
      },
      { merge: true }
    );
    console.log('Firestore saved!');

    Alert.alert('Success', 'Account created!');
    startTutorial();
    navigation.reset({ index: 0, routes: [{ name: 'Main' }] });
  } catch (error) {
    console.error('Error:', error.code, error.message);
    let message = 'Something went wrong';
    switch (error.code) {
      case 'auth/email-already-in-use':
        message = 'That email is already registered';
        break;
      case 'auth/invalid-email':
        message = 'Invalid email address';
        break;
      case 'auth/weak-password':
        message = 'Password is too weak';
        break;
      default:
        message = error.message;
    }
    Alert.alert('Sign Up Error', message);
  } finally {
    setLoading(false);
  }
};

  return (
    <View style={styles.container}>
      <AeroBackdrop />
      <Text style={styles.title}>Let's Sign You Up!</Text>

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
        onPress={handleSignUp}
        disabled={loading}
      >
        <Text style={styles.buttonText}>{loading ? 'Creating account...' : 'Sign Up!'}</Text>
      </TouchableOpacity>

      {/* Dev-only: skip auth and jump straight into the app.
          `__DEV__` is false in every release build, so this is stripped
          from anything shipped. */}
      {__DEV__ && (
        <TouchableOpacity
          style={[styles.button, styles.devButton]}
          onPress={() => navigation.reset({ index: 0, routes: [{ name: 'Main' }] })}
        >
          <Text style={styles.buttonText}>Developer: Skip Sign Up</Text>
        </TouchableOpacity>
      )}

    </View>
  );
}