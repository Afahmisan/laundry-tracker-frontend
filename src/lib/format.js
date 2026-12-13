const JAKARTA_TZ = 'Asia/Jakarta';

export const STATUS_LABELS = {
  DITERIMA: 'Diterima',
  DICUCI: 'Dicuci',
  DISETRIKA: 'Disetrika',
  DIKEMAS: 'Dikemas',
  SELESAI: 'Selesai',
  DIAMBIL: 'Diambil',
  DIANTAR: 'Diantar',
};

export const PAYMENT_STATUS_LABELS = {
  BELUM_LUNAS: 'Belum lunas',
  LUNAS: 'Lunas',
};

export const PAYMENT_TYPE_LABELS = {
  LANGSUNG: 'Langsung',
  BULANAN: 'Bulanan',
};

export const HANDOVER_LABELS = {
  AMBIL: 'Ambil sendiri',
  ANTAR: 'Diantar',
};

export const UNIT_LABELS = {
  KG: 'kg',
  PCS: 'pcs',
};

export const LOG_ACTION_LABELS = {
  DIBUAT: 'Nota dibuat',
  DIUBAH: 'Nota diubah',
  STATUS_MAJU: 'Status maju',
  DISERAHKAN: 'Diserahkan',
  DILUNASI: 'Dilunasi',
  DIHAPUS: 'Nota dihapus',
};

export const ROLE_LABELS = {
  OWNER: 'Pemilik',
  STAFF: 'Staf',
};

export function formatRupiah(value) {
  const n = Math.round(Number(value ?? 0));
  if (!Number.isFinite(n)) return 'Rp0';
  const sign = n < 0 ? '-' : '';
  return `${sign}Rp${Math.abs(n).toLocaleString('id-ID')}`;
}

export function formatQuantity(quantity, unit) {
  const num = Number(quantity ?? 0);
  const formatted = Number.isFinite(num)
    ? num.toLocaleString('id-ID', { maximumFractionDigits: 2 })
    : String(quantity ?? 0);
  const suffix = UNIT_LABELS[unit] ?? String(unit ?? '').toLowerCase();
  return suffix ? `${formatted}\u00A0${suffix}` : formatted;
}

export function formatDate(value) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: JAKARTA_TZ,
  }).format(date);
}

export function formatDateTime(value) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  const datePart = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: JAKARTA_TZ,
  }).format(date);
  const timePart = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: JAKARTA_TZ,
  }).format(date);
  return `${datePart}, ${timePart} WIB`;
}

export function formatTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZone: JAKARTA_TZ,
  }).format(date);
}

export function getJakartaParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: JAKARTA_TZ,
  }).formatToParts(date);
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return { year: map.year, month: map.month, day: map.day };
}

export function currentJakartaDate() {
  const { year, month, day } = getJakartaParts();
  return `${year}-${month}-${day}`;
}

export function currentJakartaPeriod() {
  const { year, month } = getJakartaParts();
  return `${year}-${month}`;
}

export function currentJakartaMonthRange() {
  const { year, month, day } = getJakartaParts();
  return {
    dateFrom: `${year}-${month}-01`,
    dateTo: `${year}-${month}-${day}`,
  };
}

export function formatPeriodLabel(period) {
  if (!period || !/^\d{4}-\d{2}$/.test(period)) return period || '-';
  const [year, month] = period.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, 15));
  return new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function formatPeriodDueDate(period) {
  if (!period || !/^\d{4}-\d{2}$/.test(period)) return '-';
  const [year, month] = period.split('-').map(Number);
  const date = new Date(Date.UTC(year, month, 10));
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function normalizeWaPhone(phone) {
  const digits = String(phone ?? '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

export function buildWaUrl(phone, text) {
  const normalized = normalizeWaPhone(phone);
  if (!normalized) return '';
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}

export function buildTrackingUrl(token) {
  if (!token) return '';
  return `${window.location.origin}/t/${token}`;
}

// WhatsApp formatting: *bold*, _italic_. The marker must touch the text on both sides
// (no inner spaces at the edges), so wrap values only, never a whole line with a trailing space.
const waBold = (text) => `*${String(text).trim()}*`;
const waItalic = (text) => `_${String(text).trim()}_`;

export function buildOrderCreatedWaMessage(order) {
  const items = (order.items ?? [])
    .map(
      (item) =>
        `- ${item.serviceName} (${formatQuantity(item.quantity, item.unit)}): ${formatRupiah(item.subtotal)}`,
    )
    .join('\n');
  const link = buildTrackingUrl(order.trackingToken);
  const lines = [
    `Halo ${order.customer?.name ?? 'Pelanggan'}, terima kasih sudah menitipkan cucian di FAFE Laundry.`,
    '',
    waBold(`Nota #${order.id}`),
    items,
    '',
    `Total: ${waBold(formatRupiah(order.total))}`,
    `Metode: ${HANDOVER_LABELS[order.handoverMethod] ?? order.handoverMethod}`,
    `Estimasi selesai: ${waBold(formatDate(order.estimatedDoneAt))}`,
    '',
    'Pantau status cucian dan nota digital di tautan ini:',
    link,
  ];
  return lines.join('\n');
}

export function buildOrderDoneWaMessage(order) {
  const link = buildTrackingUrl(order.trackingToken);
  const actionLine =
    order.handoverMethod === 'ANTAR'
      ? `Cucian akan segera kami ${waBold('antar')} ke alamat Anda.`
      : `Cucian sudah ${waBold('siap diambil')} di FAFE Laundry.`;
  const payLine =
    order.paymentStatus === 'BELUM_LUNAS' && order.customer?.paymentType !== 'BULANAN'
      ? `Total pembayaran: ${waBold(formatRupiah(order.total))}`
      : order.customer?.paymentType === 'BULANAN'
        ? waItalic('Pembayaran masuk ke tagihan bulanan.')
        : `Status pembayaran: ${waBold('Lunas')}`;
  return [
    `Halo ${order.customer?.name ?? 'Pelanggan'}, cucian Anda di FAFE Laundry sudah selesai.`,
    '',
    waBold(`Nota #${order.id}`),
    actionLine,
    payLine,
    '',
    'Rincian nota:',
    link,
  ].join('\n');
}

export function buildOverdueWaMessage(bill) {
  const periodLabel = formatPeriodLabel(bill.period);
  return [
    `Halo ${bill.customer?.name ?? 'Pelanggan'}, ini pengingat ramah dari FAFE Laundry.`,
    '',
    `Tagihan bulanan periode ${waBold(periodLabel)} (${bill.orderCount} nota)`,
    `Jumlah: ${waBold(formatRupiah(bill.amount))}`,
    `Jatuh tempo: ${waBold(formatDate(bill.dueDate))}, sudah terlewat.`,
    '',
    waItalic('Mohon konfirmasi jika sudah melakukan pembayaran. Terima kasih.'),
  ].join('\n');
}

export function unwrapOrder(res) {
  return res?.order ?? res?.data ?? res;
}

export function unwrapList(res, key) {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (key && Array.isArray(res?.[key])) return res[key];
  return [];
}
