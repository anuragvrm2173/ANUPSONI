import {
  formatWeight,
  formatWeightBalance,
  formatRupeeBalance,
  formatCurrency,
  roundHalfUp,
} from './ledgerMath.js';

export function formatWhatsAppPhone(mobile = '') {
  const digits = String(mobile || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  return digits;
}

export function buildCustomerReminderText({ customer, goldDue = 0, silverDue = 0, rupeeDue = 0 }) {
  const name = customer?.name || 'Customer';
  const shopPart = customer?.shopName ? ` (${customer.shopName})` : '';

  const gRounded = roundHalfUp(goldDue, 3);
  const sRounded = roundHalfUp(silverDue, 3);
  const rRounded = roundHalfUp(rupeeDue, 2);

  const lines = [
    `Namaste *${name}* ji${shopPart},`,
    'Aapka Wholesale Khata Baaki Details:',
    '',
  ];

  const hasAny = gRounded !== 0 || sRounded !== 0 || rRounded !== 0;

  if (!hasAny) {
    lines.push('• Gold Baaki: 0.000 g');
    lines.push('• Silver Baaki: 0.000 g');
    lines.push('• Rupee Baaki: ₹ 0');
    lines.push('');
    lines.push('Aapka hisaab clear hai. Dhanyawad!');
    return lines.join('\n');
  }

  if (gRounded !== 0) {
    lines.push(
      gRounded < 0
        ? `• Gold: ${formatWeightBalance(gRounded)}`
        : `• Gold Baaki: ${formatWeight(gRounded)} g`
    );
  }
  if (sRounded !== 0) {
    lines.push(
      sRounded < 0
        ? `• Silver: ${formatWeightBalance(sRounded)}`
        : `• Silver Baaki: ${formatWeight(sRounded)} g`
    );
  }
  if (rRounded !== 0) {
    lines.push(
      rRounded < 0
        ? `• Rupee: ${formatRupeeBalance(rRounded)}`
        : `• Rupee Baaki: ${formatCurrency(rRounded)}`
    );
  }

  lines.push('');
  lines.push('Kripya hisaab check karke payment bhejne ka kasht karein. Dhanyawad!');
  return lines.join('\n');
}

export function getWhatsAppReminderUrl({ customer, goldDue = 0, silverDue = 0, rupeeDue = 0 }) {
  const text = buildCustomerReminderText({ customer, goldDue, silverDue, rupeeDue });
  const phone = formatWhatsAppPhone(customer?.mobile);
  return phone
    ? `https://wa.me/${phone}?text=${encodeURIComponent(text)}`
    : `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function openWhatsAppReminder(params) {
  const url = getWhatsAppReminderUrl(params);
  window.open(url, '_blank', 'noopener,noreferrer');
}
