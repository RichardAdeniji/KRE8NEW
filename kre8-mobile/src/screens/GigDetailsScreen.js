import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useGig, formatCurrency, formatDate } from 'shared';

export default function GigDetailsScreen({ route }) {
  const { id } = route.params || {};
  const { gig, loading, error } = useGig(id);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {loading ? <Text style={styles.info}>Loading...</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Text style={styles.title}>{gig?.title || 'Gig'}</Text>
      <Text style={styles.meta}>{gig?.budget ? formatCurrency(gig.budget) : ''}</Text>
      <Text style={styles.meta}>{gig?.createdAt ? formatDate(gig.createdAt) : ''}</Text>

      <Text style={styles.body}>{gig?.description || ''}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16 },
  title: { fontSize: 24, fontWeight: '700' },
  meta: { marginTop: 8, color: '#666' },
  body: { marginTop: 14, fontSize: 16, lineHeight: 22 },
  info: { marginTop: 12, textAlign: 'center', color: '#666' },
  error: { marginTop: 12, textAlign: 'center', color: 'red' },
});
