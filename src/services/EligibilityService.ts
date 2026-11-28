import {
  checkEligibility,
  Clock,
  DEFAULT_RULES,
  EligibilityResult,
  EligibilityRules,
  QuestionnaireAnswers,
} from '../domain/eligibility';

export interface DonorHealthRecord extends QuestionnaireAnswers {
  id: string;
}

/**
 * Origen de los datos del donador. El servicio no sabe si vienen de memoria,
 * Firebase o AWS (el estudio técnico deja la nube abierta).
 */
export interface DonorRepository {
  getDonorHealth(donorId: string): Promise<DonorHealthRecord>;
}

export type EligibilityCheck =
  | { status: 'ok'; result: EligibilityResult }
  | { status: 'error'; message: string };

export class EligibilityService {
  constructor(
    private readonly repository: DonorRepository,
    private readonly clock: Clock,
    private readonly rules: EligibilityRules = DEFAULT_RULES,
  ) {}

  /** Nunca responde "apto" si no pudo leer los datos (CM-02). */
  async checkDonor(donorId: string): Promise<EligibilityCheck> {
    let record: DonorHealthRecord;
    try {
      record = await this.repository.getDonorHealth(donorId);
    } catch {
      return {
        status: 'error',
        message: 'No se pudieron obtener los datos del donador. Revisa tu conexión e intenta de nuevo.',
      };
    }
    return { status: 'ok', result: checkEligibility(record, this.clock, this.rules) };
  }
}
