import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useAuth } from 'shared';

export default function HomeScreen() {
  const { user } = useAuth();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Home</Text>
      <Text style={styles.text}>Welcome{user?.username ? `, ${user.username}` : ''}.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24 },
  title: { fontSize: 24, fontWeight: '700' },
  text: { marginTop: 8, fontSize: 16 },
});
