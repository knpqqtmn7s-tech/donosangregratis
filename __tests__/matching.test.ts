import { findMatchingDonors, MatchableDonor } from '../src/domain/matching';

/** Pruebas adicionales (fuera de los 22 casos): filtro de alertas a donadores. */
const TODAY = new Date(2026, 10, 21);
const clock = { now: () => TODAY };
const hospital = { lat: 32.5149, lng: -117.0382 };

const donor = (overrides: Partial<MatchableDonor>): MatchableDonor => ({
  userId: 'x',
  bloodType: 'O-',
  birthDate: '1995-05-10',
  weightKg: 70,
  lastTattooOrPiercing: null,
  lastSurgery: null,
  lastDonation: null,
  location: { lat: 32.52, lng: -117.03 },
  available: true,
  ...overrides,
});

describe('Emparejamiento de donadores', () => {
  test('solo avisa a donadores compatibles, cercanos, disponibles y aptos', () => {
    const donors = [
      donor({ userId: 'ok' }),
      donor({ userId: 'incompatible', bloodType: 'AB+' }),
      donor({ userId: 'lejos', location: { lat: 32.0, lng: -116.0 } }),
      donor({ userId: 'no-disponible', available: false }),
      donor({ userId: 'dono-hace-poco', lastDonation: '2026-11-01' }),
    ];
    const matches = findMatchingDonors('A+', hospital, donors, clock);
    expect(matches.map((m) => m.donor.userId)).toEqual(['ok']);
  });

  test('ordena por distancia', () => {
    const donors = [
      donor({ userId: 'lejos', location: { lat: 32.58, lng: -117.03 } }),
      donor({ userId: 'cerca', location: { lat: 32.515, lng: -117.038 } }),
    ];
    expect(findMatchingDonors('O-', hospital, donors, clock).map((m) => m.donor.userId)).toEqual([
      'cerca',
      'lejos',
    ]);
  });
});
