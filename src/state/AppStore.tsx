import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useContext, useEffect, useMemo, useReducer, useState } from 'react';

import { createSeed } from '../data/seed';
import { DonorProfile, Institution, User } from '../data/types';
import { parseISODate } from '../domain/dates';
import { systemClock } from '../domain/eligibility';
import { DonorHealthRecord, DonorRepository, EligibilityService } from '../services/EligibilityService';
import { Action, AppState, reducer } from './reducer';

const STORAGE_KEY = 'vitaldrop:state:v1';

const initialState = (): AppState => ({ ...createSeed(), currentUserId: null });

interface StoreValue {
  state: AppState;
  dispatch: (action: Action) => void;
  hydrated: boolean;
  currentUser: User | null;
  currentDonor: DonorProfile | null;
  institutionById: (id: string) => Institution | undefined;
  userById: (id: string) => User | undefined;
  eligibilityService: EligibilityService;
  resetDemo: () => void;
}

const StoreContext = createContext<StoreValue | null>(null);

/**
 * Repositorio en memoria sobre el estado local. Implementa la misma interfaz que
 * usaría Firebase o AWS, así se puede reemplazar sin tocar la lógica.
 */
export class LocalDonorRepository implements DonorRepository {
  constructor(private readonly getState: () => AppState) {}

  async getDonorHealth(donorId: string): Promise<DonorHealthRecord> {
    const donor = this.getState().donors[donorId];
    const birthDate = parseISODate(donor?.birthDate);
    if (!donor || !birthDate) throw new Error(`Donador no encontrado: ${donorId}`);
    return {
      id: donorId,
      birthDate,
      weightKg: donor.weightKg,
      lastTattooOrPiercing: parseISODate(donor.lastTattooOrPiercing),
      lastSurgery: parseISODate(donor.lastSurgery),
      lastDonation: parseISODate(donor.lastDonation),
    };
  }
}

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, initialState);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) dispatch({ type: 'hydrate', state: JSON.parse(raw) as AppState });
      } catch {
        // Si no se puede leer, se arranca con los datos de demostración.
      } finally {
        setHydrated(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
  }, [state, hydrated]);

  const value = useMemo<StoreValue>(() => {
    const currentUser = state.users.find((u) => u.id === state.currentUserId) ?? null;
    const repository = new LocalDonorRepository(() => state);
    return {
      state,
      dispatch,
      hydrated,
      currentUser,
      currentDonor: currentUser ? state.donors[currentUser.id] ?? null : null,
      institutionById: (id) => state.institutions.find((i) => i.id === id),
      userById: (id) => state.users.find((u) => u.id === id),
      eligibilityService: new EligibilityService(repository, systemClock),
      resetDemo: () => dispatch({ type: 'hydrate', state: initialState() }),
    };
  }, [state, hydrated]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore debe usarse dentro de AppStoreProvider');
  return ctx;
}
