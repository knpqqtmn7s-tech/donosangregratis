import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { BloodRequest } from '../data/types';
import { requestProgress } from '../state/reducer';
import { useStore } from '../state/AppStore';
import { BloodBadge, Body, Card, Pill, ProgressBar, Row } from './components';
import { colors } from './theme';

export const STATUS_LABEL: Record<BloodRequest['status'], { label: string; tone: 'neutral' | 'red' | 'green' | 'amber' | 'blue' }> = {
  pending: { label: 'Por validar', tone: 'amber' },
  active: { label: 'Activa', tone: 'blue' },
  fulfilled: { label: 'Cubierta', tone: 'green' },
  rejected: { label: 'Rechazada', tone: 'neutral' },
  cancelled: { label: 'Cancelada', tone: 'neutral' },
};

export function RequestCard({ request, distanceKm }: { request: BloodRequest; distanceKm?: number }) {
  const { institutionById } = useStore();
  const inst = institutionById(request.institutionId);
  const p = requestProgress(request);
  const status = STATUS_LABEL[request.status];

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/request/[id]', params: { id: request.id } })}
      style={({ pressed }) => pressed && { opacity: 0.85 }}
    >
      <Card>
        <Row>
          <BloodBadge type={request.bloodType} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text }}>{inst?.name ?? 'Institución'}</Text>
            <Body muted>
              {request.component} · {request.unitsNeeded} unidades
              {distanceKm !== undefined ? ` · ${distanceKm.toFixed(1)} km` : ''}
            </Body>
          </View>
        </Row>
        <Row style={{ gap: 6 }}>
          <Pill label={status.label} tone={status.tone} />
          {request.urgency === 'urgente' && <Pill label="Urgente" tone="red" />}
        </Row>
        {request.status !== 'pending' && request.status !== 'rejected' && (
          <View style={{ gap: 4 }}>
            <ProgressBar value={p.donated / request.unitsNeeded} />
            <Body muted style={{ fontSize: 13 }}>
              {p.donated} de {request.unitsNeeded} unidades · {p.accepted} aceptaron · faltan {p.remaining}
            </Body>
          </View>
        )}
      </Card>
    </Pressable>
  );
}
