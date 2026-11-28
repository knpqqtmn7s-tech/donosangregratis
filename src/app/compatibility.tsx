import { useState } from 'react';
import { Text, View } from 'react-native';

import { BLOOD_TYPES, BloodType, canDonate, compatibleDonorsFor, compatibleRecipientsFor } from '../domain/bloodTypes';
import { Body, BloodTypePicker, Card, H2, Screen } from '../ui/components';
import { colors } from '../ui/theme';

/** Herramienta educativa: la familia normalmente no conoce estas reglas. */
export default function Compatibility() {
  const [type, setType] = useState<BloodType>('O-');

  return (
    <Screen>
      <BloodTypePicker value={type} onChange={setType} label="Elige un tipo de sangre" />
      <Card>
        <H2>Un paciente {type} puede recibir de</H2>
        <Body style={{ color: colors.primary, fontWeight: '700', fontSize: 18 }}>{compatibleDonorsFor(type).join('  ')}</Body>
        <H2>Un donador {type} puede donar a</H2>
        <Body style={{ color: colors.success, fontWeight: '700', fontSize: 18 }}>{compatibleRecipientsFor(type).join('  ')}</Body>
      </Card>

      <Card>
        <H2>Tabla completa (glóbulos rojos)</H2>
        <Body muted style={{ fontSize: 12 }}>Filas: donador · Columnas: paciente</Body>
        <View>
          <View style={{ flexDirection: 'row' }}>
            <Cell text="" header />
            {BLOOD_TYPES.map((r) => (
              <Cell key={r} text={r} header />
            ))}
          </View>
          {BLOOD_TYPES.map((d) => (
            <View key={d} style={{ flexDirection: 'row' }}>
              <Cell text={d} header />
              {BLOOD_TYPES.map((r) => (
                <Cell key={r} text={canDonate(d, r) ? '●' : ''} ok={canDonate(d, r)} highlight={d === type || r === type} />
              ))}
            </View>
          ))}
        </View>
      </Card>
      <Body muted style={{ fontSize: 12 }}>
        Referencia general ABO/Rh. Plaquetas y plasma siguen reglas distintas; el banco de sangre siempre confirma la
        compatibilidad con pruebas de laboratorio.
      </Body>
    </Screen>
  );
}

function Cell({ text, header, ok, highlight }: { text: string; header?: boolean; ok?: boolean; highlight?: boolean }) {
  return (
    <View
      style={{
        flex: 1,
        aspectRatio: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: highlight ? colors.primarySoft : 'transparent',
        borderWidth: 0.5,
        borderColor: colors.border,
      }}
    >
      <Text style={{ fontSize: header ? 11 : 14, fontWeight: header ? '700' : '400', color: ok ? colors.primary : colors.text }}>{text}</Text>
    </View>
  );
}
