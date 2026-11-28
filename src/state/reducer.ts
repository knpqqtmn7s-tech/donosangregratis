import { BloodType } from '../domain/bloodTypes';
import { toISODate } from '../domain/dates';
import {
  AppData,
  BloodRequest,
  Component,
  DonorProfile,
  ResponseStatus,
  Urgency,
} from '../data/types';

export interface AppState extends AppData {
  currentUserId: string | null;
}

export type Action =
  | { type: 'hydrate'; state: AppState }
  | { type: 'login'; userId: string }
  | { type: 'logout' }
  | { type: 'registerDonor'; name: string; profile: Omit<DonorProfile, 'userId'> }
  | { type: 'updateDonor'; userId: string; changes: Partial<Omit<DonorProfile, 'userId'>> }
  | {
      type: 'createRequest';
      institutionId: string;
      bloodType: BloodType;
      component: Component;
      unitsNeeded: number;
      urgency: Urgency;
      note: string;
    }
  | { type: 'validateRequest'; requestId: string; approve: boolean }
  | { type: 'setRequestStatus'; requestId: string; status: BloodRequest['status'] }
  | { type: 'respond'; requestId: string; donorId: string; status: ResponseStatus }
  | { type: 'recordDonation'; requestId: string; donorId: string }
  | { type: 'report'; requestId: string; reason: string };

let counter = 0;
const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(counter++).toString(36)}`;

function updateRequest(state: AppState, id: string, fn: (r: BloodRequest) => BloodRequest): AppState {
  return { ...state, requests: state.requests.map((r) => (r.id === id ? fn(r) : r)) };
}

function setResponse(r: BloodRequest, donorId: string, status: ResponseStatus): BloodRequest {
  const updatedAt = new Date().toISOString();
  const exists = r.responses.some((x) => x.donorId === donorId);
  return {
    ...r,
    responses: exists
      ? r.responses.map((x) => (x.donorId === donorId ? { ...x, status, updatedAt } : x))
      : [...r.responses, { donorId, status, updatedAt }],
  };
}

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'hydrate':
      return action.state;

    case 'login':
      return { ...state, currentUserId: action.userId };

    case 'logout':
      return { ...state, currentUserId: null };

    case 'registerDonor': {
      const id = newId('u');
      return {
        ...state,
        currentUserId: id,
        users: [...state.users, { id, name: action.name, role: 'donor' }],
        donors: { ...state.donors, [id]: { ...action.profile, userId: id } },
      };
    }

    case 'updateDonor': {
      const current = state.donors[action.userId];
      if (!current) return state;
      return { ...state, donors: { ...state.donors, [action.userId]: { ...current, ...action.changes } } };
    }

    case 'createRequest': {
      const user = state.users.find((u) => u.id === state.currentUserId);
      if (!user) return state;
      // Solo una institución verificada publica directo; lo demás pasa por validación.
      const isOwnInstitution = user.role === 'institution' && user.institutionId === action.institutionId;
      const now = new Date().toISOString();
      const request: BloodRequest = {
        id: newId('r'),
        institutionId: action.institutionId,
        bloodType: action.bloodType,
        component: action.component,
        unitsNeeded: action.unitsNeeded,
        urgency: action.urgency,
        note: action.note,
        createdBy: user.id,
        createdAt: now,
        status: isOwnInstitution ? 'active' : 'pending',
        validatedAt: isOwnInstitution ? now : undefined,
        responses: [],
        reports: [],
      };
      return { ...state, requests: [request, ...state.requests] };
    }

    case 'validateRequest':
      return updateRequest(state, action.requestId, (r) =>
        r.status !== 'pending'
          ? r
          : {
              ...r,
              status: action.approve ? 'active' : 'rejected',
              validatedAt: new Date().toISOString(),
            },
      );

    case 'setRequestStatus':
      return updateRequest(state, action.requestId, (r) => ({ ...r, status: action.status }));

    case 'respond':
      return updateRequest(state, action.requestId, (r) => setResponse(r, action.donorId, action.status));

    case 'recordDonation': {
      const request = state.requests.find((r) => r.id === action.requestId);
      const donor = state.donors[action.donorId];
      if (!request || !donor) return state;
      const today = toISODate(new Date());
      let next = updateRequest(state, request.id, (r) => setResponse(r, action.donorId, 'donated'));
      next = updateRequest(next, request.id, (r) => {
        const donated = r.responses.filter((x) => x.status === 'donated').length;
        return donated >= r.unitsNeeded ? { ...r, status: 'fulfilled' } : r;
      });
      return {
        ...next,
        donors: { ...next.donors, [action.donorId]: { ...donor, lastDonation: today } },
        donations: [
          ...next.donations,
          {
            id: newId('d'),
            donorId: action.donorId,
            institutionId: request.institutionId,
            requestId: request.id,
            date: today,
          },
        ],
      };
    }

    case 'report': {
      const userId = state.currentUserId;
      if (!userId) return state;
      return updateRequest(state, action.requestId, (r) => ({
        ...r,
        reports: [...r.reports, { userId, reason: action.reason, createdAt: new Date().toISOString() }],
      }));
    }
  }
}

/** Tablero de seguimiento: cuántos aceptaron, cuántos acudieron y cuántas unidades faltan. */
export function requestProgress(r: BloodRequest) {
  const count = (statuses: ResponseStatus[]) => r.responses.filter((x) => statuses.includes(x.status)).length;
  const donated = count(['donated']);
  return {
    accepted: count(['accepted', 'attended', 'donated', 'deferred']),
    attended: count(['attended', 'donated', 'deferred']),
    donated,
    cancelled: count(['cancelled']),
    remaining: Math.max(0, r.unitsNeeded - donated),
  };
}
