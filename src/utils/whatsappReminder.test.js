import { describe, it, expect } from 'vitest';
import {
  formatWhatsAppPhone,
  buildCustomerReminderText,
  getWhatsAppReminderUrl,
} from './whatsappReminder.js';

describe('whatsappReminder helper', () => {
  it('formats 10-digit Indian mobile numbers with 91 prefix', () => {
    expect(formatWhatsAppPhone('9876543210')).toBe('919876543210');
    expect(formatWhatsAppPhone('09876543210')).toBe('919876543210');
    expect(formatWhatsAppPhone('+91 98765-43210')).toBe('919876543210');
    expect(formatWhatsAppPhone('')).toBe('');
  });

  it('builds reminder message with exact Gold, Silver, Rupee baaki and advance jama', () => {
    const text = buildCustomerReminderText({
      customer: { name: 'Ramesh Soni', shopName: 'Maa Laxmi Jewellers', mobile: '9876543210' },
      goldDue: 12.45,
      silverDue: -39.5,
      rupeeDue: 25000,
    });

    expect(text).toContain('Namaste *Ramesh Soni* ji (Maa Laxmi Jewellers)');
    expect(text).toContain('Gold Baaki: 12.450 g');
    expect(text).toContain('Silver: = 39.500 g advance jama');
    expect(text).toContain('Rupee Baaki: ₹ 25,000');

    const url = getWhatsAppReminderUrl({
      customer: { name: 'Ramesh Soni', mobile: '9876543210' },
      goldDue: 12.45,
      silverDue: 0,
      rupeeDue: 0,
    });
    expect(url.startsWith('https://wa.me/919876543210?text=')).toBe(true);
  });
});
