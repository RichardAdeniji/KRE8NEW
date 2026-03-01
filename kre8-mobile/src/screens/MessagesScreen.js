import React from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { useConversations, formatRelativeTime } from 'shared';

export default function MessagesScreen({ navigation }) {
  const { conversations, loading, error, refetch } = useConversations();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Messages</Text>

      {loading ? <Text style={styles.info}>Loading...</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <FlatList
        data={conversations}
        keyExtractor={(item) => String(item.id || item._id || Math.random())}
        refreshing={loading}
        onRefresh={refetch}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.row} onPress={() => navigation.navigate('Conversation', { id: item.id || item._id })}>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{item.title || item.otherUser?.username || 'Conversation'}</Text>
              <Text style={styles.preview} numberOfLines={1}>{item.lastMessage?.text || 'Open chat'}</Text>
            </View>
            <Text style={styles.time}>{item.updatedAt ? formatRelativeTime(item.updatedAt) : ''}</Text>
          </TouchableOpacity>
        )}
        ListEmptyComponent={!loading ? <Text style={styles.info}>No conversations yet.</Text> : null}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  title: { fontSize: 24, fontWeight: '700', marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#eee' },
  name: { fontSize: 16, fontWeight: '600' },
  preview: { marginTop: 4, color: '#666' },
  time: { marginLeft: 12, color: '#999', fontSize: 12 },
  info: { marginTop: 12, textAlign: 'center', color: '#666' },
  error: { marginTop: 12, textAlign: 'center', color: 'red' },
});
