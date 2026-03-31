import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { C } from '../../src/utils/theme';

const Icon = ({ e }) => <Text style={{ fontSize:20 }}>{e}</Text>;

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarStyle: { backgroundColor:C.s1, borderTopColor:C.border, borderTopWidth:1, paddingBottom:8, paddingTop:6, height:60 },
      tabBarActiveTintColor: C.accent,
      tabBarInactiveTintColor: C.muted,
      tabBarLabelStyle: { fontSize:10, marginTop:1 },
    }}>
      <Tabs.Screen name="chat"     options={{ title:'Chat',     tabBarIcon:({ color }) => <Icon e="💬" /> }} />
      <Tabs.Screen name="mood"     options={{ title:'Mood',     tabBarIcon:({ color }) => <Icon e="🌙" /> }} />
      <Tabs.Screen name="memories" options={{ title:'Memories', tabBarIcon:({ color }) => <Icon e="📸" /> }} />
      <Tabs.Screen name="explore"  options={{ title:'Explore',  tabBarIcon:({ color }) => <Icon e="🗺️" /> }} />
      <Tabs.Screen name="ai"       options={{ title:'AI',       tabBarIcon:({ color }) => <Icon e="✨" /> }} />
    </Tabs>
  );
}
