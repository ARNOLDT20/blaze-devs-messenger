import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';

import { useAuth } from '../context/AuthContext';

export default function ProfileScreen({ navigation }) {
  const { user } = useAuth();

  return (
    <View style={styles.container}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>
          {(user?.displayName || user?.username || '?')
            .charAt(0)
            .toUpperCase()}
        </Text>
      </View>

      <Text style={styles.name}>
        {user?.displayName || user?.username}
      </Text>

      <Text style={styles.username}>
        @{user?.username}
      </Text>

      <View style={styles.card}>
        <Text style={styles.label}>PHONE</Text>
        <Text style={styles.value}>{user?.phone || 'Not set'}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>ABOUT</Text>
        <Text style={styles.value}>
          {user?.about || 'Hey there! I am using Blaze Messenger.'}
        </Text>
      </View>

      <TouchableOpacity
        style={styles.button}
        onPress={() => navigation.navigate('Settings')}
      >
        <Text style={styles.buttonText}>Settings</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#080b10',
    alignItems: 'center',
    padding: 25
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#00a884',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20
  },
  avatarText: {
    color: '#fff',
    fontSize: 40,
    fontWeight: '800'
  },
  name: {
    color: '#fff',
    fontSize: 25,
    fontWeight: '800',
    marginTop: 15
  },
  username: {
    color: '#00e676',
    marginTop: 4
  },
  card: {
    width: '100%',
    backgroundColor: '#151a22',
    padding: 17,
    borderRadius: 12,
    marginTop: 15
  },
  label: {
    color: '#777',
    fontSize: 11,
    fontWeight: '700'
  },
  value: {
    color: '#fff',
    fontSize: 16,
    marginTop: 5
  },
  button: {
    backgroundColor: '#00a884',
    padding: 15,
    borderRadius: 12,
    width: '100%',
    alignItems: 'center',
    marginTop: 20
  },
  buttonText: {
    color: '#fff',
    fontWeight: '800'
  }
});
