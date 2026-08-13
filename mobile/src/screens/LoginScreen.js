import React, { useState } from 'react';
import {
  ActivityIndicator,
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

export default function LoginScreen({ navigation }) {
  const { login } = useAuth();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleLogin() {
    if (!username || !password) {
      Alert.alert('Blaze Messenger', 'Enter username and password.');
      return;
    }

    try {
      setBusy(true);
      await login(username.trim(), password);
    } catch (error) {
      Alert.alert(
        'Login failed',
        error.response?.data?.message || 'Unable to connect to the server.'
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
      <View style={styles.card}>
        <Text style={styles.logo}>BLAZE</Text>
        <Text style={styles.title}>Devs Messenger</Text>
        <Text style={styles.subtitle}>Connect. Chat. Share.</Text>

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
          onPress={handleLogin}
          disabled={busy}
        >
          {busy ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>LOGIN</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate('Register')}>
          <Text style={styles.register}>
            Don't have an account? <Text style={styles.bold}>Register</Text>
          </Text>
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
  card: {
    width: '100%'
  },
  logo: {
    fontSize: 42,
    fontWeight: '900',
    color: '#00e676',
    textAlign: 'center',
    letterSpacing: 4
  },
  title: {
    color: '#fff',
    fontSize: 25,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 4
  },
  subtitle: {
    color: '#89919c',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 35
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
    alignItems: 'center',
    marginTop: 5
  },
  buttonText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 16
  },
  register: {
    color: '#89919c',
    textAlign: 'center',
    marginTop: 25
  },
  bold: {
    color: '#00e676',
    fontWeight: '700'
  }
});
