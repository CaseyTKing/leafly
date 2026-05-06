import React, { useState } from 'react';
import { View, Text, TextInput , StyleSheet, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { styles } from '../static/styles';

export default function LoginScreen() {
  const navigation = useNavigation();
  const [email, setEmail] = useState (''); //Stores users data, starts empty hence the ('')
  const [password, setPassword] = useState (''); 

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
        onPress={() => navigation.navigate('Home')}
      >
        <Text style={styles.buttonText}>Log In!</Text>
      </TouchableOpacity>

    </View>
  );
}