import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { Component, Urgency } from '../../data/types';
import { BloodType, compatibleDonorsFor } from '../../domain/bloodTypes';
import { systemClock } from '../../domain/eligibility';
import { findMatchingDonors } from '../../domain/matching';
import { useStore } from '../../state/AppStore';
import { Body, BloodTypePicker, Button, Card, Choice, Field, Notice, Screen } from '../../ui/components';
import { colors } from '../../ui/theme';

const COMPONENTS: readonly Component[] = ['Sangre total', 'Plaquetas', 'Plasma'];
const URGENCY: readonly Urgency[] = ['normal', 'urgente'];

export default function NewRequest() {
  const { state, currentUser, dispatch } = useStore();
  const isInstitution = currentUser?.role === 'institution';
  const verified = state.institutions.filter((i) => i.verified);

  const [institutionName, setInstitutionName] = useState<string | null>(
    isInstitution ? verified.find((i) => i.id === currentUser?.institutionId)?.name ?? null : null,
  );
  const [bloodType, setBloodType] = useState<BloodType | null>(null);
  const [component, setComponent] = useState<Component>('Sangre total');
  const [units, setUnits] = useState('2');
  const [urgency, setUrgency] = useState<Urgency>('normal');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const institution = verified.find((i) => i.name === institutionName);
  const reach =
    bloodType && institution
      ? findMatchingDonors(bloodType, institution.location, Object.values(state.donors), systemClock).length
      : null;

  const submit = () => {
    const n = Number(units);
    if (!institution) return setError('Elige la institución donde se atiende el paciente.');
    if (!bloodType) return setError('Selecciona el tipo de sangre requerido.');
    if (!Number.isInteger(n) || n < 1 || n > 20) return setError('Las unidades deben ser un número entre 1 y 20.');
    dispatch({
      type: 'createRequest',
      institutionId: institution.id,
      bloodType,
      component,
      unitsNeeded: n,
      urgency,
      note: note.trim(),
    });
    router.back();
  };

  return (
    <Screen>
      {!isInstitution && (
        <Notice icon="shield-checkmark">
          La institución debe validar tu solicitud antes de que se avise a donadores. Así evitamos fraudes y el cobro
          ilegal por sangre.
        </Notice>
      )}
      <Card>
        <Choice
          label="Institución"
          options={isInstitution ? verified.filter((i) => i.id === currentUser?.institutionId).map((i) => i.name) : verified.map((i) => i.name)}
          value={institutionName}
          onChange={setInstitutionName}
        />
        <BloodTypePicker label="Tipo de sangre del paciente" value={bloodType} onChange={setBloodType} />
        {bloodType && (
          <Body muted style={{ fontSize: 13 }}>
            Le pueden donar: <Text style={{ color: colors.primary, fontWeight: '700' }}>{compatibleDonorsFor(bloodType).join(', ')}</Text>.
            Buscaremos en todos estos grupos.
          </Body>
        )}
        <Choice label="Componente" options={COMPONENTS} value={component} onChange={setComponent} />
        <Field label="Unidades necesarias" value={units} onChangeText={setUnits} keyboardType="number-pad" />
        <Choice label="Urgencia" options={URGENCY} value={urgency} onChange={setUrgency} />
        <Field
          label="Nota (opcional)"
          placeholder="Información útil para los donadores"
          hint="No escribas el nombre ni datos médicos del paciente."
          value={note}
          onChangeText={setNote}
          multiline
        />
      </Card>
      {reach !== null && (
        <Notice icon="people" tone={reach > 0 ? 'success' : 'warning'}>
          {reach > 0
            ? `${reach} donador(es) compatibles, aptos y cercanos recibirían la alerta${isInstitution ? '' : ' una vez validada'}.`
            : 'Por ahora no hay donadores compatibles y aptos cerca. La solicitud quedará visible para nuevos registros.'}
        </Notice>
      )}
      {error && <Notice icon="alert-circle" tone="warning">{error}</Notice>}
      <Button title={isInstitution ? 'Publicar' : 'Enviar a validación'} icon="send" onPress={submit} />
    </Screen>
  );
}
