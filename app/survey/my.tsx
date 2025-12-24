import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import axiosInstance from '../../src/api/axios';
import { Survey } from '../../src/types';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/auth/AuthContext';

export default function MySurveysScreen() {
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [loading, setLoading] = useState(true);
  const [canCreate, setCanCreate] = useState<boolean | null>(null);
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    let mounted = true;
    if (!user) return;
    (async () => {
      try {
        const resp = await axiosInstance.get('surveys/can_create/');
        if (mounted) setCanCreate(Boolean(resp.data?.can_create));
      } catch (err) {
        if (mounted) setCanCreate(false);
      }
    })();
    return () => { mounted = false; };
  }, [user]);

  useEffect(() => {
    if (!user) return;
    fetchMySurveys();
  }, [user]);

  const fetchMySurveys = async () => {
    try {
      const resp = await axiosInstance.get('surveys/my_surveys/');
      setSurveys(resp.data);
    } catch (err: any) {
      console.error('Fetch my surveys error:', err.response?.data || err.message);
      Alert.alert('Error', 'Gagal memuat survey Anda');
    } finally {
      setLoading(false);
    }
  };

  const renderSurveyCard = ({ item }: { item: Survey }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push(`/survey/${item.id}`)}
      activeOpacity={0.7}
    >
      <View style={styles.cardHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.cardTitle}>{item.judul}</Text>
          <Text style={styles.cardAuthor}>oleh {item.pembuat.username}</Text>
        </View>
        {item.status === 'active' ? (
          <View style={styles.badgeActive}>
            <Text style={styles.badgeText}>Aktif</Text>
          </View>
        ) : (
          <View style={styles.badgeClosed}>
            <Text style={styles.badgeText}>Selesai</Text>
          </View>
        )}
      </View>

      <Text style={styles.cardDescription} numberOfLines={2}>{item.deskripsi}</Text>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Survey Saya</Text>
        {(canCreate || user?.is_staff) && (
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => router.push('/survey/create')}
          >
            <Ionicons name="add" size={24} color="#fff" />
          </TouchableOpacity>
        )}
      </View>

      {surveys.length === 0 ? (
        <View style={styles.centerContainer}>
          <Ionicons name="document-text-outline" size={64} color="#ccc" />
          <Text style={styles.emptyText}>Belum ada survey yang Anda buat</Text>
        </View>
      ) : (
        <FlatList
          data={surveys}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderSurveyCard}
          contentContainerStyle={styles.listContent}
        />
      )}
    </View>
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
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  addButton: {
    backgroundColor: '#007AFF',
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  cardAuthor: {
    fontSize: 12,
    color: '#999',
  },
  cardDescription: {
    fontSize: 14,
    color: '#666',
    marginTop: 6,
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
  emptyText: {
    color: '#777',
    marginTop: 12,
    fontSize: 16,
  },
  listContent: {
    padding: 15,
  },
});