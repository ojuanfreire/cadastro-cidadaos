export function formatCpf(value) {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  const groups = [digits.slice(0, 3), digits.slice(3, 6), digits.slice(6, 9)]
    .filter(Boolean)
    .join('.');

  return digits.length > 9 ? `${groups}-${digits.slice(9)}` : groups;
}

// Após aplicar a máscara, devolve o cursor para depois do mesmo número de dígitos de antes,
// para que a pontuação inserida não o faça pular para o fim do campo.
export function applyCpfMask(input) {
  const caret = input.selectionStart ?? input.value.length;
  const digitsBeforeCaret = input.value.slice(0, caret).replace(/\D/g, '').length;

  input.value = formatCpf(input.value);

  const position = positionAfterDigits(input.value, digitsBeforeCaret);
  input.setSelectionRange(position, position);
}

function positionAfterDigits(text, digitCount) {
  let seenDigits = 0;

  for (let index = 0; index < text.length; index++) {
    if (seenDigits === digitCount) {
      return index;
    }

    if (/\d/.test(text[index])) {
      seenDigits++;
    }
  }

  return text.length;
}
