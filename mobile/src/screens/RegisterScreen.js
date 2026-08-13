import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';

import { useAuth } from '../context/AuthContext';

export default function RegisterScreen({ navigation }) {
  const { register } = useAuth();

  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleRegister() {
    if (!username || !displayName || !password) {
      Alert.alert('Blaze Messenger', 'Complete all fields.');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Blaze Messenger', 'Password must contain at least 6 characters.');
      return;
    }

    try {
      setBusy(true);

      await register({
        username: username.trim(),
        displayName: displayName.trim(),
        password
      });
    } catch (error) {
      Alert.alert(
        'Registration failed',
        error.response?.data?.message || 'Unable to create account.'
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View>
        <Text style={styles.logo}>BLAZE</Text>
        <Text style={styles.title}>Create account</Text>

        <TextInput
          style={styles.input}
          placeholder="Display name"
          placeholderTextColor="#888"
          value={displayName}
          onChangeText={setDisplayName}
        />

        <TextInput
          style={styles.input}
          placeholder="Username"
          placeholderTextColor="#888"
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
        />

        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor="#888"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        <TouchableOpacity
          style={styles.button}
          onPress={handleRegister}
          disabled={busy}
        >
          <Text style={styles.buttonText}>
            {busy ? 'CREATING...' : 'CREATE ACCOUNT'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.back}>Already have an account? Login</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#080b10'
  },
  logo: {
    color: '#00e676',
    fontSize: 38,
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: 4
  },
  title: {
    color: '#fff',
    fontSize: 25,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 30
  },
  input: {
    backgroundColor: '#151a22',
    color: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 14,
    fontSize: 16
  },
  button: {
    backgroundColor: '#00a884',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center'
  },
  buttonText: {
    color: '#fff',
    fontWeight: '800'
  },
  back: {
    color: '#00e676',
    textAlign: 'center',
    marginTop: 25
  }
});
