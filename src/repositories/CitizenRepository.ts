import type { Citizen } from '../models/Citizen.js';
import type { Cpf } from '../models/Cpf.js';

export interface CitizenRepository {
  save(citizen: Citizen): void;
  findByCpf(cpf: Cpf): Citizen | undefined;
  searchByCpfPrefix(digits: string): Citizen[];
  searchByName(term: string): Citizen[];
}
