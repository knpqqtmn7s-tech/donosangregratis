import { addYears } from '../src/domain/dates';
import { Clock } from '../src/domain/eligibility';
import { DonorHealthRecord, DonorRepository, EligibilityService } from '../src/services/EligibilityService';

const TODAY = new Date(2026, 10, 21);
const fixedClock: Clock = { now: () => TODAY };

const aptDonor: DonorHealthRecord = {
  id: 'donor-1',
  birthDate: addYears(TODAY, -30),
  weightKg: 70,
  lastTattooOrPiercing: null,
  lastSurgery: null,
  lastDonation: null,
};

/** Repositorio simulado (equivalente a mocktail en Jest). */
const mockRepository = (): jest.Mocked<DonorRepository> => ({
  getDonorHealth: jest.fn(),
});

describe('Servicio con repositorio simulado (CM)', () => {
  test('CM-01: el repositorio entrega un donador apto → el servicio responde apto', async () => {
    const repo = mockRepository();
    repo.getDonorHealth.mockResolvedValue(aptDonor);
    const service = new EligibilityService(repo, fixedClock);

    const check = await service.checkDonor('donor-1');

    expect(check.status).toBe('ok');
    expect(check.status === 'ok' && check.result.eligible).toBe(true);
  });

  test('CM-02: el repositorio lanza error de conexión → informa el fallo, no responde apto', async () => {
    const repo = mockRepository();
    repo.getDonorHealth.mockRejectedValue(new Error('Network request failed'));
    const service = new EligibilityService(repo, fixedClock);

    const check = await service.checkDonor('donor-1');

    expect(check.status).toBe('error');
    expect(check).not.toHaveProperty('result');
  });

  test('CM-03: se consulta el repositorio una sola vez por donador', async () => {
    const repo = mockRepository();
    repo.getDonorHealth.mockResolvedValue(aptDonor);
    const service = new EligibilityService(repo, fixedClock);

    await service.checkDonor('donor-1');

    expect(repo.getDonorHealth).toHaveBeenCalledTimes(1);
    expect(repo.getDonorHealth).toHaveBeenCalledWith('donor-1');
  });
});
