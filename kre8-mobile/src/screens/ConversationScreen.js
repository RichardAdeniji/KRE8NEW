import React, { useState } from 'react';
import { View, Text, FlatList, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { useRealTimeMessages } from 'shared';

export default function ConversationScreen({ route }) {
  const { id } = route.params || {};
  const { messages, loading, error, sendMessage } = useRealTimeMessages(id);
  const [text, setText] = useState('');

  const onSend = async () => {
    const trimmed = text.trim();
    if (!trimmed) return;

    setText('');
    await sendMessage({ text: trimmed });
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Text style={styles.title}>Conversation</Text>

      {loading ? <Text style={styles.info}>Loading...</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <FlatList
        style={styles.list}
        data={messages}
        keyExtractor={(item) => String(item.id || item._id || Math.random())}
        renderItem={({ item }) => (
          <View style={styles.bubble}>
            <Text style={styles.messageText}>{item.text || ''}</Text>
          </View>
        )}
      />

      <View style={styles.composer}>
        <TextInput style={styles.input} placeholder="Message" value={text} onChangeText={setText} />
        <TouchableOpacity style={styles.send} onPress={onSend}>
          <Text style={styles.sendText}>Send</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 10 },
  title: { fontSize: 18, fontWeight: '700', paddingHorizontal: 16, paddingVertical: 8 },
  list: { flex: 1, paddingHorizontal: 16 },
  bubble: { padding: 10, borderRadius: 10, backgroundColor: '#f2f2f2', marginVertical: 6, alignSelf: 'flex-start' },
  messageText: { fontSize: 15 },
  composer: { flexDirection: 'row', padding: 12, borderTopWidth: 1, borderTopColor: '#eee' },
  input: { flex: 1, borderWidth: 1, borderColor: '#ccc', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10 },
  send: { marginLeft: 10, backgroundColor: '#007AFF', borderRadius: 10, paddingHorizontal: 14, justifyContent: 'center' },
  sendText: { color: 'white', fontWeight: '600' },
  info: { textAlign: 'center', color: '#666' },
  error: { textAlign: 'center', color: 'red' },
});
