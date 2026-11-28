# VitalDrop

App móvil (React Native + Expo) para pedir donadores voluntarios de sangre. Conecta a hospitales y bancos de
sangre con donadores compatibles, cercanos y aptos.

> Versión piloto: usa datos simulados en memoria (persistidos en el dispositivo). No hay servidor, GPS ni
> notificaciones push todavía.

## Cómo correrla

```bash
npm install
npm start          # abre Expo; escanea el QR con Expo Go, o presiona i (iOS) / a (Android) / w (web)
npm test           # pruebas unitarias (Jest)
npm run typecheck  # TypeScript
npm run lint       # ESLint
```

## Funciones

| Función (documentos del proyecto) | Dónde |
| --- | --- |
| Registro del donador (tipo de sangre, última donación, aviso de privacidad) | `src/app/register.tsx` |
| Cuestionario de elegibilidad con todos los motivos de rechazo | `src/app/questionnaire.tsx`, `src/domain/eligibility.ts` |
| Compatibilidad automática ABO/Rh | `src/domain/bloodTypes.ts`, `src/app/compatibility.tsx` |
| Alertas solo a donadores compatibles, cercanos (15 km), disponibles y aptos | `src/domain/matching.ts`, `src/app/(tabs)/index.tsx` |
| Solicitudes validadas por una institución antes de publicarse | `src/app/request/new.tsx`, `src/app/(tabs)/validate.tsx` |
| Tablero de seguimiento (aceptaron, acudieron, donaron, faltan) | `src/app/request/[id].tsx` |
| Bloqueo por donación reciente y recordatorio de cuándo volver a donar | `src/domain/eligibility.ts` (`nextEligibleDate`) |
| Historial, insignias y agradecimiento | `src/app/(tabs)/profile.tsx`, `src/domain/badges.ts` |
| Botón de reporte y moderación (venta de sangre, cobros, solicitudes falsas) | `src/app/request/[id].tsx` |

Cuentas de demostración en la pantalla de inicio: donadora (Ana, O-), donador (Carlos, A+, donó hoy y está
bloqueado), familiar solicitante e institución (Hospital Demo Norte).

## Arquitectura

```
src/
  app/        pantallas (Expo Router)
  domain/     reglas puras y probadas: compatibilidad, elegibilidad, emparejamiento, insignias
  services/   EligibilityService + interfaz DonorRepository (Firebase o AWS se conectan aquí)
  state/      store local (useReducer + AsyncStorage)
  data/       tipos y datos de demostración
  ui/         componentes
__tests__/    pruebas unitarias
```

## Plan de pruebas (documento «Observaciones y control»)

Los 22 casos se implementaron en Jest con los mismos IDs (en lugar de `flutter_test`/`mocktail`):

- `__tests__/compatibility.test.ts`: CT-01 a CT-08
- `__tests__/eligibility.test.ts`: CE-01 a CE-11 (reloj simulado fijo el 21/11/2026)
- `__tests__/eligibilityService.test.ts`: CM-01 a CM-03 (repositorio simulado con `jest.fn`)

Además hay pruebas extra marcadas como «fuera de los 22 casos»: control cruzado de la tabla, periodo entre
donaciones y emparejamiento.

Equivalencia de las evidencias de compilación:

| Documento (Flutter) | VitalDrop (Expo) |
| --- | --- |
| `flutter doctor` | `npx expo-doctor` |
| `flutter pub get` | `npm install` |
| `flutter analyze` | `npm run lint` y `npm run typecheck` |
| `flutter test` | `npm test` |
| `flutter test --coverage` | `npm test -- --coverage` |
| `flutter build apk --debug` | `npx expo run:android` (o `npx eas-cli build -p android --profile preview`) |
| `flutter run` | `npm start` |

## Observaciones abiertas

- **O-01**: el nombre quedó unificado como VitalDrop.
- **O-03**: al cumplir el plazo completo (12 meses de tatuaje, 6 de cirugía) el mismo día ya es apto. Falta
  confirmarlo con asesoría médica.
- **O-04**: el periodo entre donaciones es **90 días, provisional**. Falta confirmarlo con asesoría médica.
- **O-05**: todos los límites viven en `DEFAULT_RULES` (`src/domain/eligibility.ts`) y son configurables.
- **NOM-253-SSA1-2012, 6.3**: las solicitudes se presentan como necesidades de la institución y la sangre se
  dona a su banco, no como donación dirigida a un paciente.
- Los documentos del proyecto todavía dicen Flutter. Hay que actualizarlos a React Native + Expo.
