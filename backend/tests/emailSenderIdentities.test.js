const {
  EMAIL_SENDER_IDENTITIES,
  resolveSenderIdentity,
  formatFrom,
  listSenderTypes,
  DEFAULT_EMAIL,
  staffFirstName,
  staffFromDisplayName,
  identityFromStaffUser,
} = require('../services/emailSenderIdentities');

describe('emailSenderIdentities', () => {
  test('default identity exists and uses configured mailbox', () => {
    const id = resolveSenderIdentity();
    expect(id.email).toBe(DEFAULT_EMAIL);
    expect(id.name).toBeTruthy();
  });

  test('welcome resolves to Richard from KRE8', () => {
    const id = resolveSenderIdentity('welcome');
    expect(id.name).toBe('Richard from KRE8');
    expect(id.email).toBe(DEFAULT_EMAIL);
  });

  test('security, payments, newsletter, support identities exist', () => {
    expect(resolveSenderIdentity('security').name).toBe('KRE8 Security');
    expect(resolveSenderIdentity('payments').name).toBe('KRE8 Payments');
    expect(resolveSenderIdentity('newsletter').name).toBe('KRE8');
    expect(resolveSenderIdentity('support').name).toBe('KRE8 Support');
  });

  test('invalid senderType falls back to default', () => {
    const id = resolveSenderIdentity('not-a-real-type');
    expect(id).toEqual(EMAIL_SENDER_IDENTITIES.default);
  });

  test('empty senderType falls back to default', () => {
    expect(resolveSenderIdentity('')).toEqual(EMAIL_SENDER_IDENTITIES.default);
    expect(resolveSenderIdentity(null)).toEqual(EMAIL_SENDER_IDENTITIES.default);
  });

  test('formatFrom produces Resend-compatible from string', () => {
    const from = formatFrom({ name: 'Richard from KRE8', email: 'newsletter@mail.kre8.ng' });
    expect(from).toBe('Richard from KRE8 <newsletter@mail.kre8.ng>');
  });

  test('formatFrom strips angle brackets from display name', () => {
    const from = formatFrom({ name: 'Evil <phish>', email: 'newsletter@mail.kre8.ng' });
    expect(from).toBe('Evil phish <newsletter@mail.kre8.ng>');
  });

  test('listSenderTypes includes core keys', () => {
    const keys = listSenderTypes();
    expect(keys).toEqual(
      expect.arrayContaining([
        'default',
        'welcome',
        'security',
        'payments',
        'newsletter',
        'support',
        'richard',
        'tobore',
        'peter',
      ])
    );
  });

  test('named human identities share the verified mailbox', () => {
    expect(resolveSenderIdentity('tobore').email).toBe(DEFAULT_EMAIL);
    expect(resolveSenderIdentity('peter').name).toBe('Peter from KRE8');
  });

  test('staffFromDisplayName uses first name from fullName', () => {
    expect(staffFromDisplayName({ fullName: 'Richard Adeniji' })).toBe('Richard from KRE8');
    expect(staffFromDisplayName({ fullName: 'Tobore' })).toBe('Tobore from KRE8');
  });

  test('staffFirstName falls back to username then email local-part', () => {
    expect(staffFirstName({ username: 'monarch' })).toBe('monarch');
    expect(staffFirstName({ email: 'peter@kre8.ng' })).toBe('Peter');
  });

  test('identityFromStaffUser builds Resend From for newsletter', () => {
    const id = identityFromStaffUser({ fullName: 'Tobore Okoro' });
    expect(id.name).toBe('Tobore from KRE8');
    expect(id.email).toBe(DEFAULT_EMAIL);
    expect(formatFrom(id)).toBe(`Tobore from KRE8 <${DEFAULT_EMAIL}>`);
  });

  test('identityFromStaffUser falls back to KRE8 when no name', () => {
    expect(identityFromStaffUser(null).name).toBe('KRE8');
    expect(identityFromStaffUser({}).name).toBe('KRE8');
  });
});
