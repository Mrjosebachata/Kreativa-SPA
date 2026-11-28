const DEFAULT_INSTITUTIONAL_DOMAINS = ['red.unid.mx'];

function normalizeDomain(domain) {
  return domain.trim().toLowerCase().replace(/^@/, '');
}

export function getAllowedEmailDomains() {
  const configuredDomains = import.meta.env.VITE_ALLOWED_EMAIL_DOMAINS;

  if (!configuredDomains) return DEFAULT_INSTITUTIONAL_DOMAINS;

  const domains = configuredDomains
    .split(',')
    .map(normalizeDomain)
    .filter(Boolean);

  return domains.length > 0 ? domains : DEFAULT_INSTITUTIONAL_DOMAINS;
}

export function isInstitutionalEmail(email) {
  const normalizedEmail = email.trim().toLowerCase();
  const atIndex = normalizedEmail.lastIndexOf('@');

  if (atIndex < 1 || atIndex === normalizedEmail.length - 1) return false;

  const emailDomain = normalizedEmail.slice(atIndex + 1);
  return getAllowedEmailDomains().some(
    (allowedDomain) =>
      emailDomain === allowedDomain || emailDomain.endsWith(`.${allowedDomain}`)
  );
}

export function getAllowedEmailDomainsLabel() {
  return getAllowedEmailDomains().map((domain) => `@${domain}`).join(', ');
}

export const INSTITUTIONAL_EMAIL_ERROR =
  'Solo se permiten correos institucionales de la UNID.';

export const NORMAL_SIGNUP_EMAIL_ERROR =
  'Los correos institucionales deben registrarse desde el apartado UNID.';
