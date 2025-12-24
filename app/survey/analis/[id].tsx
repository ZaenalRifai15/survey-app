import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '../../../src/auth/AuthContext';
import axiosInstance from '../../../src/api/axios';
import { AIAnalysisResponse } from '../../../src/types';
import { Ionicons } from '@expo/vector-icons';

export default function AIAnalysisScreen() {
  const { id } = useLocalSearchParams();
  const [analysis, setAnalysis] = useState<AIAnalysisResponse | null>(null);
  const [loading, setLoading] = useState(true);
  
  const { user } = useAuth();
  const router = useRouter();

  // Access is verified by the server; do not block on client-side role only
  // We'll attempt to fetch and handle 403 (access denied) from the API.

  useEffect(() => {
    fetchAnalysis();
  }, [id]);

  const fetchAnalysis = async () => {
    setLoading(true);
    try {
      const response = await axiosInstance.get(`surveys/${id}/ai_analysis/`);
      setAnalysis(response.data);
    } catch (error: any) {
      console.error(error);
      Alert.alert(
        'Error',
        error.response?.data?.error || 'Gagal mendapatkan analisis AI'
      );
      router.back();
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Menganalisis dengan AI...</Text>
        <Text style={styles.loadingSubtext}>Mohon tunggu sebentar</Text>
      </View>
    );
  }

  if (!analysis) {
    return (
      <View style={styles.centerContainer}>
        <Text>Tidak ada data analisis</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerIcon}>
          <Ionicons name="analytics" size={40} color="#007AFF" />
        </View>
        <Text style={styles.headerTitle}>Analisis AI</Text>
        <Text style={styles.surveyName}>{analysis.survey}</Text>
      </View>

      {/* Statistics */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Statistik</Text>
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Ionicons name="people" size={30} color="#007AFF" />
            <Text style={styles.statValue}>{analysis.statistics.total_votes}</Text>
            <Text style={styles.statLabel}>Total Vote</Text>
          </View>

          <View style={[styles.statCard, styles.statSetuju]}>
            <Ionicons name="checkmark-circle" size={30} color="#34C759" />
            <Text style={styles.statValue}>{analysis.statistics.setuju}</Text>
            <Text style={styles.statLabel}>
              {analysis.statistics.persentase_setuju}% Setuju
            </Text>
          </View>

          <View style={[styles.statCard, styles.statTidakSetuju]}>
            <Ionicons name="close-circle" size={30} color="#FF3B30" />
            <Text style={styles.statValue}>
              {analysis.statistics.tidak_setuju}
            </Text>
            <Text style={styles.statLabel}>
              {(100 - analysis.statistics.persentase_setuju).toFixed(2)}% Tidak Setuju
            </Text>
          </View>
        </View>
      </View>

      {/* AI Analysis */}
      <View style={styles.section}>
        <View style={styles.aiHeader}>
          <Ionicons name="bulb" size={24} color="#FFD700" />
          <Text style={styles.sectionTitle}>Hasil Analisis AI</Text>
        </View>
        
        <View style={styles.analysisCard}>
          <Text style={styles.analysisText}>{analysis.ai_analysis}</Text>
        </View>
      </View>

      {/* Refresh Button */}
      <View style={styles.section}>
        <TouchableOpacity
          style={styles.refreshButton}
          onPress={fetchAnalysis}
        >
          <Ionicons name="refresh" size={20} color="#007AFF" />
          <Text style={styles.refreshText}>Generate Ulang Analisis</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.footer}>
        <View style={styles.footerInfo}>
          <Ionicons name="information-circle" size={20} color="#999" />
          <Text style={styles.footerText}>
            Analisis ini dibuat menggunakan Google Gemini AI berdasarkan hasil
            voting dan saran yang terkumpul.
          </Text>
        </View>
      </View>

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
    padding: 20,
  },
  loadingText: {
    marginTop: 20,
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  loadingSubtext: {
    marginTop: 8,
    fontSize: 14,
    color: '#666',
  },
  header: {
    backgroundColor: '#fff',
    padding: 30,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  surveyName: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  section: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
    marginBottom: 15,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 15,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statSetuju: {
    backgroundColor: '#F0FFF4',
  },
  statTidakSetuju: {
    backgroundColor: '#FFF5F5',
  },
  statValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 10,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 5,
    textAlign: 'center',
  },
  aiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 15,
  },
  analysisCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderLeftWidth: 4,
    borderLeftColor: '#007AFF',
  },
  analysisText: {
    fontSize: 15,
    color: '#333',
    lineHeight: 24,
  },
  refreshButton: {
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
  refreshText: {
    color: '#007AFF',
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    padding: 20,
  },
  footerInfo: {
    flexDirection: 'row',
    backgroundColor: '#FFF9E6',
    padding: 15,
    borderRadius: 12,
    gap: 10,
  },
  footerText: {
    flex: 1,
    fontSize: 12,
    color: '#666',
    lineHeight: 18,
  },
});