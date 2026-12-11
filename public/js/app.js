import { ApiError, CitizenApi } from './api.js';
import { applyCpfMask } from './cpf-mask.js';

const api = new CitizenApi();

const registerForm = document.querySelector('#register-form');
const registerResult = document.querySelector('#register-result');
const searchForm = document.querySelector('#search-form');
const searchResults = document.querySelector('#search-results');
const citizenTemplate = document.querySelector('#citizen-template');

const cpfInput = registerForm.elements.namedItem('cpf');
cpfInput.addEventListener('input', () => applyCpfMask(cpfInput));

onSubmit(registerForm, async () => {
  registerResult.replaceChildren();

  const data = new FormData(registerForm);
  const citizen = await api.register({ name: data.get('name'), cpf: data.get('cpf') });

  registerForm.reset();
  registerResult.replaceChildren(
    createAlert('Cidadão cadastrado com sucesso!', 'success'),
    createCitizenCard(citizen),
  );
});

onSubmit(searchForm, async () => {
  searchResults.replaceChildren();

  const citizens = await api.search(new FormData(searchForm).get('q'));

  if (citizens.length === 0) {
    searchResults.replaceChildren(createAlert('Cidadão não encontrado', 'empty'));
    return;
  }

  const list = document.createElement('ul');
  list.className = 'citizen-list';

  for (const citizen of citizens) {
    const item = document.createElement('li');
    item.append(createCitizenCard(citizen));
    list.append(item);
  }

  searchResults.replaceChildren(list);
});

function onSubmit(form, handler) {
  const submitButton = form.querySelector('[type="submit"]');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearErrors(form);
    submitButton.disabled = true;

    try {
      await handler();
    } catch (error) {
      showError(form, error);
    } finally {
      submitButton.disabled = false;
    }
  });

  form.addEventListener('input', (event) => clearFieldError(form, event.target.name));
}

function showError(form, error) {
  if (!(error instanceof ApiError)) {
    console.error(error);
    errorElement(form, 'form').textContent = 'Ocorreu um erro inesperado. Tente novamente.';
    return;
  }

  const input = error.field ? form.elements.namedItem(error.field) : null;

  if (!input) {
    errorElement(form, 'form').textContent = error.message;
    return;
  }

  input.setAttribute('aria-invalid', 'true');
  errorElement(form, error.field).textContent = error.message;
  input.focus();
}

function clearErrors(form) {
  form.querySelectorAll('[data-error-for]').forEach((element) => {
    element.textContent = '';
  });
  form.querySelectorAll('[aria-invalid]').forEach((input) => {
    input.removeAttribute('aria-invalid');
  });
}

function clearFieldError(form, field) {
  const element = errorElement(form, field);

  if (element) {
    element.textContent = '';
    form.elements.namedItem(field).removeAttribute('aria-invalid');
  }
}

function errorElement(form, field) {
  return form.querySelector(`[data-error-for="${field}"]`);
}

function createCitizenCard({ name, cpf }) {
  const card = citizenTemplate.content.firstElementChild.cloneNode(true);

  card.querySelector('[data-citizen-name]').textContent = name;
  card.querySelector('[data-citizen-cpf]').textContent = cpf;

  return card;
}

function createAlert(message, variant) {
  const alert = document.createElement('p');

  alert.className = `alert alert--${variant}`;
  alert.textContent = message;

  return alert;
}
