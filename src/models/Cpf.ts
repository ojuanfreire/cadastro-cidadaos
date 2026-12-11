import { ValidationError } from '../errors/ValidationError.js';

/*
 Value Object que representa um CPF válido.
 
 Só pode ser criado por meio de {@link Cpf.create}, que garante o formato e os dígitos
 verificadores.
*/
export class Cpf {
  // Apenas dígitos, ou com a máscara completa ou parcial (000.000.000-00).
  private static readonly ACCEPTED_FORMAT = /^\d{3}\.?\d{3}\.?\d{3}-?\d{2}$/;

  /*
   Um dígito seguido de mais dez iguais a ele. Sequências como 111.111.111-11 passam no cálculo
   dos dígitos verificadores, mas não são CPFs válidos.
  */
  private static readonly REPEATED_DIGITS = /^(\d)\1{10}$/;

  private constructor(private readonly digits: string) {}

  public static create(value: string): Cpf {
    const trimmed = value.trim();

    if (trimmed === '') {
      throw new ValidationError('cpf', 'O CPF é obrigatório.');
    }

    if (!Cpf.ACCEPTED_FORMAT.test(trimmed)) {
      throw new ValidationError('cpf', 'O CPF deve conter 11 dígitos.');
    }

    const digits = trimmed.replace(/\D/g, '');

    if (Cpf.REPEATED_DIGITS.test(digits) || !Cpf.hasValidCheckDigits(digits)) {
      throw new ValidationError('cpf', 'CPF inválido.');
    }

    return new Cpf(digits);
  }

  public get value(): string {
    return this.digits;
  }

  public get formatted(): string {
    return this.digits.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4');
  }

  private static hasValidCheckDigits(digits: string): boolean {
    const base = digits.slice(0, 9);
    const firstCheckDigit = Cpf.calculateCheckDigit(base);
    const secondCheckDigit = Cpf.calculateCheckDigit(base + String(firstCheckDigit));

    return digits === base + String(firstCheckDigit) + String(secondCheckDigit);
  }

  /*
   Cada dígito é multiplicado por um peso que começa em (quantidade de dígitos + 1) e
   decresce até 2. O dígito verificador é o resto de (soma × 10) ÷ 11, e o resto 10 vira 0.
  */
  private static calculateCheckDigit(digits: string): number {
    const sum = Array.from(digits, Number).reduce(
      (total, digit, index) => total + digit * (digits.length + 1 - index),
      0,
    );
    const remainder = (sum * 10) % 11;

    return remainder === 10 ? 0 : remainder;
  }
}
