import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/auth/AuthContext';
import axiosInstance from '../../src/api/axios';
import DateTimePicker from '@react-native-community/datetimepicker';

export default function CreateSurveyScreen() {
  const [judul, setJudul] = useState('');
  const [deskripsi, setDeskripsi] = useState('');
  const [tanggalMulai, setTanggalMulai] = useState(new Date());
  const [tanggalBerakhir, setTanggalBerakhir] = useState(
    new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 hari dari sekarang
  );
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);
  const [loading, setLoading] = useState(false);
  const [questions, setQuestions] = useState<string[]>(['']);
  const [canCreate, setCanCreate] = useState<boolean | null>(null);

  const { user } = useAuth();
  const router = useRouter();

  // Check server-side permission (allows group 'survey_creators' besides admin)
  React.useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const resp = await axiosInstance.get('surveys/can_create/');
        if (mounted) setCanCreate(Boolean(resp.data?.can_create));
      } catch (err) {
        if (mounted) setCanCreate(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  if (canCreate === false) {
    Alert.alert('Access Denied', 'Anda tidak memiliki akses ke halaman ini');
    router.back();
    return null;
  }

  if (canCreate === null) {
    // still checking permission
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  const handleCreate = async () => {
    // Validasi
    if (!judul.trim() || !deskripsi.trim()) {
      Alert.alert('Error', 'Judul dan deskripsi harus diisi');
      return;
    }

    if (tanggalBerakhir <= tanggalMulai) {
      Alert.alert('Error', 'Tanggal berakhir harus setelah tanggal mulai');
      return;
    }

    // Ensure at least one non-empty question
    const cleanedQuestions = questions.map(q => q?.trim()).filter(Boolean);
    if (cleanedQuestions.length === 0) {
      Alert.alert('Error', 'Tambahkan minimal satu pertanyaan');
      return;
    }

    setLoading(true);
    try {
      await axiosInstance.post('surveys/', {
        judul,
        deskripsi,
        tanggal_mulai: tanggalMulai.toISOString(),
        tanggal_berakhir: tanggalBerakhir.toISOString(),
        status: 'active',
        pertanyaan: cleanedQuestions,
      });

      Alert.alert('Berhasil', 'Survey berhasil dibuat', [
        {
          text: 'OK',
          onPress: () => router.back(),
        },
      ]);
    } catch (error: any) {
      console.error(error);
      Alert.alert(
        'Error',
        (error.response?.data && JSON.stringify(error.response.data)) || 'Gagal membuat survey'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.label}>Judul Survey *</Text>
        <TextInput
          style={styles.input}
          placeholder="Masukkan judul survey"
          value={judul}
          onChangeText={setJudul}
          editable={!loading}
        />

        <Text style={styles.label}>Deskripsi *</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Jelaskan detail survey Anda"
          value={deskripsi}
          onChangeText={setDeskripsi}
          multiline
          numberOfLines={6}
          textAlignVertical="top"
          editable={!loading}
        />

        <Text style={styles.label}>Tanggal Mulai</Text>
        <TouchableOpacity
          style={styles.dateButton}
          onPress={() => setShowStartPicker(true)}
          disabled={loading}
        >
          <Text style={styles.dateText}>
            {tanggalMulai.toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </Text>
        </TouchableOpacity>

        {showStartPicker && (
          <DateTimePicker
            value={tanggalMulai}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={(event, date) => {
              setShowStartPicker(Platform.OS === 'ios');
              if (date) setTanggalMulai(date);
            }}
          />
        )}

        <Text style={styles.label}>Tanggal Berakhir</Text>
        <TouchableOpacity
          style={styles.dateButton}
          onPress={() => setShowEndPicker(true)}
          disabled={loading}
        >
          <Text style={styles.dateText}>
            {tanggalBerakhir.toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </Text>
        </TouchableOpacity>

        {showEndPicker && (
          <DateTimePicker
            value={tanggalBerakhir}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            minimumDate={tanggalMulai}
            onChange={(event, date) => {
              setShowEndPicker(Platform.OS === 'ios');
              if (date) setTanggalBerakhir(date);
            }}
          />
        )}

        {/* Questions section */}
        <Text style={[styles.label, { marginTop: 20 }]}>Pertanyaan *</Text>
        {questions.map((q, idx) => (
          <View key={`q-${idx}`} style={{ marginBottom: 10 }}>
            <TextInput
              style={styles.input}
              placeholder={`Pertanyaan ${idx + 1}`}
              value={q}
              onChangeText={(text) => setQuestions(prev => {
                const copy = [...prev];
                copy[idx] = text;
                return copy;
              })}
              editable={!loading}
            />
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
              <TouchableOpacity
                onPress={() => setQuestions(prev => [...prev, ''])}
                disabled={loading}
              >
                <Text style={{ color: '#007AFF' }}>+ Tambah pertanyaan</Text>
              </TouchableOpacity>

              {questions.length > 1 && (
                <TouchableOpacity
                  onPress={() => setQuestions(prev => prev.filter((_, i) => i !== idx))}
                  disabled={loading}
                >
                  <Text style={{ color: '#FF3B30' }}>Hapus</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        ))}

        <View style={styles.info}>
          <Text style={styles.infoText}>
            * Field wajib diisi
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleCreate}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Buat Survey</Text>
          )}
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
  content: {
    padding: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
    marginTop: 15,
  },
  input: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 12,
    fontSize: 15,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  textArea: {
    minHeight: 120,
    textAlignVertical: 'top',
  },
  dateButton: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  dateText: {
    fontSize: 15,
    color: '#333',
  },
  info: {
    backgroundColor: '#E3F2FD',
    padding: 12,
    borderRadius: 8,
    marginTop: 20,
  },
  infoText: {
    fontSize: 13,
    color: '#1976D2',
  },
  button: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 30,
    marginBottom: 30,
  },
  buttonDisabled: {
    backgroundColor: '#999',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});