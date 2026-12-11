import { ValidationError } from '../errors/ValidationError.js';
import { Cpf } from './Cpf.js';

export interface CitizenData {
  name: string;
  cpf: string;
}

// Cidadão brasileiro, identificado de forma única pelo CPF.
export class Citizen {
  private static readonly NAME_MAX_LENGTH = 120;

  // Palavra do nome: letras, que podem ser unidas por hífen ou apóstrofo (Ana-Maria, D'Ávila).
  private static readonly NAME_WORD = /^\p{L}+(?:['’-]\p{L}+)*$/u;

  private constructor(
    public readonly name: string,
    public readonly cpf: Cpf,
  ) {}

  public static create(data: CitizenData): Citizen {
    return new Citizen(Citizen.normalizeName(data.name), Cpf.create(data.cpf));
  }

  private static normalizeName(rawName: string): string {
    // NFC junta letra e acento digitados separadamente ("e" + "´" vira "é"),
    const name = rawName.normalize('NFC').trim().replace(/\s+/g, ' ');

    if (name === '') {
      throw new ValidationError('name', 'O nome completo é obrigatório.');
    }

    if (name.length > Citizen.NAME_MAX_LENGTH) {
      throw new ValidationError(
        'name',
        `O nome deve ter no máximo ${String(Citizen.NAME_MAX_LENGTH)} caracteres.`,
      );
    }

    const words = name.split(' ');

    if (!words.every((word) => Citizen.NAME_WORD.test(word))) {
      throw new ValidationError(
        'name',
        'O nome deve conter apenas letras, espaços, hífens e apóstrofos.',
      );
    }

    if (words.length < 2) {
      throw new ValidationError('name', 'Informe o nome completo (nome e sobrenome).');
    }

    return name;
  }
}
