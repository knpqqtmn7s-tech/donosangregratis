import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Switch, Text, View } from 'react-native';

import { computeBadges } from '../../domain/badges';
import { compatibleRecipientsFor } from '../../domain/bloodTypes';
import { ageOn, formatDate, parseISODate } from '../../domain/dates';
import { useStore } from '../../state/AppStore';
import { BloodBadge, Body, Button, Card, Empty, H1, H2, Row, Screen } from '../../ui/components';
import { colors, spacing } from '../../ui/theme';

export default function Profile() {
  const { currentUser, currentDonor, state, dispatch, institutionById, resetDemo } = useStore();
  if (!currentUser) return null;

  const logout = () => {
    dispatch({ type: 'logout' });
    router.replace('/login');
  };

  const donations = currentDonor
    ? state.donations.filter((d) => d.donorId === currentDonor.userId).sort((a, b) => b.date.localeCompare(a.date))
    : [];
  const badges = currentDonor ? computeBadges(donations.length, currentDonor.bloodType) : [];
  const birth = currentDonor ? parseISODate(currentDonor.birthDate) : null;

  return (
    <Screen>
      <Row>
        {currentDonor && <BloodBadge type={currentDonor.bloodType} size={56} />}
        <View style={{ flex: 1 }}>
          <H1>{currentUser.name}</H1>
          {currentDonor && birth && (
            <Body muted>
              {ageOn(birth, new Date())} años · {currentDonor.weightKg} kg
            </Body>
          )}
        </View>
      </Row>

      {currentDonor && (
        <>
          <Card>
            <Row>
              <View style={{ flex: 1 }}>
                <Body style={{ fontWeight: '600' }}>Recibir alertas</Body>
                <Body muted style={{ fontSize: 13 }}>
                  Solo te avisamos de solicitudes compatibles y cercanas.
                </Body>
              </View>
              <Switch
                value={currentDonor.available}
                onValueChange={(available) => dispatch({ type: 'updateDonor', userId: currentDonor.userId, changes: { available } })}
                trackColor={{ true: colors.primary }}
                accessibilityLabel="Recibir alertas"
              />
            </Row>
            <Body muted style={{ fontSize: 13 }}>
              Tu sangre {currentDonor.bloodType} puede ayudar a pacientes {compatibleRecipientsFor(currentDonor.bloodType).join(', ')}.
            </Body>
          </Card>

          <H2>Insignias</H2>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {badges.map((b) => (
              <View
                key={b.id}
                style={{
                  width: '48%',
                  flexGrow: 1,
                  padding: spacing.md,
                  borderRadius: 12,
                  backgroundColor: b.earned ? colors.primarySoft : colors.card,
                  borderWidth: 1,
                  borderColor: b.earned ? colors.primarySoft : colors.border,
                  opacity: b.earned ? 1 : 0.6,
                  gap: 4,
                }}
              >
                <Ionicons name={b.earned ? 'ribbon' : 'ribbon-outline'} size={22} color={b.earned ? colors.primary : colors.muted} />
                <Text style={{ fontWeight: '700', color: colors.text }}>{b.title}</Text>
                <Text style={{ fontSize: 12, color: colors.muted }}>{b.description}</Text>
              </View>
            ))}
          </View>

          <H2>Historial de donaciones</H2>
          {donations.length === 0 ? (
            <Empty icon="water-outline" text="Aún no tienes donaciones registradas." />
          ) : (
            <Card>
              {donations.map((d) => (
                <Row key={d.id} style={{ justifyContent: 'space-between' }}>
                  <Body>{institutionById(d.institutionId)?.name ?? 'Institución'}</Body>
                  <Body muted>{formatDate(d.date)}</Body>
                </Row>
              ))}
              <Body style={{ color: colors.success, fontWeight: '600' }}>
                Gracias: cada donación puede ayudar hasta a 3 personas.
              </Body>
            </Card>
          )}
          <Button title="Actualizar cuestionario" variant="secondary" icon="clipboard" onPress={() => router.push('/questionnaire')} />
        </>
      )}

      <Button title="¿Quién puede donarle a quién?" variant="secondary" icon="git-compare" onPress={() => router.push('/compatibility')} />
      <Button title="Cerrar sesión" variant="danger" icon="log-out" onPress={logout} />
      <Button
        title="Restablecer datos de demostración"
        variant="ghost"
        onPress={() => {
          resetDemo();
          router.replace('/login');
        }}
      />
    </Screen>
  );
}
