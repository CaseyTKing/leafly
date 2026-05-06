import React, { useState } from 'react';
import { View, Text, TextInput , StyleSheet, TouchableOpacity, alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { styles } from '../static/styles';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../static/firebase';


export default function LoginScreen() {
  const navigation = useNavigation();
  const [email, setEmail] = useState (''); //Stores users data, starts empty hence the ('')
  const [password, setPassword] = useState (''); 
  const [loading, setLoading] = useState (false);

  const handleLogin = async () => {
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      navigation.navigate('Home');
    } catch (error) {
      let message = 'Something went wrong';
      switch (error.code) {
        case 'auth/user-not-found':
          message = 'User not found';
          break;
        case 'auth/wrong-password':
          message = 'Incorrect password';
          break;
        case 'auth/invalid-email':
          message = 'Invalid email address';
          break;
          default: message = error.message;
      }
      Alert.alert('Login Error', message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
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
        style={styles.button} 
        onPress={handleLogin}
      >
        <Text style={styles.buttonText}>Log In!</Text>
      </TouchableOpacity>

    </View>
  );
}