import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import LocationPicker from './LocationPicker';
import { Field } from '../../types/FarmerTypes';

interface FieldPickerProps {
  fields: Field[];
  onFieldsUpdate: (fields: Field[]) => void;
}

export default function FieldPicker({ fields, onFieldsUpdate }: FieldPickerProps) {
  const [selectedField, setSelectedField] = useState<Field | null>(null);

  const addNewField = () => {
    const newField: Field = {
      id: Date.now().toString(),
      size: 0,
      sizeUnit: 'hectares',
      coordinates: null,
      crops: [],
    };
    onFieldsUpdate([...fields, newField]);
    setSelectedField(newField);
  };

  const updateField = (updatedField: Field) => {
    const updatedFields = fields.map(field => 
      field.id === updatedField.id ? updatedField : field
    );
    onFieldsUpdate(updatedFields);
  };

  const renderField = ({ item: field }: { item: Field }) => (
    <TouchableOpacity
      style={[
        styles.fieldCard,
        selectedField?.id === field.id && styles.selectedField
      ]}
      onPress={() => setSelectedField(field)}
    >
      <Text style={styles.fieldSize}>
        {field.size} {field.sizeUnit}
      </Text>
      <Text style={styles.fieldCrops}>
        {field.crops.join(', ') || 'No crops added'}
      </Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Fields</Text>
        <TouchableOpacity style={styles.addButton} onPress={addNewField}>
          <MaterialCommunityIcons name="plus" size={24} color="#2E7D32" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={fields}
        renderItem={renderField}
        keyExtractor={item => item.id}
        horizontal
        showsHorizontalScrollIndicator={false}
      />

      {selectedField && (
        <View style={styles.fieldEditor}>
          <LocationPicker
            coordinates={selectedField.coordinates}
            onLocationSelect={(coords) => {
              updateField({ ...selectedField, coordinates: coords });
            }}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: { fontSize: 18, fontWeight: '600' },
  addButton: {
    padding: 8,
    backgroundColor: '#E8F5E9',
    borderRadius: 8,
  },
  fieldCard: {
    padding: 16,
    backgroundColor: 'white',
    borderRadius: 8,
    marginRight: 8,
    minWidth: 150,
    elevation: 2,
  },
  selectedField: {
    borderColor: '#2E7D32',
    borderWidth: 2,
  },
  fieldSize: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2E7D32',
  },
  fieldCrops: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  fieldEditor: {
    marginTop: 16,
  },
});
