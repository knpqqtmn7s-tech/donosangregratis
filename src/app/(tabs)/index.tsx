import { router } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';

import { DonorProfile, User } from '../../data/types';
import { formatDate } from '../../domain/dates';
import { systemClock } from '../../domain/eligibility';
import { findMatchingDonors } from '../../domain/matching';
import { useStore } from '../../state/AppStore';
import { useEligibility } from '../../state/hooks';
import { requestProgress } from '../../state/reducer';
import { Body, Button, Card, Empty, H1, H2, MedicalDisclaimer, Notice, Pill, Row, Screen, Stat } from '../../ui/components';
import { RequestCard } from '../../ui/RequestCard';
import { colors } from '../../ui/theme';

export default function Home() {
  const { currentUser, currentDonor } = useStore();
  if (!currentUser) return null;
  if (currentUser.role === 'donor' && currentDonor) return <DonorHome user={currentUser} donor={currentDonor} />;
  if (currentUser.role === 'institution') return <InstitutionHome user={currentUser} />;
  return <RequesterHome user={currentUser} />;
}

function DonorHome({ user, donor }: { user: User; donor: DonorProfile }) {
  const { state, institutionById } = useStore();
  const check = useEligibility(donor.userId);

  // Alertas: solicitudes activas donde este donador es compatible, cercano y apto.
  const alerts = useMemo(
    () =>
      state.requests
        .filter((r) => r.status === 'active')
        .flatMap((r) => {
          const inst = institutionById(r.institutionId);
          if (!inst) return [];
          const [match] = findMatchingDonors(r.bloodType, inst.location, [donor], systemClock);
          return match ? [{ request: r, distanceKm: match.distanceKm }] : [];
        }),
    [state.requests, donor, institutionById],
  );

  return (
    <Screen>
      <H1>Hola, {user.name.split(' ')[0]}</H1>

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <H2>Tu estado para donar</H2>
          {check?.status === 'ok' && (
            <Pill label={check.result.eligible ? 'Puedes donar' : 'Por ahora no'} tone={check.result.eligible ? 'green' : 'amber'} />
          )}
        </Row>
        {check === null && <Body muted>Revisando…</Body>}
        {check?.status === 'error' && <Notice icon="cloud-offline" tone="warning">{check.message}</Notice>}
        {check?.status === 'ok' && check.result.eligible && (
          <Body>Según tu cuestionario puedes donar. Te avisaremos cuando una institución cercana necesite tu tipo.</Body>
        )}
        {check?.status === 'ok' && !check.result.eligible && (
          <View style={{ gap: 4 }}>
            {check.result.reasons.map((r) => (
              <Body key={r.code}>• {r.message}</Body>
            ))}
            {check.result.nextEligibleDate && (
              <Body style={{ fontWeight: '600', color: colors.success }}>
                Podrás volver a donar a partir del {formatDate(check.result.nextEligibleDate)}.
              </Body>
            )}
          </View>
        )}
        {!donor.available && (
          <Notice icon="notifications-off" tone="warning">
            Pausaste tus alertas. Actívalas desde tu perfil cuando quieras volver a recibirlas.
          </Notice>
        )}
        <Button title="Actualizar cuestionario" variant="secondary" icon="clipboard" onPress={() => router.push('/questionnaire')} />
      </Card>

      <H2>Alertas para ti</H2>
      {alerts.length === 0 ? (
        <Empty icon="notifications-outline" text="No hay solicitudes compatibles cerca de ti en este momento." />
      ) : (
        alerts.map((a) => <RequestCard key={a.request.id} request={a.request} distanceKm={a.distanceKm} />)
      )}
      <MedicalDisclaimer />
    </Screen>
  );
}

function RequesterHome({ user }: { user: User }) {
  const { state } = useStore();
  const mine = state.requests.filter((r) => r.createdBy === user.id);

  return (
    <Screen>
      <H1>Hola, {user.name}</H1>
      <Body muted>
        Envía la necesidad de sangre a la institución donde se atiende el paciente. La institución la valida antes de
        avisar a donadores compatibles.
      </Body>
      <Button title="Nueva solicitud" icon="add-circle" onPress={() => router.push('/request/new')} />
      <Notice icon="information-circle">
        Las donaciones llegan al banco de sangre de la institución y ayudan a reponer su reserva para todos los
        pacientes; no son donaciones dirigidas (NOM-253-SSA1-2012).
      </Notice>
      <H2>Mis solicitudes</H2>
      {mine.length === 0 ? (
        <Empty icon="document-text-outline" text="Aún no has enviado solicitudes." />
      ) : (
        mine.map((r) => <RequestCard key={r.id} request={r} />)
      )}
    </Screen>
  );
}

function InstitutionHome({ user }: { user: User }) {
  const { state, institutionById } = useStore();
  const inst = user.institutionId ? institutionById(user.institutionId) : undefined;
  const own = state.requests.filter((r) => r.institutionId === user.institutionId);
  const active = own.filter((r) => r.status === 'active');
  const pending = own.filter((r) => r.status === 'pending');
  const totals = active.reduce(
    (acc, r) => {
      const p = requestProgress(r);
      return { accepted: acc.accepted + p.accepted, remaining: acc.remaining + p.remaining };
    },
    { accepted: 0, remaining: 0 },
  );

  return (
    <Screen>
      <H1>{inst?.name ?? 'Institución'}</H1>
      <Row>
        {inst?.verified && <Pill label="Institución verificada" tone="green" />}
        <Pill label={user.name} />
      </Row>
      <Card>
        <Row>
          <Stat value={active.length} label="Solicitudes activas" />
          <Stat value={pending.length} label="Por validar" tone={pending.length ? colors.warning : colors.text} />
          <Stat value={totals.accepted} label="Donadores en camino" />
          <Stat value={totals.remaining} label="Unidades faltantes" tone={colors.primary} />
        </Row>
      </Card>
      <Row>
        <View style={{ flex: 1 }}>
          <Button title="Publicar necesidad" icon="add-circle" onPress={() => router.push('/request/new')} />
        </View>
        {pending.length > 0 && (
          <View style={{ flex: 1 }}>
            <Button title={`Validar (${pending.length})`} variant="secondary" onPress={() => router.push('/validate')} />
          </View>
        )}
      </Row>
      <H2>Solicitudes activas</H2>
      {active.length === 0 ? (
        <Empty icon="water-outline" text="No hay solicitudes activas." />
      ) : (
        active.map((r) => <RequestCard key={r.id} request={r} />)
      )}
    </Screen>
  );
}
