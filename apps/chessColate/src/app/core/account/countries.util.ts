/**
 * Países para el perfil, sin descargar nada:
 *
 * - **Bandera:** emoji construido a partir del código ISO («CO» → 🇨🇴). Cero
 *   peticiones y cero bytes de imágenes. En iOS, Android y macOS se ve la
 *   bandera; Windows no trae banderas emoji y muestra las dos letras.
 * - **Nombre:** `Intl.DisplayNames` del propio navegador, ya traducido al
 *   idioma de la app («Colombia» / «Colombia», «Alemania» / «Germany»).
 *
 * En el perfil solo se guarda el código de dos letras (`Profile.country`).
 */

/** Códigos ISO 3166-1 alfa-2 de los países y territorios con bandera emoji. */
export const COUNTRY_CODES: readonly string[] = [
  'AD', 'AE', 'AF', 'AG', 'AI', 'AL', 'AM', 'AO', 'AQ', 'AR', 'AS', 'AT', 'AU', 'AW', 'AX', 'AZ',
  'BA', 'BB', 'BD', 'BE', 'BF', 'BG', 'BH', 'BI', 'BJ', 'BL', 'BM', 'BN', 'BO', 'BQ', 'BR', 'BS',
  'BT', 'BW', 'BY', 'BZ', 'CA', 'CC', 'CD', 'CF', 'CG', 'CH', 'CI', 'CK', 'CL', 'CM', 'CN', 'CO',
  'CR', 'CU', 'CV', 'CW', 'CX', 'CY', 'CZ', 'DE', 'DJ', 'DK', 'DM', 'DO', 'DZ', 'EC', 'EE', 'EG',
  'EH', 'ER', 'ES', 'ET', 'FI', 'FJ', 'FK', 'FM', 'FO', 'FR', 'GA', 'GB', 'GD', 'GE', 'GF', 'GG',
  'GH', 'GI', 'GL', 'GM', 'GN', 'GP', 'GQ', 'GR', 'GT', 'GU', 'GW', 'GY', 'HK', 'HN', 'HR', 'HT',
  'HU', 'ID', 'IE', 'IL', 'IM', 'IN', 'IO', 'IQ', 'IR', 'IS', 'IT', 'JE', 'JM', 'JO', 'JP', 'KE',
  'KG', 'KH', 'KI', 'KM', 'KN', 'KP', 'KR', 'KW', 'KY', 'KZ', 'LA', 'LB', 'LC', 'LI', 'LK', 'LR',
  'LS', 'LT', 'LU', 'LV', 'LY', 'MA', 'MC', 'MD', 'ME', 'MF', 'MG', 'MH', 'MK', 'ML', 'MM', 'MN',
  'MO', 'MP', 'MQ', 'MR', 'MS', 'MT', 'MU', 'MV', 'MW', 'MX', 'MY', 'MZ', 'NA', 'NC', 'NE', 'NF',
  'NG', 'NI', 'NL', 'NO', 'NP', 'NR', 'NU', 'NZ', 'OM', 'PA', 'PE', 'PF', 'PG', 'PH', 'PK', 'PL',
  'PM', 'PN', 'PR', 'PS', 'PT', 'PW', 'PY', 'QA', 'RE', 'RO', 'RS', 'RU', 'RW', 'SA', 'SB', 'SC',
  'SD', 'SE', 'SG', 'SH', 'SI', 'SK', 'SL', 'SM', 'SN', 'SO', 'SR', 'SS', 'ST', 'SV', 'SX', 'SY',
  'SZ', 'TC', 'TD', 'TF', 'TG', 'TH', 'TJ', 'TK', 'TL', 'TM', 'TN', 'TO', 'TR', 'TT', 'TV', 'TW',
  'TZ', 'UA', 'UG', 'US', 'UY', 'UZ', 'VA', 'VC', 'VE', 'VG', 'VI', 'VN', 'VU', 'WF', 'WS', 'XK',
  'YE', 'YT', 'ZA', 'ZM', 'ZW',
];

export interface CountryOption {
  code: string;
  name: string;
  flag: string;
}

/** Bandera emoji de un código ISO de dos letras; cadena vacía si el código no sirve. */
export function countryFlag(code: string | undefined | null): string {
  if (!code || !/^[A-Za-z]{2}$/.test(code)) {
    return '';
  }
  const base = 0x1f1e6 - 'A'.charCodeAt(0);
  return String.fromCodePoint(...code.toUpperCase().split('').map((c) => base + c.charCodeAt(0)));
}

const displayNamesCache = new Map<string, Intl.DisplayNames | null>();

/** Nombre del país en el idioma pedido; el código si el navegador no lo sabe. */
export function countryName(code: string, lang: string): string {
  if (!displayNamesCache.has(lang)) {
    try {
      displayNamesCache.set(lang, new Intl.DisplayNames([lang], { type: 'region' }));
    } catch {
      displayNamesCache.set(lang, null);
    }
  }
  return displayNamesCache.get(lang)?.of(code.toUpperCase()) ?? code.toUpperCase();
}

/** Lista para el selector, ordenada por nombre en el idioma de la app. */
export function countryOptions(lang: string): CountryOption[] {
  const collator = new Intl.Collator(lang);
  return COUNTRY_CODES
    .map((code) => ({ code, name: countryName(code, lang), flag: countryFlag(code) }))
    .sort((a, b) => collator.compare(a.name, b.name));
}

/**
 * País que sugiere el idioma del dispositivo («es-CO» → «CO»), para dejarlo
 * preseleccionado la primera vez. `null` si el idioma no trae región.
 */
export function guessCountryFromDevice(): string | null {
  const locales = typeof navigator !== 'undefined' ? (navigator.languages ?? [navigator.language]) : [];
  for (const locale of locales) {
    const region = locale?.split('-')[1]?.toUpperCase();
    if (region && COUNTRY_CODES.includes(region)) {
      return region;
    }
  }
  return null;
}
