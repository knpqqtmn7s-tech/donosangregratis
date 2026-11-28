import { router } from 'expo-router';
import { View } from 'react-native';

import { useStore } from '../../state/AppStore';
import { Body, Button, Card, Empty, H2, Notice, Pill, Row, Screen, BloodBadge } from '../../ui/components';
import { formatDate } from '../../domain/dates';

/** Validación obligatoria: ninguna solicitud se publica sin aprobación de la institución. */
export default function Validate() {
  const { state, currentUser, dispatch, userById } = useStore();
  if (currentUser?.role !== 'institution') {
    return (
      <Screen>
        <Empty icon="lock-closed-outline" text="Solo las instituciones de salud verificadas pueden validar solicitudes." />
      </Screen>
    );
  }

  const own = state.requests.filter((r) => r.institutionId === currentUser.institutionId);
  const pending = own.filter((r) => r.status === 'pending');
  const reported = own.filter((r) => r.reports.length > 0 && r.status === 'active');

  return (
    <Screen>
      <Notice icon="shield-checkmark">
        Confirma que el paciente se atiende en tu institución antes de aprobar. Al aprobar, se avisa a donadores
        compatibles y cercanos.
      </Notice>

      <H2>Por validar</H2>
      {pending.length === 0 && <Empty icon="checkmark-done-outline" text="No hay solicitudes pendientes." />}
      {pending.map((r) => (
        <Card key={r.id}>
          <Row>
            <BloodBadge type={r.bloodType} />
            <View style={{ flex: 1 }}>
              <Body style={{ fontWeight: '700' }}>
                {r.component} · {r.unitsNeeded} unidades
              </Body>
              <Body muted>
                Enviada por {userById(r.createdBy)?.name ?? 'usuario'} · {formatDate(r.createdAt)}
              </Body>
            </View>
            {r.urgency === 'urgente' && <Pill label="Urgente" tone="red" />}
          </Row>
          {r.note ? <Body>{r.note}</Body> : null}
          <Row>
            <View style={{ flex: 1 }}>
              <Button title="Rechazar" variant="danger" onPress={() => dispatch({ type: 'validateRequest', requestId: r.id, approve: false })} />
            </View>
            <View style={{ flex: 1 }}>
              <Button title="Aprobar" icon="checkmark" onPress={() => dispatch({ type: 'validateRequest', requestId: r.id, approve: true })} />
            </View>
          </Row>
        </Card>
      ))}

      <H2>Reportes de moderación</H2>
      {reported.length === 0 && <Empty icon="flag-outline" text="Sin reportes." />}
      {reported.map((r) => (
        <Card key={r.id}>
          <Body style={{ fontWeight: '700' }}>
            Solicitud {r.bloodType} · {r.reports.length} reporte(s)
          </Body>
          {r.reports.map((rep, i) => (
            <Body key={i} muted>
              • {rep.reason}
            </Body>
          ))}
          <Row>
            <View style={{ flex: 1 }}>
              <Button title="Ver" variant="secondary" onPress={() => router.push({ pathname: '/request/[id]', params: { id: r.id } })} />
            </View>
            <View style={{ flex: 1 }}>
              <Button title="Cancelar solicitud" variant="danger" onPress={() => dispatch({ type: 'setRequestStatus', requestId: r.id, status: 'cancelled' })} />
            </View>
          </Row>
        </Card>
      ))}
    </Screen>
  );
}
