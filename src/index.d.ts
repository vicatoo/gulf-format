export type GulfCurrency = 'AED' | 'SAR' | 'QAR' | 'OMR' | 'KWD' | 'BHD';
export type GulfCountry = 'AE' | 'SA' | 'OM' | 'KW' | 'BH' | 'QA';

export interface CurrencyInfo {
  readonly code: GulfCurrency;
  readonly decimals: 2 | 3;
  readonly ar: string;
  readonly nameEn: string;
  readonly nameAr: string;
}

export interface CountryInfo {
  readonly country: GulfCountry;
  readonly callingCode: string;
  readonly lengths: readonly number[];
  readonly trunk: boolean;
}

export const CURRENCIES: Readonly<Record<GulfCurrency, CurrencyInfo>>;
export const COUNTRIES: Readonly<Record<GulfCountry, CountryInfo>>;

export interface FormatMoneyOptions {
  locale?: 'en' | 'ar';
  digits?: 'latin' | 'arabic';
  symbol?: 'code' | 'local' | 'none';
  trimZeros?: boolean;
  grouping?: boolean;
}

export function minorUnits(currency: GulfCurrency | string): number;
export function toMinorUnits(amount: number | string | bigint, currency: GulfCurrency | string): number;
export function fromMinorUnits(minor: number | bigint, currency: GulfCurrency | string): string;
export function formatMoney(
  amount: number | string | bigint,
  currency: GulfCurrency | string,
  options?: FormatMoneyOptions,
): string;

export interface ParsedGulfPhone {
  country: GulfCountry;
  callingCode: string;
  national: string;
  e164: string;
}

export interface ParsePhoneOptions {
  defaultCountry?: GulfCountry;
}

export interface FormatPhoneOptions extends ParsePhoneOptions {
  style?: 'international' | 'national' | 'e164';
  digits?: 'latin' | 'arabic';
  isolate?: boolean;
}

export function parseGulfPhone(input: string, options?: ParsePhoneOptions): ParsedGulfPhone | null;
export function isGulfPhone(input: string, options?: ParsePhoneOptions): boolean;
export function formatGulfPhone(input: string, options?: FormatPhoneOptions): string | null;
