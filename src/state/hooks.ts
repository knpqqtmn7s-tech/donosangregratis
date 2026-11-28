import { useEffect, useState } from 'react';

import { DonorProfile } from '../data/types';
import { EligibilityCheck } from '../services/EligibilityService';
import { useStore } from './AppStore';

/** Consulta la elegibilidad de un donador a través del servicio (y su repositorio). */
export function useEligibility(donorId: string | null | undefined): EligibilityCheck | null {
  const { eligibilityService, state } = useStore();
  const donor = donorId ? state.donors[donorId] : undefined;
  // Se guarda junto con el perfil consultado para descartar resultados viejos.
  const [entry, setEntry] = useState<{ donor: DonorProfile; check: EligibilityCheck } | null>(null);

  useEffect(() => {
    if (!donorId || !donor) return;
    let cancelled = false;
    eligibilityService.checkDonor(donorId).then((check) => {
      if (!cancelled) setEntry({ donor, check });
    });
    return () => {
      cancelled = true;
    };
  }, [donorId, donor, eligibilityService]);

  return entry && donor && entry.donor === donor ? entry.check : null;
}
