import { useState } from 'react';
import { View } from 'react-native';

import { DonorProfile } from '../data/types';
import { BloodType } from '../domain/bloodTypes';
import { parseISODate, toISODate } from '../domain/dates';
import { Body, BloodTypePicker, Button, Field } from './components';
import { spacing } from './theme';

export type HealthValues = Pick<
  DonorProfile,
  'bloodType' | 'birthDate' | 'weightKg' | 'lastTattooOrPiercing' | 'lastSurgery' | 'lastDonation'
>;

/**
 * Formulario de datos de salud del donador (registro y cuestionario).
 * Fechas en AAAA-MM-DD; vacío significa "nunca".
 */
export function HealthForm({
  initial,
  submitLabel,
  onSubmit,
  allowBloodTypeChange = true,
}: {
  initial?: Partial<HealthValues>;
  submitLabel: string;
  onSubmit: (values: HealthValues) => void;
  allowBloodTypeChange?: boolean;
}) {
  const [bloodType, setBloodType] = useState<BloodType | null>(initial?.bloodType ?? null);
  const [birthDate, setBirthDate] = useState(initial?.birthDate ?? '');
  const [weight, setWeight] = useState(initial?.weightKg ? String(initial.weightKg) : '');
  const [tattoo, setTattoo] = useState(initial?.lastTattooOrPiercing ?? '');
  const [surgery, setSurgery] = useState(initial?.lastSurgery ?? '');
  const [donation, setDonation] = useState(initial?.lastDonation ?? '');
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    const today = new Date();
    const optionalDate = (v: string, label: string): string | null | false => {
      if (!v.trim()) return null;
      const d = parseISODate(v);
      if (!d) {
        setError(`${label}: usa el formato AAAA-MM-DD.`);
        return false;
      }
      if (d > today) {
        setError(`${label}: la fecha no puede estar en el futuro.`);
        return false;
      }
      return toISODate(d);
    };

    if (!bloodType) return setError('Selecciona tu tipo de sangre.');
    const birth = parseISODate(birthDate);
    if (!birth || birth > today) return setError('Fecha de nacimiento: usa el formato AAAA-MM-DD.');
    const w = Number(weight.replace(',', '.'));
    if (!Number.isFinite(w) || w <= 0 || w > 400) return setError('Escribe tu peso en kilogramos.');

    const t = optionalDate(tattoo, 'Último tatuaje o perforación');
    if (t === false) return;
    const s = optionalDate(surgery, 'Última cirugía');
    if (s === false) return;
    const dn = optionalDate(donation, 'Última donación');
    if (dn === false) return;

    setError(null);
    onSubmit({
      bloodType,
      birthDate: toISODate(birth),
      weightKg: w,
      lastTattooOrPiercing: t,
      lastSurgery: s,
      lastDonation: dn,
    });
  };

  return (
    <View style={{ gap: spacing.md }}>
      {allowBloodTypeChange && <BloodTypePicker value={bloodType} onChange={setBloodType} />}
      <Field
        label="Fecha de nacimiento"
        placeholder="AAAA-MM-DD"
        value={birthDate}
        onChangeText={setBirthDate}
        autoCapitalize="none"
        keyboardType="numbers-and-punctuation"
      />
      <Field label="Peso (kg)" placeholder="Ej. 65" value={weight} onChangeText={setWeight} keyboardType="decimal-pad" />
      <Field
        label="Último tatuaje o perforación"
        placeholder="AAAA-MM-DD"
        hint="Déjalo vacío si nunca te has hecho uno."
        value={tattoo}
        onChangeText={setTattoo}
        autoCapitalize="none"
        keyboardType="numbers-and-punctuation"
      />
      <Field
        label="Última cirugía"
        placeholder="AAAA-MM-DD"
        hint="Déjalo vacío si nunca has tenido una."
        value={surgery}
        onChangeText={setSurgery}
        autoCapitalize="none"
        keyboardType="numbers-and-punctuation"
      />
      <Field
        label="Última donación de sangre"
        placeholder="AAAA-MM-DD"
        hint="Déjalo vacío si nunca has donado."
        value={donation}
        onChangeText={setDonation}
        autoCapitalize="none"
        keyboardType="numbers-and-punctuation"
      />
      {error && <Body style={{ color: '#8E1B1B' }}>{error}</Body>}
      <Button title={submitLabel} onPress={submit} />
    </View>
  );
}
