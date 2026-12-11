import { ConflictError } from '../errors/ConflictError.js';
import { ValidationError } from '../errors/ValidationError.js';
import { Citizen, type CitizenData } from '../models/Citizen.js';
import type { CitizenRepository } from '../repositories/CitizenRepository.js';

export class CitizenService {
  // Apenas dígitos e a pontuação de um CPF (ponto, hífen e espaço).
  private static readonly CPF_CHARACTERS = /^[\d.\s-]+$/;

  public constructor(private readonly repository: CitizenRepository) {}

  public register(data: CitizenData): Citizen {
    const citizen = Citizen.create(data);

    if (this.repository.findByCpf(citizen.cpf)) {
      throw new ConflictError('cpf', 'Já existe um cidadão cadastrado com este CPF.');
    }

    this.repository.save(citizen);

    return citizen;
  }

  public search(query: string): Citizen[] {
    const term = query.trim();

    if (term === '') {
      throw new ValidationError('q', 'Informe um nome ou CPF para pesquisar.');
    }

    const digits = term.replace(/\D/g, '');

    // Sem ao menos um dígito, um termo como "." viraria busca por prefixo vazio e retornaria todos.
    if (digits !== '' && CitizenService.CPF_CHARACTERS.test(term)) {
      return this.repository.searchByCpfPrefix(digits);
    }

    return this.repository.searchByName(term);
  }
}
