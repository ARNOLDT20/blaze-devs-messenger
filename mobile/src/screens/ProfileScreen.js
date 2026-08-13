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

  const name = user?.displayName || user?.username || 'User';

  return (
    <View style={styles.container}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>
          {name.charAt(0).toUpperCase()}
        </Text>
      </View>

      <Text style={styles.name}>{name}</Text>
      <Text style={styles.username}>
        @{user?.username || 'user'}
      </Text>

      <View style={styles.card}>
        <Text style={styles.label}>Display name</Text>
        <Text style={styles.value}>{name}</Text>

        <Text style={styles.label}>Username</Text>
        <Text style={styles.value}>
          @{user?.username || 'user'}
        </Text>

        {user?.email && (
          <>
            <Text style={styles.label}>Email</Text>
            <Text style={styles.value}>{user.email}</Text>
          </>
        )}
      </View>

      <TouchableOpacity
        style={styles.settings}
        onPress={() => navigation.navigate('Settings')}
      >
        <Text style={styles.settingsText}>⚙️  Settings</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#080b10',
    alignItems: 'center',
    padding: 24
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#17251d',
    borderWidth: 2,
    borderColor: '#00e676',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 25
  },
  avatarText: {
    color: '#00e676',
    fontSize: 40,
    fontWeight: '800'
  },
  name: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '800',
    marginTop: 15
  },
  username: {
    color: '#777e88',
    marginTop: 4
  },
  card: {
    width: '100%',
    backgroundColor: '#11161d',
    borderRadius: 16,
    padding: 18,
    marginTop: 28
  },
  label: {
    color: '#777e88',
    fontSize: 12,
    marginTop: 8
  },
  value: {
    color: '#fff',
    fontSize: 15,
    marginTop: 4,
    marginBottom: 10
  },
  settings: {
    width: '100%',
    backgroundColor: '#11161d',
    borderRadius: 14,
    padding: 17,
    marginTop: 15
  },
  settingsText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600'
  }
});
