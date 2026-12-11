import type { Citizen } from '../../src/models/Citizen.js';
import type { Cpf } from '../../src/models/Cpf.js';
import type { CitizenRepository } from '../../src/repositories/CitizenRepository.js';

export class InMemoryCitizenRepository implements CitizenRepository {
  private readonly citizens = new Map<string, Citizen>();

  public save(citizen: Citizen): void {
    this.citizens.set(citizen.cpf.value, citizen);
  }

  public findByCpf(cpf: Cpf): Citizen | undefined {
    return this.citizens.get(cpf.value);
  }

  public searchByCpfPrefix(digits: string): Citizen[] {
    return this.all().filter((citizen) => citizen.cpf.value.startsWith(digits));
  }

  public searchByName(term: string): Citizen[] {
    const lowerCaseTerm = term.toLowerCase();

    return this.all().filter((citizen) => citizen.name.toLowerCase().includes(lowerCaseTerm));
  }

  private all(): Citizen[] {
    return [...this.citizens.values()];
  }
}
