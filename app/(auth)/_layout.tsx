import { Stack, Redirect } from 'expo-router';
import { useAuth } from '../../src/auth/AuthContext';
import { ActivityIndicator, View } from 'react-native';

export default function AuthLayout() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' }}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  // Jika sudah login, redirect ke tabs
  if (user) {
    return <Redirect href="/(tabs)" />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="login" />
      <Stack.Screen 
        name="register" 
        options={{ 
          headerShown: true,
          title: 'Register',
          headerBackTitle: 'Kembali'
        }} 
      />
    </Stack>
  );
}