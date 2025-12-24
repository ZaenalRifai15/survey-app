import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '../../src/auth/AuthContext';
import axiosInstance from '../../src/api/axios';
import { Survey } from '../../src/types';
import { Ionicons } from '@expo/vector-icons';

export default function SurveyDetailScreen() {
  const { id } = useLocalSearchParams();
  const [survey, setSurvey] = useState<Survey | null>(null);
  const [loading, setLoading] = useState(true);
  const [submittingAnswers, setSubmittingAnswers] = useState(false);
  const [answers, setAnswers] = useState<Record<string, boolean | null>>({}); // questionId -> true/false/null
  const [saran, setSaran] = useState('');
  const [submittingSaran, setSubmittingSaran] = useState(false);
  
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    console.log('Survey Detail Screen mounted, ID:', id);
    fetchSurveyDetail();
  }, [id]);

  const fetchSurveyDetail = async () => {
    try {
      console.log('Fetching survey detail for ID:', id);
      const response = await axiosInstance.get(`surveys/${id}/`);
      console.log('Survey data received:', response.data);
      setSurvey(response.data);

      // Initialize answers mapping for per-question selection
      const initialAnswers: Record<string, boolean | null> = {};
      ((response.data.question_stats || []) as any[]).forEach((q: any) => {
        initialAnswers[String(q.question_id)] = null;
      });
      
      setAnswers(initialAnswers);
    } catch (error: any) {
      console.error('Fetch survey error:', error.response?.data || error.message);
      Alert.alert('Error', 'Gagal memuat detail survey');
      router.back();
    } finally {
      setLoading(false);
    }
  };

  const toggleAnswer = (questionId: string, vote: boolean) => {
    setAnswers(prev => ({ ...prev, [questionId]: vote }));
  };

  const handleSubmitAnswers = async () => {
    if (!survey) return;

    if (survey.user_has_voted) {
      Alert.alert('Info', 'Anda sudah memberikan vote untuk survey ini');
      return;
    }

    if (survey.status !== 'active') {
      Alert.alert('Info', 'Survey ini sudah ditutup');
      return;
    }

    // Ensure all questions are answered
    const qIds = (survey.question_stats || []).map((q: any) => String(q.question_id));
    const unanswered = qIds.filter(id => answers[id] === null || answers[id] === undefined);
    if (unanswered.length > 0) {
      Alert.alert('Error', 'Silakan jawab semua pertanyaan terlebih dahulu');
      return;
    }

    Alert.alert(
      'Konfirmasi Submit',
      'Anda akan mengirim jawaban dan saran. Lanjutkan?',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Kirim',
          onPress: async () => {
            setSubmittingAnswers(true);
            try {
              const answersArray = qIds.map(id => ({ question: parseInt(id, 10), vote: !!answers[id] }));
              const response = await axiosInstance.post(`surveys/${id}/submit_response/`, {
                answers: answersArray,
                suggestion: saran?.trim() || null,
              });
              console.log('Submit response:', response.data);
              Alert.alert('Berhasil', 'Jawaban telah disimpan', [{ text: 'OK', onPress: () => fetchSurveyDetail() }]);
            } catch (error: any) {
              console.error('Submit answers error:', error.response?.data || error.message);
              Alert.alert('Error', error.response?.data?.detail || 'Gagal mengirim jawaban');
            } finally {
              setSubmittingAnswers(false);
            }
          }
        }
      ]
    );
  };

  const handleSubmitSaran = async () => {
    if (!saran.trim()) {
      Alert.alert('Error', 'Saran tidak boleh kosong');
      return;
    }

    console.log('Submitting saran:', { survey_id: id, isi_saran: saran });
    setSubmittingSaran(true);
    try {
      const response = await axiosInstance.post(`surveys/${id}/add_saran/`, {
        isi_saran: saran.trim(),
      });
      console.log('Saran response:', response.data);
      
      Alert.alert(
        'Berhasil', 
        'Saran Anda telah tersimpan. Terima kasih atas masukan Anda!',
        [{ text: 'OK' }]
      );
      setSaran(''); // Clear input
    } catch (error: any) {
      console.error('Saran error:', error.response?.data || error.message);
      Alert.alert(
        'Error',
        error.response?.data?.detail || 
        error.response?.data?.isi_saran?.[0] ||
        'Gagal mengirim saran'
      );
    } finally {
      setSubmittingSaran(false);
    }
  };

  const handleViewAnalysis = () => {
    router.push(`/survey/analysis/${id}`);
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  if (!survey) {
    return (
      <View style={styles.centerContainer}>
        <Text>Survey tidak ditemukan</Text>
      </View>
    );
  }

  console.log('=== RENDERING SURVEY DETAIL ===');
  console.log('Survey ID:', survey.id);
  console.log('Survey Title:', survey.judul);
  console.log('User has voted:', survey.user_has_voted);
  console.log('Survey status:', survey.status);
  console.log('Show vote buttons:', !survey.user_has_voted && survey.status === 'active');

  const totalVotes = survey.total_votes || 0;
  const setujuPercent = totalVotes > 0 
    ? ((survey.setuju_count / totalVotes) * 100).toFixed(1)
    : 0;
  const tidakSetujuPercent = totalVotes > 0
    ? ((survey.tidak_setuju_count / totalVotes) * 100).toFixed(1)
    : 0;

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>{survey.judul}</Text>
        <View style={styles.meta}>
          <Text style={styles.author}>oleh {survey.pembuat.username}</Text>
          {survey.status === 'active' ? (
            <View style={styles.badgeActive}>
              <Text style={styles.badgeText}>Aktif</Text>
            </View>
          ) : (
            <View style={styles.badgeClosed}>
              <Text style={styles.badgeText}>Selesai</Text>
            </View>
          )}
        </View>
        <Text style={styles.dates}>
          {new Date(survey.tanggal_mulai).toLocaleDateString('id-ID')} - {' '}
          {new Date(survey.tanggal_berakhir).toLocaleDateString('id-ID')}
        </Text>
      </View>

      {/* Description */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Deskripsi</Text>
        <Text style={styles.description}>{survey.deskripsi}</Text>
      </View>

      {/* Results */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Hasil Voting</Text>
        <View style={styles.resultsCard}>
          <View style={styles.resultRow}>
            <View style={styles.resultLabel}>
              <Ionicons name="people" size={20} color="#666" />
              <Text style={styles.resultText}>Total Respondents</Text>
            </View>
            <Text style={styles.resultValue}>{survey.total_responses || 0}</Text>
          </View>

          <View style={styles.divider} />

          {/* Per-question stats */}
          {(survey.question_stats || []).map((q: any) => (
            <View key={q.question_id} style={{ marginBottom: 12 }}>
              <Text style={styles.questionText}>{q.question}</Text>
              <View style={styles.resultRow}>
                <View style={styles.resultLabel}>
                  <Ionicons name="checkmark-circle" size={18} color="#34C759" />
                  <Text style={styles.resultText}>Setuju</Text>
                </View>
                <Text style={[styles.resultValue, { color: '#34C759' }]}>
                  {q.agree} ({q.agree_percent}%)
                </Text>
              </View>
              <View style={styles.divider} />
            </View>
          ))}
        </View>
      </View>

      {/* Pertanyaan: pilih Setuju / Tidak Setuju per item */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Pertanyaan</Text>

        {(survey.question_stats || []).map((q: any) => (
          <View key={q.question_id} style={styles.questionCard}>
            <Text style={styles.questionText}>{q.question}</Text>

            <View style={styles.optionRow}>
              <TouchableOpacity
                style={[styles.optionButton, answers[String(q.question_id)] === true && styles.optionSelected]}
                onPress={() => toggleAnswer(String(q.question_id), true)}
                disabled={survey.user_has_voted || survey.status !== 'active'}
              >
                <View style={[styles.radioCircle, answers[String(q.question_id)] === true && styles.radioSelected]} />
                <Text style={styles.optionLabel}>Setuju</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.optionButton, answers[String(q.question_id)] === false && styles.optionSelected]}
                onPress={() => toggleAnswer(String(q.question_id), false)}
                disabled={survey.user_has_voted || survey.status !== 'active'}
              >
                <View style={[styles.radioCircle, answers[String(q.question_id)] === false && styles.radioSelected]} />
                <Text style={styles.optionLabel}>Tidak Setuju</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}

        {!survey.user_has_voted && survey.status === 'active' && (
          <TouchableOpacity
            style={[styles.submitButton, submittingAnswers && styles.buttonDisabled]}
            onPress={handleSubmitAnswers}
            disabled={submittingAnswers}
          >
            {submittingAnswers ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.submitButtonText}>Kirim Jawaban</Text>
            )}
          </TouchableOpacity>
        )}

        {survey.user_has_voted && (
          <View style={styles.votedInfo}>
            <Ionicons name="checkmark-circle" size={24} color="#007AFF" />
            <Text style={styles.votedText}>Anda sudah memberikan vote</Text>
          </View>
        )}
      </View>

      {/* Saran */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Berikan Saran Anda</Text>
        <TextInput
          style={styles.saranInput}
          placeholder="Tulis saran Anda di sini..."
          value={saran}
          onChangeText={setSaran}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
          editable={!submittingSaran}
        />
        <TouchableOpacity
          style={[styles.submitButton, submittingSaran && styles.buttonDisabled]}
          onPress={handleSubmitSaran}
          disabled={submittingSaran}
        >
          {submittingSaran ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitButtonText}>Kirim Saran</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* AI Analysis Button (Admin Only) */}
      {user?.is_staff && (
        <View style={styles.section}>
          <TouchableOpacity
            style={styles.analysisButton}
            onPress={handleViewAnalysis}
          >
            <Ionicons name="analytics" size={20} color="#007AFF" />
            <Text style={styles.analysisButtonText}>Lihat Analisis AI</Text>
            <Ionicons name="chevron-forward" size={20} color="#007AFF" />
          </TouchableOpacity>
        </View>
      )}

      <View style={{ height: 30 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    backgroundColor: '#fff',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 5,
  },
  author: {
    fontSize: 14,
    color: '#666',
  },
  dates: {
    fontSize: 12,
    color: '#999',
  },
  badgeActive: {
    backgroundColor: '#34C759',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  badgeClosed: {
    backgroundColor: '#999',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  badgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  section: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 15,
  },
  description: {
    fontSize: 15,
    color: '#666',
    lineHeight: 22,
  },
  resultsCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 15,
  },
  resultRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
  },
  resultLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  resultText: {
    fontSize: 16,
    color: '#333',
  },
  questionText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
    marginBottom: 6,
  },
  resultValue: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  divider: {
    height: 1,
    backgroundColor: '#f0f0f0',
  },
  voteButtons: {
    flexDirection: 'row',
    gap: 15,
  },
  voteButton: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    padding: 15,
    borderRadius: 12,
  },
  setujuButton: {
    backgroundColor: '#34C759',
  },
  tidakSetujuButton: {
    backgroundColor: '#FF3B30',
  },
  voteButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  votedInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 15,
    marginHorizontal: 20,
    backgroundColor: '#E3F2FD',
    borderRadius: 12,
  },
  votedText: {
    fontSize: 16,
    color: '#007AFF',
    fontWeight: '600',
  },
  saranInput: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 15,
    fontSize: 15,
    borderWidth: 1,
    borderColor: '#ddd',
    minHeight: 100,
    marginBottom: 15,
  },
  submitButton: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonDisabled: {
    backgroundColor: '#999',
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  analysisButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#007AFF',
  },
  analysisButtonText: {
    color: '#007AFF',
    fontSize: 16,
    fontWeight: '600',
  },
  questionCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 15,
    marginBottom: 12,
  },
  optionRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 10,
  },
  optionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e6e6e6',
    backgroundColor: '#fafafa',
  },
  optionSelected: {
    borderColor: '#007AFF',
    backgroundColor: '#E8F0FF',
  },
  radioCircle: {
    height: 18,
    width: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: '#bbb',
    backgroundColor: '#fff',
  },
  radioSelected: {
    borderColor: '#007AFF',
    backgroundColor: '#007AFF',
  },
  optionLabel: {
    fontSize: 15,
    color: '#333',
  },
});