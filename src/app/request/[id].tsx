import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { ResponseStatus } from '../../data/types';
import { canDonate } from '../../domain/bloodTypes';
import { formatDate } from '../../domain/dates';
import { distanceKm } from '../../domain/matching';
import { useStore } from '../../state/AppStore';
import { useEligibility } from '../../state/hooks';
import { requestProgress } from '../../state/reducer';
import {
  BloodBadge,
  Body,
  Button,
  Card,
  Choice,
  Empty,
  H1,
  H2,
  MedicalDisclaimer,
  Notice,
  Pill,
  ProgressBar,
  Row,
  Screen,
  Stat,
} from '../../ui/components';
import { STATUS_LABEL } from '../../ui/RequestCard';
import { colors } from '../../ui/theme';

const RESPONSE_LABEL: Record<ResponseStatus, string> = {
  accepted: 'En camino',
  cancelled: 'Canceló',
  attended: 'Llegó',
  donated: 'Donó',
  deferred: 'No apto en valoración',
};

const REPORT_REASONS = ['Solicitud falsa', 'Piden dinero', 'Venta de sangre', 'Otro'] as const;

export default function RequestDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, currentUser, currentDonor, dispatch, institutionById, userById } = useStore();
  const eligibility = useEligibility(currentDonor?.userId);
  const [reportReason, setReportReason] = useState<(typeof REPORT_REASONS)[number] | null>(null);
  const [reported, setReported] = useState(false);

  const request = state.requests.find((r) => r.id === id);
  if (!request || !currentUser) {
    return (
      <Screen>
        <Empty icon="alert-circle-outline" text="No encontramos esta solicitud." />
      </Screen>
    );
  }

  const inst = institutionById(request.institutionId);
  const p = requestProgress(request);
  const status = STATUS_LABEL[request.status];
  const isOwnerInstitution = currentUser.role === 'institution' && currentUser.institutionId === request.institutionId;
  const isCreator = request.createdBy === currentUser.id;
  const myResponse = currentDonor ? request.responses.find((r) => r.donorId === currentDonor.userId) : undefined;

  const compatible = currentDonor ? canDonate(currentDonor.bloodType, request.bloodType) : false;
  const eligible = eligibility?.status === 'ok' && eligibility.result.eligible;
  const km = currentDonor && inst ? distanceKm(currentDonor.location, inst.location) : null;

  return (
    <Screen>
      <Stack.Screen options={{ title: `Solicitud ${request.bloodType}` }} />
      <Row>
        <BloodBadge type={request.bloodType} size={56} />
        <View style={{ flex: 1, gap: 2 }}>
          <H1>{inst?.name ?? 'Institución'}</H1>
          <Body muted>
            {inst?.address}
            {km !== null ? ` · ${km.toFixed(1)} km de ti` : ''}
          </Body>
        </View>
      </Row>
      <Row style={{ gap: 6, flexWrap: 'wrap' }}>
        <Pill label={status.label} tone={status.tone} />
        {request.urgency === 'urgente' && <Pill label="Urgente" tone="red" />}
        {inst?.verified && <Pill label="Institución verificada" tone="green" />}
        <Pill label={request.component} />
      </Row>
      {request.note ? <Body>{request.note}</Body> : null}
      <Body muted style={{ fontSize: 13 }}>
        Publicada el {formatDate(request.createdAt)}
        {request.validatedAt ? ` · validada el ${formatDate(request.validatedAt)}` : ''}
      </Body>

      {request.status === 'pending' && (
        <Notice icon="time" tone="warning">
          Esta solicitud espera la validación de la institución. Aún no se avisa a donadores.
        </Notice>
      )}

      {/* Tablero de seguimiento */}
      {request.status !== 'pending' && request.status !== 'rejected' && (
        <Card>
          <H2>Seguimiento</H2>
          <ProgressBar value={p.donated / request.unitsNeeded} />
          <Row>
            <Stat value={p.accepted} label="Aceptaron" />
            <Stat value={p.attended} label="Acudieron" />
            <Stat value={p.donated} label="Donaron" tone={colors.success} />
            <Stat value={p.remaining} label="Faltan" tone={colors.primary} />
          </Row>
          {p.cancelled > 0 && <Body muted style={{ fontSize: 13 }}>{p.cancelled} donador(es) cancelaron.</Body>}
        </Card>
      )}

      {/* Acciones del donador */}
      {currentDonor && request.status === 'active' && (
        <Card>
          <H2>¿Puedes ayudar?</H2>
          {!compatible && (
            <Notice icon="close-circle" tone="warning">
              Tu tipo {currentDonor.bloodType} no es compatible con {request.bloodType} para glóbulos rojos.
            </Notice>
          )}
          {compatible && eligibility?.status === 'ok' && !eligible && (
            <Notice icon="time" tone="warning">
              Por ahora no puedes donar: {eligibility.result.reasons.map((r) => r.message).join(' ')}
            </Notice>
          )}
          {eligibility?.status === 'error' && <Notice icon="cloud-offline" tone="warning">{eligibility.message}</Notice>}

          {(!myResponse || myResponse.status === 'cancelled') && (
            <Button
              title="Acepto, voy a donar"
              icon="heart"
              disabled={!compatible || !eligible}
              onPress={() => dispatch({ type: 'respond', requestId: request.id, donorId: currentDonor.userId, status: 'accepted' })}
            />
          )}
          {myResponse?.status === 'accepted' && (
            <>
              <Notice icon="checkmark-circle" tone="success">
                ¡Gracias! Acude a {inst?.name} con identificación oficial, bien hidratado y sin ayuno prolongado. El
                personal hará tu valoración.
              </Notice>
              <Button
                title="Ya no podré asistir"
                variant="danger"
                onPress={() => dispatch({ type: 'respond', requestId: request.id, donorId: currentDonor.userId, status: 'cancelled' })}
              />
            </>
          )}
          {myResponse && ['attended', 'donated', 'deferred'].includes(myResponse.status) && (
            <Notice icon="heart" tone="success">
              {myResponse.status === 'donated'
                ? '¡Tu donación quedó registrada! Gracias por ayudar a salvar vidas.'
                : myResponse.status === 'deferred'
                  ? 'El personal médico determinó que hoy no podías donar. Gracias por acudir.'
                  : 'Registramos tu llegada. ¡Gracias!'}
            </Notice>
          )}
          <MedicalDisclaimer />
        </Card>
      )}

      {/* Acciones de la institución */}
      {isOwnerInstitution && (
        <Card>
          <H2>Donadores</H2>
          {request.responses.length === 0 && <Body muted>Aún nadie ha respondido.</Body>}
          {request.responses.map((r) => {
            const donor = state.donors[r.donorId];
            return (
              <View key={r.donorId} style={{ gap: 6, paddingVertical: 6, borderTopWidth: 1, borderTopColor: colors.border }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Body style={{ fontWeight: '600' }}>
                    {userById(r.donorId)?.name ?? 'Donador'} · {donor?.bloodType}
                  </Body>
                  <Pill label={RESPONSE_LABEL[r.status]} tone={r.status === 'donated' ? 'green' : r.status === 'cancelled' ? 'neutral' : 'blue'} />
                </Row>
                {(r.status === 'accepted' || r.status === 'attended') && request.status === 'active' && (
                  <Row>
                    {r.status === 'accepted' && (
                      <View style={{ flex: 1 }}>
                        <Button title="Llegó" variant="secondary" onPress={() => dispatch({ type: 'respond', requestId: request.id, donorId: r.donorId, status: 'attended' })} />
                      </View>
                    )}
                    <View style={{ flex: 1 }}>
                      <Button title="Donó" onPress={() => dispatch({ type: 'recordDonation', requestId: request.id, donorId: r.donorId })} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Button title="No apto" variant="danger" onPress={() => dispatch({ type: 'respond', requestId: request.id, donorId: r.donorId, status: 'deferred' })} />
                    </View>
                  </Row>
                )}
              </View>
            );
          })}
          {request.status === 'active' && (
            <Row>
              <View style={{ flex: 1 }}>
                <Button title="Marcar cubierta" variant="secondary" onPress={() => dispatch({ type: 'setRequestStatus', requestId: request.id, status: 'fulfilled' })} />
              </View>
              <View style={{ flex: 1 }}>
                <Button title="Cancelar" variant="danger" onPress={() => dispatch({ type: 'setRequestStatus', requestId: request.id, status: 'cancelled' })} />
              </View>
            </Row>
          )}
        </Card>
      )}

      {isCreator && !isOwnerInstitution && (request.status === 'pending' || request.status === 'active') && (
        <Button title="Cancelar mi solicitud" variant="danger" onPress={() => dispatch({ type: 'setRequestStatus', requestId: request.id, status: 'cancelled' })} />
      )}

      {/* Reporte y moderación */}
      {!isOwnerInstitution && !isCreator && request.status === 'active' && (
        <Card>
          <H2>Reportar esta solicitud</H2>
          {reported ? (
            <Notice icon="flag" tone="success">Gracias. La institución revisará tu reporte.</Notice>
          ) : (
            <>
              <Body muted style={{ fontSize: 13 }}>
                Donar sangre es gratuito. Si alguien te pide dinero o intenta vender sangre, repórtalo.
              </Body>
              <Choice options={REPORT_REASONS} value={reportReason} onChange={setReportReason} />
              <Button
                title="Enviar reporte"
                variant="danger"
                icon="flag"
                disabled={!reportReason}
                onPress={() => {
                  if (!reportReason) return;
                  dispatch({ type: 'report', requestId: request.id, reason: reportReason });
                  setReported(true);
                }}
              />
            </>
          )}
        </Card>
      )}
    </Screen>
  );
}
