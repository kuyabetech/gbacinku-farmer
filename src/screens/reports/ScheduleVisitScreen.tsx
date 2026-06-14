import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { FormField } from '../../components/common/FormField';
import DateTimePicker from '@react-native-community/datetimepicker';
import { showToast } from '../../utils/toast';

type VisitType = 'inspection' | 'training' | 'support' | 'other';

export default function ScheduleVisitScreen({ navigation }) {
  const [visit, setVisit] = useState({
    farmerId: '',
    farmerName: '',
    date: new Date(),
    type: 'inspection' as VisitType,
    notes: '',
  });
  const [showDatePicker, setShowDatePicker] = useState(false);

  const handleSubmit = async () => {
    try {
      // Add visit scheduling logic here
      showToast.success('Visit scheduled successfully');
      navigation.goBack();
    } catch (error) {
      showToast.error('Failed to schedule visit');
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.form}>
        <FormField
          label="Farmer Name"
          value={visit.farmerName}
          onChangeText={farmerName => setVisit(prev => ({ ...prev, farmerName }))}
        />

        <TouchableOpacity 
          style={styles.dateField}
          onPress={() => setShowDatePicker(true)}
        >
          <Text style={styles.label}>Visit Date</Text>
          <Text style={styles.dateText}>
            {visit.date.toLocaleDateString()}
          </Text>
        </TouchableOpacity>

        {showDatePicker && (
          <DateTimePicker
            value={visit.date}
            mode="date"
            onChange={(event, date) => {
              setShowDatePicker(false);
              if (date) setVisit(prev => ({ ...prev, date }));
            }}
          />
        )}

        <View style={styles.typeSelector}>
          {(['inspection', 'training', 'support', 'other'] as VisitType[]).map(type => (
            <TouchableOpacity
              key={type}
              style={[
                styles.typeButton,
                visit.type === type && styles.typeButtonActive
              ]}
              onPress={() => setVisit(prev => ({ ...prev, type }))}
            >
              <Text style={styles.typeText}>{type}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <FormField
          label="Notes"
          value={visit.notes}
          onChangeText={notes => setVisit(prev => ({ ...prev, notes }))}
          multiline
          numberOfLines={4}
        />

        <TouchableOpacity 
          style={styles.submitButton}
          onPress={handleSubmit}
        >
          <Text style={styles.submitButtonText}>Schedule Visit</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  form: {
    padding: 16,
  },
  dateField: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    color: '#333',
    marginBottom: 4,
  },
  dateText: {
    fontSize: 16,
    padding: 12,
    backgroundColor: 'white',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  typeSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  typeButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#E8F5E9',
    borderRadius: 20,
  },
  typeButtonActive: {
    backgroundColor: '#2E7D32',
  },
  typeText: {
    color: '#2E7D32',
  },
  submitButton: {
    backgroundColor: '#2E7D32',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
  },
  submitButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});
