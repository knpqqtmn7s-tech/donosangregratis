import { router } from 'expo-router';
import { useState } from 'react';

import { checkEligibility, EligibilityResult, systemClock } from '../domain/eligibility';
import { formatDate, parseISODate } from '../domain/dates';
import { useStore } from '../state/AppStore';
import { Body, Button, Card, Empty, H2, MedicalDisclaimer, Notice, Screen } from '../ui/components';
import { HealthForm } from '../ui/HealthForm';

export default function Questionnaire() {
  const { currentDonor, dispatch } = useStore();
  const [result, setResult] = useState<EligibilityResult | null>(null);

  if (!currentDonor) {
    return (
      <Screen>
        <Empty icon="person-outline" text="El cuestionario es para donadores registrados." />
      </Screen>
    );
  }

  return (
    <Screen>
      <Body muted>
        Responde con sinceridad: así evitamos que te traslades y te rechacen al llegar. Tus respuestas solo se usan
        para filtrar alertas.
      </Body>
      <MedicalDisclaimer />
      <Card>
        <H2>Tus datos</H2>
        <HealthForm
          initial={currentDonor}
          allowBloodTypeChange={false}
          submitLabel="Guardar y revisar"
          onSubmit={(values) => {
            dispatch({ type: 'updateDonor', userId: currentDonor.userId, changes: values });
            setResult(
              checkEligibility(
                {
                  birthDate: parseISODate(values.birthDate)!,
                  weightKg: values.weightKg,
                  lastTattooOrPiercing: parseISODate(values.lastTattooOrPiercing),
                  lastSurgery: parseISODate(values.lastSurgery),
                  lastDonation: parseISODate(values.lastDonation),
                },
                systemClock,
              ),
            );
          }}
        />
      </Card>

      {result && (
        <Card>
          <H2>Resultado</H2>
          {result.eligible ? (
            <Notice icon="checkmark-circle" tone="success">
              Según tus respuestas puedes donar. Recibirás alertas compatibles cerca de ti.
            </Notice>
          ) : (
            <>
              <Notice icon="time" tone="warning">Por ahora no puedes donar por estos motivos:</Notice>
              {result.reasons.map((r) => (
                <Body key={r.code}>• {r.message}</Body>
              ))}
              {result.nextEligibleDate && (
                <Body style={{ fontWeight: '600' }}>
                  Te recordaremos a partir del {formatDate(result.nextEligibleDate)}.
                </Body>
              )}
            </>
          )}
          <MedicalDisclaimer />
          <Button title="Listo" variant="secondary" onPress={() => router.back()} />
        </Card>
      )}
    </Screen>
  );
}
