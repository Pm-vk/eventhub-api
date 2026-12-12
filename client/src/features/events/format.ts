const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});
const dateTime = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  timeZoneName: 'short',
});

export function formatMoney(cents: number) {
  return currency.format(cents / 100);
}

export function formatDateTime(value: string) {
  return dateTime.format(new Date(value));
}

export function dollarsToCents(value: string) {
  if (!/^\d+(?:\.\d{1,2})?$/.test(value)) return null;
  const [whole, fraction = ''] = value.split('.');
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  return cents <= 2_147_483_647 ? cents : null;
}
