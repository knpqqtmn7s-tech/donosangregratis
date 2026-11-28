import { Ionicons } from '@expo/vector-icons';
import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/tabs';

import { useStore } from '../../state/AppStore';
import { Loading } from '../../ui/components';
import { colors } from '../../ui/theme';

export default function TabsLayout() {
  const { hydrated, currentUser, state } = useStore();
  if (!hydrated) return <Loading />;
  if (!currentUser) return <Redirect href="/login" />;

  const isInstitution = currentUser?.role === 'institution';
  const pending = isInstitution
    ? state.requests.filter((r) => r.status === 'pending' && r.institutionId === currentUser?.institutionId).length
    : 0;

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        headerTitleStyle: { color: colors.text },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Inicio',
          tabBarIcon: ({ color, size }) => <Ionicons name="water" color={color as string} size={size} />,
        }}
      />
      <Tabs.Screen
        name="requests"
        options={{
          title: 'Solicitudes',
          tabBarIcon: ({ color, size }) => <Ionicons name="list" color={color as string} size={size} />,
        }}
      />
      <Tabs.Screen
        name="validate"
        options={{
          title: 'Validar',
          href: isInstitution ? '/validate' : null,
          tabBarBadge: pending > 0 ? pending : undefined,
          tabBarIcon: ({ color, size }) => <Ionicons name="shield-checkmark" color={color as string} size={size} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Perfil',
          tabBarIcon: ({ color, size }) => <Ionicons name="person" color={color as string} size={size} />,
        }}
      />
    </Tabs>
  );
}
