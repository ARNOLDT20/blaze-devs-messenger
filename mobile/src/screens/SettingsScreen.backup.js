import React from 'react';
import {
  StyleSheet,
  Text,
  View
} from 'react-native';

export default function SettingsScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Settings</Text>

      <View style={styles.item}>
        <Text style={styles.itemTitle}>Privacy</Text>
        <Text style={styles.itemText}>
          Control who can contact you.
        </Text>
      </View>

      <View style={styles.item}>
        <Text style={styles.itemTitle}>Notifications</Text>
        <Text style={styles.itemText}>
          Message and call notification settings.
        </Text>
      </View>

      <View style={styles.item}>
        <Text style={styles.itemTitle}>About Blaze Messenger</Text>
        <Text style={styles.itemText}>
          Blaze Devs Messenger • MVP
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#080b10',
    padding: 20
  },
  title: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 20
  },
  item: {
    backgroundColor: '#151a22',
    padding: 17,
    borderRadius: 12,
    marginBottom: 12
  },
  itemTitle: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700'
  },
  itemText: {
    color: '#777',
    marginTop: 5
  }
});
