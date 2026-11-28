import { useState } from 'react';

import { BloodType, compatibleRecipientsFor } from '../../domain/bloodTypes';
import { useStore } from '../../state/AppStore';
import { Body, Choice, Empty, Screen } from '../../ui/components';
import { RequestCard } from '../../ui/RequestCard';

const FILTERS = ['Activas', 'Mi tipo', 'Cubiertas', 'Todas'] as const;
type Filter = (typeof FILTERS)[number];

export default function Requests() {
  const { state, currentUser, currentDonor } = useStore();
  const [filter, setFilter] = useState<Filter>('Activas');
  const isInstitution = currentUser?.role === 'institution';

  const helps: BloodType[] = currentDonor ? compatibleRecipientsFor(currentDonor.bloodType) : [];
  const visible = state.requests.filter((r) => {
    // Solo la institución dueña ve solicitudes por validar o rechazadas.
    const isPrivate = r.status === 'pending' || r.status === 'rejected';
    if (isPrivate && !(isInstitution && r.institutionId === currentUser?.institutionId) && r.createdBy !== currentUser?.id) {
      return false;
    }
    switch (filter) {
      case 'Activas':
        return r.status === 'active';
      case 'Mi tipo':
        return r.status === 'active' && helps.includes(r.bloodType);
      case 'Cubiertas':
        return r.status === 'fulfilled';
      default:
        return true;
    }
  });

  const options = currentDonor ? FILTERS : FILTERS.filter((f) => f !== 'Mi tipo');

  return (
    <Screen>
      <Choice options={options} value={filter} onChange={setFilter} />
      {filter === 'Mi tipo' && currentDonor && (
        <Body muted>
          Como {currentDonor.bloodType} puedes ayudar a pacientes {helps.join(', ')}.
        </Body>
      )}
      {visible.length === 0 ? (
        <Empty icon="search-outline" text="No hay solicitudes con este filtro." />
      ) : (
        visible.map((r) => <RequestCard key={r.id} request={r} />)
      )}
    </Screen>
  );
}
