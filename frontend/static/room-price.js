export function priceMinor(value) {
  const match = /^(\d+)(?:[,.](\d{1,2}))?$/.exec(value.replace(/[ \u00a0\u202f]/g, ''));
  if (!match) return NaN;
  return Number(match[1]) * 100 + Number((match[2] || '').padEnd(2, '0'));
}

export function validRoomPrice(value) {
  return Number.isInteger(value) && value > 0 && value <= 2147483647;
}
