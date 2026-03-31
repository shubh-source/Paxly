import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { View, ActivityIndicator } from 'react-native';
import { useAuth } from '../src/context/AuthContext';
import { C } from '../src/utils/theme';

export default function Index() {
  const { user, loading } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (loading) return;
    if (!user)                  router.replace('/welcome');
    else if (!user.couple_space_id) router.replace('/connect');
    else                        router.replace('/tabs/chat');
  }, [user, loading]);
  return <View style={{ flex:1, alignItems:'center', justifyContent:'center', backgroundColor:C.bg }}><ActivityIndicator color={C.accent} /></View>;
}
