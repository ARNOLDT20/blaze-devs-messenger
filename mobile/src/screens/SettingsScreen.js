import React from 'react';
import {
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';

import { useAuth } from '../context/AuthContext';

export default function SettingsScreen({ navigation }) {
  const { logout } = useAuth();

  function handleLogout() {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            try {
              await logout();
            } catch (error) {
              console.log('LOGOUT ERROR:', error);
            }
          }
        }
      ]
    );
  }

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.row}>
        <Text style={styles.icon}>🔔</Text>
        <View>
          <Text style={styles.title}>Notifications</Text>
          <Text style={styles.subtitle}>
            Message notifications
          </Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity style={styles.row}>
        <Text style={styles.icon}>🔒</Text>
        <View>
          <Text style={styles.title}>Privacy</Text>
          <Text style={styles.subtitle}>
            Last seen and online status
          </Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity style={styles.row}>
        <Text style={styles.icon}>ℹ️</Text>
        <View>
          <Text style={styles.title}>About</Text>
          <Text style={styles.subtitle}>
            Blaze Devs Messenger
          </Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.logout}
        onPress={handleLogout}
      >
        <Text style={styles.logoutText}>Log out</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#080b10',
    padding: 15
  },
  row: {
    minHeight: 70,
    backgroundColor: '#11161d',
    borderRadius: 14,
    marginBottom: 10,
    paddingHorizontal: 17,
    flexDirection: 'row',
    alignItems: 'center'
  },
  icon: {
    fontSize: 22,
    marginRight: 15
  },
  title: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600'
  },
  subtitle: {
    color: '#777e88',
    fontSize: 12,
    marginTop: 4
  },
  logout: {
    marginTop: 25,
    padding: 16,
    borderRadius: 14,
    backgroundColor: '#251316',
    alignItems: 'center'
  },
  logoutText: {
    color: '#ff5964',
    fontSize: 16,
    fontWeight: '700'
  }
});
