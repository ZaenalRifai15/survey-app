import { Stack } from 'expo-router';
import { AuthProvider } from '../src/auth/AuthContext';

export default function RootLayout() {
  return (
    <AuthProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen 
          name="survey/[id]" 
          options={{ 
            headerShown: true,
            title: 'Detail Survey',
            headerBackTitle: 'Kembali'
          }} 
        />
        <Stack.Screen 
          name="survey/create" 
          options={{ 
            headerShown: true,
            title: 'Buat Survey Baru',
            headerBackTitle: 'Kembali'
          }} 
        />
        <Stack.Screen 
          name="survey/analysis/[id]" 
          options={{ 
            headerShown: true,
            title: 'Analisis AI',
            headerBackTitle: 'Kembali'
          }} 
        />
      </Stack>
    </AuthProvider>
  );
}