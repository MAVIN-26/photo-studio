import { getJson } from './booking-http.js';
import { priceMinor, validRoomPrice } from './room-price.js';

const form = document.querySelector('#room-create');
const fieldset = form.querySelector('fieldset');
const error = form.querySelector('[role="alert"]');
const fields = Object.fromEntries([...fieldset.querySelectorAll('[name]')].map(field => [field.name, field]));

function showError(message = '', invalidFields = []) {
  error.textContent = message;
  error.hidden = !message;
  for (const [name, field] of Object.entries(fields)) {
    if (invalidFields.includes(name)) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
  }
  fields[invalidFields[0]]?.focus();
}

form.addEventListener('input', () => showError());
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (fieldset.disabled) return;

  const payload = {
    name: fields.name.value.trim(),
    description: fields.description.value.trim(),
    hourly_price_minor: priceMinor(fields.hourly_price_minor.value),
    opens_at: fields.opens_at.value,
    closes_at: fields.closes_at.value,
  };
  if (!payload.name) {
    showError('Введите название зала.', ['name']);
    return;
  }
  if (!validRoomPrice(payload.hourly_price_minor)) {
    showError('Укажите положительную цену, до двух знаков после запятой.', ['hourly_price_minor']);
    return;
  }
  if (payload.opens_at >= payload.closes_at) {
    showError('Время открытия должно быть раньше времени закрытия.', ['opens_at', 'closes_at']);
    return;
  }

  showError();
  fieldset.disabled = true;
  try {
    const csrf = await getJson('/api/v1/auth/csrf');
    const room = await getJson('/api/v1/admin/rooms', {
      method: 'POST',
      headers: {'Content-Type': 'application/json', 'X-CSRF-Token': csrf.csrf_token},
      body: JSON.stringify(payload),
    });
    location.replace('/admin/rooms#room-title-' + room.id);
  } catch (failure) {
    fieldset.disabled = false;
    if (failure.code === 'ROOM_NAME_TAKEN') {
      showError(failure.message, ['name']);
    } else if (failure.code === 'INVALID_TIME_RANGE') {
      showError(failure.message, ['opens_at', 'closes_at']);
    } else {
      const detail = failure.details?.find(item => Object.hasOwn(fields, item.field));
      const message = failure.status ? detail?.message || failure.message : 'Не удалось подключиться. Повторите попытку.';
      showError(message, detail ? [detail.field] : []);
    }
  }
});

fieldset.disabled = false;
