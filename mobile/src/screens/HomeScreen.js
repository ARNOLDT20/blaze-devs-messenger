import React, { useCallback, useEffect, useState } from 'react';

import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';

import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function HomeScreen({ navigation }) {
  const { user, logout } = useAuth();

  const [search, setSearch] = useState('');
  const [users, setUsers] = useState([]);
  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadChats = useCallback(async () => {
    try {
      setLoading(true);

      const response = await api.get('/api/chats/list');

      setChats(response.data.chats || []);
    } catch (error) {
      console.log(
        'Chat list error:',
        error.response?.data || error.message
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadChats();

    const unsubscribe = navigation.addListener(
      'focus',
      loadChats
    );

    return unsubscribe;
  }, [navigation, loadChats]);

  async function searchUsers(value) {
    setSearch(value);

    if (!value.trim()) {
      setUsers([]);
      return;
    }

    try {
      setLoading(true);

      const response = await api.get('/api/users/search', {
        params: {
          q: value.trim()
        }
      });

      setUsers(response.data.users || []);
    } catch (error) {
      console.log(
        'Search error:',
        error.response?.data || error.message
      );
    } finally {
      setLoading(false);
    }
  }

  async function openUser(item) {
    try {
      const response = await api.post('/api/chats/private', {
        userId: item.id
      });

      navigation.navigate('Chat', {
        user: item,
        chatId: response.data.chat.id
      });
    } catch (error) {
      console.log(
        'Open chat error:',
        error.response?.data || error.message
      );
    }
  }

  function openChat(item) {
    navigation.navigate('Chat', {
      user: {
        id: item.userId,
        username: item.username,
        displayName: item.displayName,
        avatarUrl: item.avatarUrl,
        isOnline: item.isOnline,
        lastSeen: item.lastSeen
      },
      chatId: item.chatId
    });
  }

  function formatTime(value) {
    if (!value) return '';

    const date = new Date(value);

    return date.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function renderChat({ item }) {
    const name =
      item.displayName ||
      item.username ||
      'Unknown';

    return (
      <TouchableOpacity
        style={styles.chat}
        onPress={() => openChat(item)}
      >
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {name.charAt(0).toUpperCase()}
          </Text>

          {item.isOnline && (
            <View style={styles.onlineDot} />
          )}
        </View>

        <View style={styles.chatInfo}>
          <View style={styles.chatTop}>
            <Text
              style={styles.chatName}
              numberOfLines={1}
            >
              {name}
            </Text>

            <Text style={styles.time}>
              {formatTime(item.lastMessageAt)}
            </Text>
          </View>

          <View style={styles.chatBottom}>
            <Text
              style={styles.lastMessage}
              numberOfLines={1}
            >
              {item.lastMessage ||
                'Start a conversation'}
            </Text>

            {Number(item.unreadCount) > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {item.unreadCount}
                </Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  }

  function renderUser({ item }) {
    const name =
      item.displayName ||
      item.username ||
      'Unknown';

    return (
      <TouchableOpacity
        style={styles.chat}
        onPress={() => openUser(item)}
      >
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {name.charAt(0).toUpperCase()}
          </Text>
        </View>

        <View style={styles.chatInfo}>
          <Text style={styles.chatName}>
            {name}
          </Text>

          <Text style={styles.username}>
            @{item.username}
          </Text>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.brand}>BLAZE</Text>

          <Text style={styles.greeting}>
            {user?.displayName ||
              user?.username ||
              'Messenger'}
          </Text>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity
            onPress={() =>
              navigation.navigate('Profile')
            }
            style={styles.action}
          >
            <Text>👤</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={logout}
            style={styles.action}
          >
            <Text>↪</Text>
          </TouchableOpacity>
        </View>
      </View>

      <TextInput
        value={search}
        onChangeText={searchUsers}
        placeholder="Search people..."
        placeholderTextColor="#777"
        style={styles.search}
      />

      {loading && (
        <ActivityIndicator
          color="#00e676"
          style={styles.loader}
        />
      )}

      {search ? (
        <FlatList
          data={users}
          keyExtractor={(item) =>
            String(item.id)
          }
          renderItem={renderUser}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            !loading ? (
              <Text style={styles.emptyText}>
                No users found
              </Text>
            ) : null
          }
        />
      ) : (
        <FlatList
          data={chats}
          keyExtractor={(item) =>
            String(item.chatId)
          }
          renderItem={renderChat}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={loadChats}
              tintColor="#00e676"
            />
          }
          ListEmptyComponent={
            !loading ? (
              <View style={styles.empty}>
                <Text style={styles.emptyIcon}>
                  💬
                </Text>

                <Text style={styles.emptyTitle}>
                  No conversations yet
                </Text>

                <Text style={styles.emptyText}>
                  Search for someone above to start
                  chatting.
                </Text>
              </View>
            ) : null
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#080b10',
    paddingHorizontal: 15
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 15,
    paddingBottom: 15
  },

  brand: {
    color: '#00e676',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 2
  },

  greeting: {
    color: '#fff',
    fontSize: 21,
    fontWeight: '800',
    marginTop: 3
  },

  actions: {
    flexDirection: 'row'
  },

  action: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#151a22',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8
  },

  search: {
    backgroundColor: '#151a22',
    color: '#fff',
    borderRadius: 15,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 16,
    marginBottom: 8
  },

  loader: {
    marginVertical: 12
  },

  chat: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#151a22'
  },

  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#00a884',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative'
  },

  avatarText: {
    color: '#fff',
    fontSize: 21,
    fontWeight: '800'
  },

  onlineDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#00e676',
    position: 'absolute',
    right: 0,
    bottom: 0,
    borderWidth: 2,
    borderColor: '#080b10'
  },

  chatInfo: {
    flex: 1,
    marginLeft: 13
  },

  chatTop: {
    flexDirection: 'row',
    justifyContent: 'space-between'
  },

  chatName: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
    flex: 1
  },

  time: {
    color: '#777',
    fontSize: 11,
    marginLeft: 8
  },

  chatBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4
  },

  lastMessage: {
    color: '#888',
    flex: 1,
    fontSize: 14
  },

  username: {
    color: '#777',
    marginTop: 3
  },

  badge: {
    minWidth: 21,
    height: 21,
    borderRadius: 11,
    backgroundColor: '#00a884',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8
  },

  badgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '800'
  },

  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30
  },

  emptyIcon: {
    fontSize: 45
  },

  emptyTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
    marginTop: 10
  },

  emptyText: {
    color: '#777',
    textAlign: 'center',
    marginTop: 8
  }
});
