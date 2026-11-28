import { BloodType } from './bloodTypes';

export interface Badge {
  id: string;
  title: string;
  description: string;
  earned: boolean;
}

/** Insignias por participación: reconocen la donación repetida (sin incentivos económicos, NOM-253 4.10). */
export function computeBadges(donationCount: number, bloodType: BloodType | null): Badge[] {
  return [
    {
      id: 'primera',
      title: 'Primera gota',
      description: 'Completaste tu primera donación.',
      earned: donationCount >= 1,
    },
    {
      id: 'constante',
      title: 'Donador constante',
      description: '3 donaciones registradas.',
      earned: donationCount >= 3,
    },
    {
      id: 'heroe',
      title: 'Héroe de vida',
      description: '5 donaciones registradas.',
      earned: donationCount >= 5,
    },
    {
      id: 'universal',
      title: 'Donador universal',
      description: 'Donaste siendo O negativo, el tipo que le sirve a todos.',
      earned: donationCount >= 1 && bloodType === 'O-',
    },
  ];
}
