import { ValidationError } from '../errors/ValidationError.js';
import { HttpError } from '../http/HttpError.js';
import type { HttpRequest, HttpResponse } from '../http/Router.js';
import type { Citizen, CitizenData } from '../models/Citizen.js';
import type { CitizenService } from '../services/CitizenService.js';

export class CitizenController {
  public constructor(private readonly service: CitizenService) {}

  public create(request: HttpRequest): HttpResponse {
    const citizen = this.service.register(CitizenController.readCitizenData(request.body));

    return { statusCode: 201, data: CitizenController.toJson(citizen) };
  }

  public search(request: HttpRequest): HttpResponse {
    const citizens = this.service.search(request.query.get('q') ?? '');

    return { statusCode: 200, data: citizens.map((citizen) => CitizenController.toJson(citizen)) };
  }

  private static readCitizenData(body: unknown): CitizenData {
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      throw new HttpError(400, 'O corpo da requisição deve ser um objeto JSON com nome e CPF.');
    }

    const fields = body as Record<string, unknown>;

    return {
      name: CitizenController.readText(fields, 'name'),
      cpf: CitizenController.readText(fields, 'cpf'),
    };
  }

  private static readText(fields: Record<string, unknown>, field: string): string {
    const value = fields[field] ?? '';

    if (typeof value !== 'string') {
      throw new ValidationError(field, 'O valor informado deve ser um texto.');
    }

    return value;
  }

  private static toJson(citizen: Citizen): { name: string; cpf: string } {
    return { name: citizen.name, cpf: citizen.cpf.formatted };
  }
}
