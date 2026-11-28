import { router } from 'expo-router';
import { useState } from 'react';
import { Switch, View } from 'react-native';

import { useStore } from '../state/AppStore';
import { Body, Card, Field, H2, Notice, Row, Screen } from '../ui/components';
import { HealthForm } from '../ui/HealthForm';
import { colors, spacing } from '../ui/theme';

/** Ubicación aproximada de la ciudad piloto (sin GPS en esta versión). */
const PILOT_CITY = { lat: 32.5149, lng: -117.0382 };

export default function Register() {
  const { dispatch } = useStore();
  const [name, setName] = useState('');
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <Screen>
      <Body muted>
        Tu información se usa solo para avisarte cuando una institución cercana necesita tu tipo de sangre. Tu
        ubicación se guarda de forma aproximada.
      </Body>
      <Field label="Nombre" placeholder="Tu nombre" value={name} onChangeText={setName} />

      <Card>
        <H2>Datos de salud</H2>
        <HealthForm
          submitLabel="Crear mi perfil de donador"
          onSubmit={(values) => {
            if (!name.trim()) return setError('Escribe tu nombre.');
            if (!privacyAccepted) return setError('Debes aceptar el aviso de privacidad para continuar.');
            setError(null);
            dispatch({
              type: 'registerDonor',
              name: name.trim(),
              profile: { ...values, location: PILOT_CITY, available: true },
            });
            router.replace('/(tabs)');
          }}
        />
      </Card>

      <Card>
        <Row>
          <Switch
            value={privacyAccepted}
            onValueChange={setPrivacyAccepted}
            trackColor={{ true: colors.primary }}
            accessibilityLabel="Acepto el aviso de privacidad"
          />
          <View style={{ flex: 1, gap: spacing.xs }}>
            <Body>Acepto el aviso de privacidad</Body>
            <Body muted style={{ fontSize: 13 }}>
              Tu tipo de sangre y datos de salud son datos personales sensibles (Ley Federal de Protección de Datos
              Personales). Solo las instituciones verificadas ven que eres compatible; nunca se comparten con
              terceros.
            </Body>
          </View>
        </Row>
      </Card>
      {error && <Notice icon="alert-circle" tone="warning">{error}</Notice>}
      <Notice icon="heart" tone="success">
        La donación es voluntaria y altruista: nadie puede cobrarte ni pagarte por donar.
      </Notice>
    </Screen>
  );
}
