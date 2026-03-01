import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { useCreateGig, validateGigData } from 'shared';

export default function CreateGigScreen({ navigation }) {
  const { createGig, loading } = useCreateGig();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [budget, setBudget] = useState('');
  const [deliveryTime, setDeliveryTime] = useState('');
  const [error, setError] = useState(null);

  const onSubmit = async () => {
    setError(null);

    const gigData = {
      title,
      description,
      category,
      budget,
      deliveryTime,
    };

    const validation = validateGigData(gigData);
    if (!validation.isValid) {
      const firstError = Object.values(validation.errors)[0];
      setError(firstError || 'Please check your inputs');
      return;
    }

    const result = await createGig(gigData);
    if (result.success) {
      navigation.goBack();
    } else {
      setError(result.message || 'Could not create gig');
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Create Gig</Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <TextInput style={styles.input} placeholder="Title" value={title} onChangeText={setTitle} />
      <TextInput
        style={[styles.input, styles.multiline]}
        placeholder="Description"
        value={description}
        onChangeText={setDescription}
        multiline
      />
      <TextInput style={styles.input} placeholder="Category" value={category} onChangeText={setCategory} />
      <TextInput style={styles.input} placeholder="Budget" value={budget} onChangeText={setBudget} keyboardType="numeric" />
      <TextInput style={styles.input} placeholder="Delivery time (days)" value={deliveryTime} onChangeText={setDeliveryTime} keyboardType="numeric" />

      <TouchableOpacity style={styles.button} onPress={onSubmit} disabled={loading}>
        <Text style={styles.buttonText}>{loading ? 'Creating...' : 'Create'}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16 },
  title: { fontSize: 24, fontWeight: '700', marginBottom: 12 },
  error: { color: 'red', marginBottom: 10 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 10, padding: 12, marginBottom: 12 },
  multiline: { minHeight: 120, textAlignVertical: 'top' },
  button: { backgroundColor: '#007AFF', padding: 14, borderRadius: 10, alignItems: 'center' },
  buttonText: { color: 'white', fontWeight: '600' },
});
