import React from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { useGigs, formatCurrency, truncateText } from 'shared';

export default function GigsScreen({ navigation }) {
  const { gigs, loading, error, refetch } = useGigs();

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Gigs</Text>
        <TouchableOpacity style={styles.primaryButton} onPress={() => navigation.navigate('CreateGig')}>
          <Text style={styles.primaryButtonText}>Create</Text>
        </TouchableOpacity>
      </View>

      {loading ? <Text style={styles.info}>Loading...</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <FlatList
        data={gigs}
        keyExtractor={(item) => String(item.id || item._id || item.slug || Math.random())}
        refreshing={loading}
        onRefresh={refetch}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('GigDetails', { id: item.id || item._id })}>
            <Text style={styles.cardTitle}>{item.title || 'Untitled Gig'}</Text>
            <Text style={styles.cardMeta}>{item.budget ? formatCurrency(item.budget) : ''}</Text>
            <Text style={styles.cardBody}>{truncateText(item.description || '', 120)}</Text>
          </TouchableOpacity>
        )}
        ListEmptyComponent={!loading ? <Text style={styles.info}>No gigs yet.</Text> : null}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  title: { fontSize: 24, fontWeight: '700' },
  primaryButton: { backgroundColor: '#007AFF', paddingVertical: 10, paddingHorizontal: 14, borderRadius: 10 },
  primaryButtonText: { color: 'white', fontWeight: '600' },
  card: { padding: 14, borderRadius: 12, borderWidth: 1, borderColor: '#eee', marginBottom: 12 },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  cardMeta: { marginTop: 6, color: '#666' },
  cardBody: { marginTop: 8, color: '#333' },
  info: { marginTop: 12, textAlign: 'center', color: '#666' },
  error: { marginTop: 12, textAlign: 'center', color: 'red' },
});
