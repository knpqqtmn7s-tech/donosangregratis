import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { createSeed } from '../data/seed';
import { Role, User } from '../data/types';
import { useStore } from '../state/AppStore';
import { BloodBadge, Body, Button, Card, H1, H2, Row, Screen } from '../ui/components';
import { colors, spacing } from '../ui/theme';

const DEMO_IDS = ['u-ana', 'u-carlos', 'u-rivera', 'u-hosp'];
const SEED_IDS = new Set(createSeed().users.map((u) => u.id));

const ROLE_LABEL: Record<Role, string> = {
  donor: 'Donador voluntario',
  requester: 'Familiar / solicitante',
  institution: 'Institución de salud',
};

export default function Login() {
  const { state, dispatch, institutionById } = useStore();

  const enter = (userId: string) => {
    dispatch({ type: 'login', userId });
    router.replace('/(tabs)');
  };

  const demoUsers = state.users.filter((u) => DEMO_IDS.includes(u.id));
  // Cuentas registradas con «Quiero ser donador» (no forman parte de los datos de demostración).
  const myUsers = state.users.filter((u) => !SEED_IDS.has(u.id)).reverse();

  const renderAccount = (u: User) => {
    const donor = state.donors[u.id];
    const inst = u.institutionId ? institutionById(u.institutionId) : undefined;
    return (
      <Pressable key={u.id} onPress={() => enter(u.id)} accessibilityRole="button">
        <Card>
          <Row>
            {donor ? (
              <BloodBadge type={donor.bloodType} size={40} />
            ) : (
              <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.infoSoft, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 18 }}>{u.role === 'institution' ? '🏥' : '👪'}</Text>
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '700', fontSize: 16, color: colors.text }}>{u.name}</Text>
              <Body muted>{inst ? `${ROLE_LABEL[u.role]} · ${inst.name}` : ROLE_LABEL[u.role]}</Body>
            </View>
          </Row>
        </Card>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <Screen>
        <View style={{ alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xl }}>
          <Text style={{ fontSize: 56 }} accessibilityLabel="Gota de sangre">
            🩸
          </Text>
          <H1>VitalDrop</H1>
          <Body muted style={{ textAlign: 'center' }}>
            Conectamos a hospitales y bancos de sangre con donadores voluntarios compatibles y cercanos.
          </Body>
        </View>

        <Button title="Quiero ser donador" icon="heart" onPress={() => router.push('/register')} />

        {myUsers.length > 0 && (
          <>
            <H2>Cuentas creadas en este dispositivo</H2>
            {myUsers.map(renderAccount)}
          </>
        )}

        <H2>Entrar con una cuenta de demostración</H2>
        {demoUsers.map(renderAccount)}
        <Body muted style={{ fontSize: 12, textAlign: 'center' }}>
          Versión piloto con datos simulados. Las instituciones y personas son ficticias.
        </Body>
      </Screen>
    </SafeAreaView>
  );
}
