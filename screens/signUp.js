import React, { useState } from 'react';
import { View, Text, TextInput , StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useStyles, useTutorial } from '../static/settingsStore';
import { useAuth } from '../static/authStore';
import { AeroBackdrop } from '../static/aeroBackdrop';
import { createUserWithEmailAndPassword, updateProfile, sendEmailVerification } from 'firebase/auth';
import { auth, db } from '../static/firebase';
import { doc, setDoc } from 'firebase/firestore';



const FOLLOW_UP_TIMEOUT_MS = 5000;

export default function SignupScreen() {
  const styles = useStyles();
  const { enterAsDevGuest } = useAuth();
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

  // Only creating the auth user can make sign-up fail. Once it succeeds the
  // account exists and is signed in, so the profile name and user doc are
  // best-effort follow-ups: if they fail (offline, rules) the user still
  // gets into the app rather than being stuck on this screen with an
  // account they can't re-register. The stores create `users/{uid}` on
  // their first sync anyway.
  let user;
  try {
    console.log('Creating user...');
    ({ user } = await createUserWithEmailAndPassword(auth, cleanEmail, password));
    console.log('User created:', user.uid);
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
    setLoading(false);
    return;
  }

  const username = cleanEmail.split('@')[0];
  // Capped: offline, Firestore's setDoc doesn't settle until it reaches the
  // server (it stays queued and is sent later), and the user shouldn't wait.
  let capTimer;
  const cap = new Promise(resolve => {
    capTimer = setTimeout(resolve, FOLLOW_UP_TIMEOUT_MS);
  });
  const followUps = Promise.allSettled([
    updateProfile(user, { displayName: username }),
    // Confirms they own the address (matters for password reset, account
    // deletion and any future billing).
    sendEmailVerification(user),
    // `merge` because the stores start syncing as soon as auth fires (before
    // this line runs) and may already have written `plants` / `settings`.
    // A missing doc is treated as an empty collection, so there's nothing
    // to seed here (see static/useSyncedState.js).
    setDoc(
      doc(db, 'users', user.uid),
      { uid: user.uid, email: cleanEmail, username, createdAt: new Date().toISOString() },
      { merge: true }
    ),
  ]);
  await Promise.race([followUps, cap]);
  clearTimeout(capTimer);

  // The navigator has already switched to the app (auth state changed when
  // the user was created); this screen is on its way out.
  setLoading(false);
  Alert.alert('Success', 'Account created!');
  startTutorial();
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
          onPress={enterAsDevGuest}
        >
          <Text style={styles.buttonText}>Developer: Skip Sign Up</Text>
        </TouchableOpacity>
      )}

    </View>
  );
}