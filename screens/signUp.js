import React, { useState } from 'react';
import { View, Text, TextInput , StyleSheet, TouchableOpacity, alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { styles } from '../static/styles';
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { auth, db } from '../static/firebase';
import { doc, setDoc } from 'firebase/firestore';
import HomeScreen from '../screens/home';



export default function SignupScreen() {
  const navigation = useNavigation();
  const [email, setEmail] = useState (''); //Stores users data, starts empty hence the ('')
  const [password, setPassword] = useState (''); 
  const [loading, setLoading] = useState (false);

const handleSignUp = async () => {
  console.log('Starting signup...');
  
  if (password.length < 4) {
    Alert.alert('Error', 'Password must be longer than 4 characters');
    return;
  }

  setLoading(true);

  try {
    console.log('Creating user...');
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    console.log('User created:', user.uid);

    console.log('Updating profile...');
    await updateProfile(user, {
      displayName: email.split('@')[0],
    });
    console.log('Profile updated');

    console.log('💾 Saving to Firestore...');
    await setDoc(doc(db, 'users', user.uid), {
      uid: user.uid,
      email: email,
      username: email.split('@')[0],
      createdAt: new Date().toISOString(),
      plants: [],
    });
    console.log('Firestore saved!');

    Alert.alert('Success', 'Account created!');
    navigation.navigate('Home');
  } catch (error) {
    console.error('Error:', error.code, error.message);
    // ... your switch statement
  } finally {
    setLoading(false);
  }
};

  return (
    <View style={styles.container}>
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

    </View>
  );
}