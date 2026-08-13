import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';

import api from '../services/api';

export default function ContactsScreen({ navigation }) {
  const [q, setQ] = useState('');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const timer = setTimeout(searchUsers, 350);
    return () => clearTimeout(timer);
  }, [q]);

  async function searchUsers() {
    if (q.trim().length < 2) {
      setUsers([]);
      return;
    }

    try {
      setLoading(true);

      const response = await api.get(
        `/api/chats/users/search?q=${encodeURIComponent(q.trim())}`
      );

      setUsers(response.data?.users || []);
    } catch (error) {
      console.log(
        'CONTACT SEARCH ERROR:',
        error.response?.data || error.message
      );
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }

  async function openUser(user) {
    try {
      const response = await api.post('/api/chats/private', {
        userId: user.id
      });

      if (!response.data?.success) {
        throw new Error(response.data?.message || 'Could not create chat');
      }

      navigation.navigate('Chat', {
        chatId: response.data.chatId,
        user
      });
    } catch (error) {
      console.log(
        'CREATE CHAT ERROR:',
        error.response?.data || error.message
      );
    }
  }

  function renderUser({ item }) {
    const name = item.displayName || item.username || 'User';

    return (
      <TouchableOpacity
        style={styles.user}
        onPress={() => openUser(item)}
        activeOpacity={0.75}
      >
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {name.charAt(0).toUpperCase()}
          </Text>

          {item.isOnline && <View style={styles.online} />}
        </View>

        <View style={styles.info}>
          <Text style={styles.name}>{name}</Text>
          <Text style={styles.username}>@{item.username}</Text>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>New Chat</Text>
      </View>

      <View style={styles.search}>
        <Text style={styles.icon}>🔍</Text>

        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Search username or name..."
          placeholderTextColor="#777"
          autoFocus
          style={styles.input}
        />
      </View>

      {loading && (
        <ActivityIndicator
          style={styles.loader}
          size="small"
        />
      )}

      <FlatList
        data={users}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderUser}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          !loading && q.length >= 2 ? (
            <View style={styles.empty}>
              <Text style={styles.emptyIcon}>👤</Text>
              <Text style={styles.emptyTitle}>
                No users found
              </Text>
              <Text style={styles.emptyText}>
                Try another username or name.
              </Text>
            </View>
          ) : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#080b10'
  },

  header: {
    padding: 20
  },

  title: {
    color: '#00e676',
    fontSize: 26,
    fontWeight: '800'
  },

  search: {
    height: 50,
    marginHorizontal: 15,
    marginBottom: 10,
    borderRadius: 14,
    backgroundColor: '#11161d',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14
  },

  icon: {
    marginRight: 8
  },

  input: {
    flex: 1,
    color: '#fff',
    fontSize: 15
  },

  loader: {
    marginTop: 10
  },

  user: {
    minHeight: 72,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center'
  },

  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#17251d',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative'
  },

  avatarText: {
    color: '#00e676',
    fontSize: 19,
    fontWeight: '800'
  },

  online: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 13,
    height: 13,
    borderRadius: 7,
    backgroundColor: '#00e676',
    borderWidth: 2,
    borderColor: '#080b10'
  },

  info: {
    marginLeft: 13
  },

  name: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700'
  },

  username: {
    color: '#777e88',
    marginTop: 3
  },

  empty: {
    alignItems: 'center',
    marginTop: 80,
    paddingHorizontal: 30
  },

  emptyIcon: {
    fontSize: 45
  },

  emptyTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    marginTop: 10
  },

  emptyText: {
    color: '#777e88',
    marginTop: 6
  }
});
