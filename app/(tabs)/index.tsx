import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/auth/AuthContext';
import axiosInstance from '../../src/api/axios';
import { Survey } from '../../src/types';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function HomeScreen() {
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  const { user } = useAuth();
  const [canCreate, setCanCreate] = useState<boolean | null>(null);
  const router = useRouter();

  React.useEffect(() => {
    let mounted = true;
    // Only check can_create once we have a user (to avoid 401 on first load)
    if (!user) {
      setCanCreate(false);
      return () => { mounted = false; };
    }

    (async () => {
      try {
        const resp = await axiosInstance.get('surveys/can_create/');
        if (mounted) setCanCreate(Boolean(resp.data?.can_create));

        // If user is a survey creator (but not staff), redirect them once to their My Surveys page
        if (mounted && resp.data?.can_create && !user?.is_staff) {
          // Avoid repeated redirect in same session
          const already = await AsyncStorage.getItem('survey_redirected');
          if (!already) {
            await AsyncStorage.setItem('survey_redirected', '1');
            router.push('/survey/my');
          }
        }
      } catch (err) {
        if (mounted) setCanCreate(false);
      }
    })();
    return () => { mounted = false; };
  }, [user]);

  useEffect(() => {
    fetchSurveys();
  }, []);

  const fetchSurveys = async () => {
    try {
      const response = await axiosInstance.get('surveys/');
      setSurveys(response.data);
    } catch (error) {
      Alert.alert('Error', 'Gagal memuat survey');
      console.error(error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchSurveys();
  };

  const renderSurveyCard = ({ item }: { item: Survey }) => {
    const totalVotes = item.total_votes || 0;
    const setujuPercent = totalVotes > 0 
      ? ((item.setuju_count / totalVotes) * 100).toFixed(1)
      : 0;
    const tidakSetujuPercent = totalVotes > 0
      ? ((item.tidak_setuju_count / totalVotes) * 100).toFixed(1)
      : 0;

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => {
          console.log('Card clicked! Survey ID:', item.id);
          console.log('Navigating to: /survey/' + item.id);
          router.push(`/survey/${item.id}`);
        }}
        activeOpacity={0.7}
      >
        <View style={styles.cardHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>{item.judul}</Text>
            <Text style={styles.cardAuthor}>
              oleh {item.pembuat.username}
            </Text>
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

        <Text style={styles.cardDescription} numberOfLines={2}>
          {item.deskripsi}
        </Text>

        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Ionicons name="people" size={16} color="#666" />
            <Text style={styles.statText}>{totalVotes} vote</Text>
          </View>
          
          {totalVotes > 0 && (
            <>
              <View style={styles.statItem}>
                <Ionicons name="checkmark-circle" size={16} color="#34C759" />
                <Text style={styles.statText}>
                  {item.setuju_count} ({setujuPercent}%)
                </Text>
              </View>
              
              <View style={styles.statItem}>
                <Ionicons name="close-circle" size={16} color="#FF3B30" />
                <Text style={styles.statText}>
                  {item.tidak_setuju_count} ({tidakSetujuPercent}%)
                </Text>
              </View>
            </>
          )}
        </View>

        {item.user_has_voted && (
          <View style={styles.votedBadge}>
            <Ionicons name="checkmark" size={14} color="#fff" />
            <Text style={styles.votedText}>Sudah vote</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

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
        <Text style={styles.headerTitle}>Daftar Survey</Text>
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
          <Text style={styles.emptyText}>Belum ada survey</Text>
        </View>
      ) : (
        <FlatList
          data={surveys}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderSurveyCard}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: 15,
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
    marginBottom: 12,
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
  statsContainer: {
    flexDirection: 'row',
    gap: 15,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statText: {
    fontSize: 13,
    color: '#666',
  },
  votedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#007AFF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginTop: 8,
    alignSelf: 'flex-start',
    gap: 4,
  },
  votedText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  emptyText: {
    marginTop: 10,
    fontSize: 16,
    color: '#999',
  },
});