// gulf-format: money and phone formatting for the six Gulf (GCC) countries.
// Zero dependencies. Works in Node 20+ and modern browsers.

/**
 * The six GCC currencies. `decimals` is the ISO 4217 minor unit.
 * Arabic abbreviations are the ones in everyday use in each country.
 */
export const CURRENCIES = Object.freeze({
  AED: Object.freeze({ code: 'AED', decimals: 2, ar: 'د.إ', nameEn: 'UAE dirham', nameAr: 'درهم إماراتي' }),
  SAR: Object.freeze({ code: 'SAR', decimals: 2, ar: 'ر.س', nameEn: 'Saudi riyal', nameAr: 'ريال سعودي' }),
  QAR: Object.freeze({ code: 'QAR', decimals: 2, ar: 'ر.ق', nameEn: 'Qatari riyal', nameAr: 'ريال قطري' }),
  OMR: Object.freeze({ code: 'OMR', decimals: 3, ar: 'ر.ع.', nameEn: 'Omani rial', nameAr: 'ريال عماني' }),
  KWD: Object.freeze({ code: 'KWD', decimals: 3, ar: 'د.ك', nameEn: 'Kuwaiti dinar', nameAr: 'دينار كويتي' }),
  BHD: Object.freeze({ code: 'BHD', decimals: 3, ar: 'د.ب', nameEn: 'Bahraini dinar', nameAr: 'دينار بحريني' }),
});

const ARABIC_INDIC = '٠١٢٣٤٥٦٧٨٩';
const EASTERN_ARABIC_INDIC = '۰۱۲۳۴۵۶۷۸۹';
const AR_DECIMAL = '٫'; // ARABIC DECIMAL SEPARATOR
const AR_THOUSANDS = '٬'; // ARABIC THOUSANDS SEPARATOR

function currencyInfo(currency) {
  const info = CURRENCIES[String(currency || '').toUpperCase()];
  if (!info) {
    throw new RangeError(`Unsupported currency "${currency}". Supported: ${Object.keys(CURRENCIES).join(', ')}`);
  }
  return info;
}

/** Number of decimal places (ISO 4217 minor unit) for a Gulf currency. */
export function minorUnits(currency) {
  return currencyInfo(currency).decimals;
}

/**
 * Round half away from zero to `decimals` places without binary float surprises
 * (1.005 -> 1.01, 0.0005 OMR -> 0.001). Returns the value in minor units as a BigInt.
 */
function toMinorBigInt(amount, decimals) {
  let s;
  if (typeof amount === 'bigint') return amount * 10n ** BigInt(decimals);
  if (typeof amount === 'number') {
    if (!Number.isFinite(amount)) throw new RangeError('Amount must be a finite number');
    // Shortest round-trip representation, then expand exponent form.
    s = amount.toString();
    if (/e/i.test(s)) s = expandExponent(s);
  } else if (typeof amount === 'string') {
    s = toLatinDigitsLocal(amount.trim()).replace(/[,٬\s]/g, '').replace(AR_DECIMAL, '.');
    if (/e/i.test(s)) s = expandExponent(s);
  } else {
    throw new TypeError('Amount must be a number, string or bigint');
  }
  const m = /^([+-])?(\d*)(?:\.(\d*))?$/.exec(s);
  if (!m || (m[2] === '' && (m[3] === undefined || m[3] === ''))) {
    throw new RangeError(`Not a valid amount: "${amount}"`);
  }
  const negative = m[1] === '-';
  const intPart = m[2] || '0';
  const frac = m[3] || '';
  const kept = (frac + '0'.repeat(decimals)).slice(0, decimals);
  const nextDigit = frac.length > decimals ? Number(frac[decimals]) : 0;
  let minor = BigInt(intPart + kept);
  if (nextDigit >= 5) minor += 1n;
  if (negative && minor !== 0n) minor = -minor;
  return minor;
}

function expandExponent(s) {
  const m = /^([+-]?)(\d+)(?:\.(\d+))?e([+-]?\d+)$/i.exec(s);
  if (!m) return s;
  const [, sign, i, f = '', e] = m;
  const exp = Number(e);
  let digits = i + f;
  let point = i.length + exp;
  if (point <= 0) return `${sign}0.${'0'.repeat(-point)}${digits}`;
  if (point >= digits.length) return sign + digits + '0'.repeat(point - digits.length);
  return `${sign}${digits.slice(0, point)}.${digits.slice(point)}`;
}

function toLatinDigitsLocal(str) {
  let out = '';
  for (const ch of str) {
    let i = ARABIC_INDIC.indexOf(ch);
    if (i === -1) i = EASTERN_ARABIC_INDIC.indexOf(ch);
    out += i === -1 ? ch : String(i);
  }
  return out;
}

function toArabicIndic(str) {
  return str.replace(/[0-9]/g, (d) => ARABIC_INDIC[Number(d)]);
}

function groupThousands(intDigits, sep) {
  return intDigits.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
}

/**
 * Convert an amount to integer minor units (fils, halalas, baisa...) for payment APIs.
 * @returns {number} safe integer
 */
export function toMinorUnits(amount, currency) {
  const minor = toMinorBigInt(amount, minorUnits(currency));
  const n = Number(minor);
  if (!Number.isSafeInteger(n)) throw new RangeError('Amount is too large for a safe integer');
  return n;
}

/** Convert integer minor units back to a decimal string, e.g. (12345, 'OMR') -> "12.345". */
export function fromMinorUnits(minor, currency) {
  const decimals = minorUnits(currency);
  const big = BigInt(minor);
  const negative = big < 0n;
  const abs = (negative ? -big : big).toString().padStart(decimals + 1, '0');
  const int = abs.slice(0, abs.length - decimals);
  const frac = abs.slice(abs.length - decimals);
  return (negative ? '-' : '') + int + (decimals ? '.' + frac : '');
}

/**
 * Format a Gulf currency amount.
 *
 * @param {number|string|bigint} amount
 * @param {string} currency  AED | SAR | QAR | OMR | KWD | BHD
 * @param {object} [options]
 * @param {'en'|'ar'} [options.locale='en']   'ar' puts the Arabic abbreviation after the amount.
 * @param {'latin'|'arabic'} [options.digits='latin']  'arabic' uses ٠١٢٣٤٥٦٧٨٩ and Arabic separators.
 * @param {'code'|'local'|'none'} [options.symbol]  default: 'code' for en, 'local' for ar.
 * @param {boolean} [options.trimZeros=false]  drop a fraction that is all zeros (150.000 -> 150).
 * @param {boolean} [options.grouping=true]  thousands separators.
 * @returns {string}
 */
export function formatMoney(amount, currency, options = {}) {
  const info = currencyInfo(currency);
  const locale = options.locale === 'ar' ? 'ar' : 'en';
  const digits = options.digits === 'arabic' ? 'arabic' : 'latin';
  const symbol = options.symbol || (locale === 'ar' ? 'local' : 'code');
  const grouping = options.grouping !== false;

  const minor = toMinorBigInt(amount, info.decimals);
  const negative = minor < 0n;
  const plain = fromMinorUnits(negative ? -minor : minor, info.code);
  let [int, frac = ''] = plain.split('.');
  if (options.trimZeros && /^0*$/.test(frac)) frac = '';

  const useArabicSeparators = digits === 'arabic';
  const thousandsSep = useArabicSeparators ? AR_THOUSANDS : ',';
  const decimalSep = useArabicSeparators ? AR_DECIMAL : '.';

  let number = (grouping ? groupThousands(int, thousandsSep) : int) + (frac ? decimalSep + frac : '');
  if (digits === 'arabic') number = toArabicIndic(number);
  if (negative) number = '-' + number;

  if (symbol === 'none') return number;
  const label = symbol === 'local' ? info.ar : info.code;
  // Arabic: amount then abbreviation ("150 ر.ع."); English: code then amount ("OMR 150.000").
  return locale === 'ar' ? `${number} ${label}` : `${label} ${number}`;
}

// ---------------------------------------------------------------------------
// Phones
// ---------------------------------------------------------------------------

/**
 * Calling codes and national number lengths (geographic and mobile numbers).
 * `trunk`: the national number is dialled with a leading 0 inside the country.
 */
export const COUNTRIES = Object.freeze({
  AE: Object.freeze({ country: 'AE', callingCode: '971', lengths: [8, 9], trunk: true }),
  SA: Object.freeze({ country: 'SA', callingCode: '966', lengths: [9], trunk: true }),
  OM: Object.freeze({ country: 'OM', callingCode: '968', lengths: [8], trunk: false }),
  KW: Object.freeze({ country: 'KW', callingCode: '965', lengths: [8], trunk: false }),
  BH: Object.freeze({ country: 'BH', callingCode: '973', lengths: [8], trunk: false }),
  QA: Object.freeze({ country: 'QA', callingCode: '974', lengths: [8], trunk: false }),
});

const BY_CODE = Object.fromEntries(Object.values(COUNTRIES).map((c) => [c.callingCode, c]));

// Characters people type around phone numbers, plus invisible direction marks
// that sneak in when a number is copied from Arabic text.
const PHONE_NOISE = /[\s\-.()\/\u00A0\u200E\u200F\u202A-\u202E\u2066-\u2069\u061C]/g;

/**
 * Parse a Gulf phone number typed in any common way:
 * "+968 9123 4567", "00968-91234567", "٠٥٠١٢٣٤٥٦٧" (with defaultCountry 'AE'), "(050) 123 4567".
 *
 * @param {string} input
 * @param {object} [options]
 * @param {'AE'|'SA'|'OM'|'KW'|'BH'|'QA'} [options.defaultCountry]  used when the number has no country code.
 * @returns {{ country: string, callingCode: string, national: string, e164: string } | null}
 */
export function parseGulfPhone(input, options = {}) {
  if (typeof input !== 'string') return null;
  let s = toLatinDigitsLocal(input).replace(PHONE_NOISE, '');
  if (s === '') return null;

  let international = false;
  if (s.startsWith('+')) {
    international = true;
    s = s.slice(1);
  } else if (s.startsWith('00')) {
    international = true;
    s = s.slice(2);
  }
  if (!/^\d+$/.test(s)) return null;

  let info = null;
  let national = s;
  if (international) {
    info = BY_CODE[s.slice(0, 3)] || null;
    if (!info) return null;
    national = s.slice(3);
    // "+971 050..." is a common mistake: drop the trunk 0 after the country code.
    if (info.trunk && national.startsWith('0')) national = national.slice(1);
  } else {
    const code = s.slice(0, 3);
    const fromPrefix = BY_CODE[code];
    if (fromPrefix && fromPrefix.lengths.includes(s.length - 3)) {
      // Country code typed without + or 00, e.g. "96891234567".
      info = fromPrefix;
      national = s.slice(3);
    } else if (options.defaultCountry) {
      info = COUNTRIES[String(options.defaultCountry).toUpperCase()] || null;
      if (!info) throw new RangeError(`Unsupported defaultCountry "${options.defaultCountry}"`);
      if (info.trunk && national.startsWith('0')) national = national.slice(1);
    } else {
      return null;
    }
  }

  if (!info.lengths.includes(national.length)) return null;
  if (national.startsWith('0')) return null;
  return {
    country: info.country,
    callingCode: info.callingCode,
    national,
    e164: `+${info.callingCode}${national}`,
  };
}

/** True when `input` is a well-formed Gulf phone number. */
export function isGulfPhone(input, options = {}) {
  return parseGulfPhone(input, options) !== null;
}

function groupNational(info, national) {
  if (national.length === 9) return `${national.slice(0, 2)} ${national.slice(2, 5)} ${national.slice(5)}`;
  if (info.country === 'AE') return `${national.slice(0, 1)} ${national.slice(1, 4)} ${national.slice(4)}`;
  return `${national.slice(0, 4)} ${national.slice(4)}`;
}

/**
 * Format a Gulf phone number for display.
 *
 * @param {string} input
 * @param {object} [options]
 * @param {'international'|'national'|'e164'} [options.style='international']
 * @param {'latin'|'arabic'} [options.digits='latin']
 * @param {boolean} [options.isolate=false]  wrap in LEFT-TO-RIGHT ISOLATE ... POP DIRECTIONAL ISOLATE
 *   so the number never flips inside Arabic text.
 * @param {string} [options.defaultCountry]
 * @returns {string|null} null when the input is not a valid Gulf number
 */
export function formatGulfPhone(input, options = {}) {
  const parsed = parseGulfPhone(input, options);
  if (!parsed) return null;
  const info = COUNTRIES[parsed.country];
  const style = options.style || 'international';

  let out;
  if (style === 'e164') out = parsed.e164;
  else if (style === 'national') out = (info.trunk ? '0' : '') + groupNational(info, parsed.national);
  else out = `+${parsed.callingCode} ${groupNational(info, parsed.national)}`;

  if (options.digits === 'arabic') out = toArabicIndic(out);
  if (options.isolate) out = `\u2066${out}\u2069`;
  return out;
}
