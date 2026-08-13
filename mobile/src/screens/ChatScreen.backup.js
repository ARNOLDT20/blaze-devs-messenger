import React, { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';

import api from '../services/api';
import { getSocket, connectSocket } from '../services/socket';
import { useAuth } from '../context/AuthContext';

export default function ChatScreen({ route, navigation }) {
  const { user: otherUser, chatId } = route.params;
  const { token, user } = useAuth();

  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  const listRef = useRef(null);

  useEffect(() => {
    navigation.setOptions({
      title: otherUser.displayName || otherUser.username
    });

    loadMessages();

    const socket = getSocket() || connectSocket(token);

    socket.emit('chat:join', {
      chatId
    });

    const handleNewMessage = (message) => {
      if (
        message.senderId === otherUser.id ||
        message.receiverId === otherUser.id
      ) {
        setMessages((current) => {
          if (current.some((m) => m.id === message.id)) {
            return current;
          }

          return [...current, message];
        });
      }
    };

    socket.on('message:new', handleNewMessage);
    socket.on('message:received', handleNewMessage);

    return () => {
      socket.off('message:new', handleNewMessage);
      socket.off('message:received', handleNewMessage);
    };
  }, [otherUser.id]);

  async function loadMessages() {
    try {
      /*
       * This endpoint will be finalized with the chat API.
       * We safely handle a missing endpoint for now.
       */
      const response = await api.get(`/api/chats/user/${otherUser.id}/messages`);

      setMessages(response.data.messages || []);
    } catch (error) {
      console.log(
        'Messages endpoint:',
        error.response?.status || error.message
      );
    }
  }

  function startTyping() {
    const socket = getSocket();

    if (!socket || !chatId) return;

    socket.emit('typing:start', {
      chatId
    });
  }

  function stopTyping() {
    const socket = getSocket();

    if (!socket || !chatId) return;

    socket.emit('typing:stop', {
      chatId
    });
  }

  async function sendMessage() {
    const content = text.trim();

    if (!content || sending) return;

    const socket = getSocket() || connectSocket(token);

    if (!socket) {
      console.log('Socket unavailable');
      return;
    }

    try {
      setSending(true);
      setText('');

      socket.emit(
        'message:send',
        {
          chatId,
          content,
          type: 'TEXT'
        },
        (response) => {
          setSending(false);

          if (!response?.success) {
            console.log(
              'Message send failed:',
              response?.message || 'Unknown error'
            );

            setText(content);
          }
        }
      );
    } catch (error) {
      console.log('Send message error:', error);
      setText(content);
      setSending(false);
    }
  }


  function renderMessage({ item }) {
    const mine = String(item.senderId) === String(user?.id);

    return (
      <View
        style={[
          styles.messageRow,
          mine ? styles.mineRow : styles.theirRow
        ]}
      >
        <View
          style={[
            styles.bubble,
            mine ? styles.mineBubble : styles.theirBubble
          ]}
        >
          <Text style={styles.messageText}>
            {item.content}
          </Text>

          <Text style={styles.time}>
            {item.createdAt
              ? new Date(item.createdAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit'
                })
              : ''}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={90}
    >
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(item, index) =>
          String(item.id || index)
        }
        renderItem={renderMessage}
        contentContainerStyle={styles.messages}
        onContentSizeChange={() =>
          listRef.current?.scrollToEnd({ animated: false })
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>👋</Text>
            <Text style={styles.emptyTitle}>
              Start a conversation
            </Text>
            <Text style={styles.emptyText}>
              Send your first message to{' '}
              {otherUser.displayName || otherUser.username}.
            </Text>
          </View>
        }
      />

      <View style={styles.composer}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Type a message..."
          placeholderTextColor="#777"
          style={styles.input}
          multiline
        />

        <TouchableOpacity
          style={[
            styles.send,
            (!text.trim() || sending) && styles.sendDisabled
          ]}
          onPress={sendMessage}
          disabled={!text.trim() || sending}
        >
          <Text style={styles.sendText}>➤</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#080b10'
  },
  messages: {
    padding: 14,
    flexGrow: 1
  },
  messageRow: {
    width: '100%',
    marginVertical: 4
  },
  mineRow: {
    alignItems: 'flex-end'
  },
  theirRow: {
    alignItems: 'flex-start'
  },
  bubble: {
    maxWidth: '80%',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 15
  },
  mineBubble: {
    backgroundColor: '#005c4b',
    borderBottomRightRadius: 4
  },
  theirBubble: {
    backgroundColor: '#20262e',
    borderBottomLeftRadius: 4
  },
  messageText: {
    color: '#fff',
    fontSize: 16,
    lineHeight: 21
  },
  time: {
    color: '#aab3ba',
    fontSize: 10,
    marginTop: 4,
    alignSelf: 'flex-end'
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: 9,
    backgroundColor: '#11161d',
    borderTopWidth: 1,
    borderTopColor: '#20262e'
  },
  input: {
    flex: 1,
    maxHeight: 110,
    backgroundColor: '#20262e',
    color: '#fff',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 16
  },
  send: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#00a884',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8
  },
  sendDisabled: {
    opacity: 0.35
  },
  sendText: {
    color: '#fff',
    fontSize: 21,
    fontWeight: '800'
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  emptyIcon: {
    fontSize: 42
  },
  emptyTitle: {
    color: '#fff',
    fontSize: 19,
    fontWeight: '700',
    marginTop: 10
  },
  emptyText: {
    color: '#777',
    textAlign: 'center',
    marginTop: 7
  }
});
