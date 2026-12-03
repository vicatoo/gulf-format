# gulf-format

Format Gulf (GCC) money and phone numbers correctly, in English and Arabic. Zero dependencies.

<div dir="rtl">

**بالعربية:** مكتبة صغيرة بلا اعتماديات لتنسيق عملات دول الخليج الست وأرقام هواتفها تنسيقًا صحيحًا: ثلاث خانات عشرية للريال العماني والدينارين الكويتي والبحريني، وخانتان للدرهم والريالين السعودي والقطري، مع الأرقام العربية والفواصل العربية، وتحويل أرقام الهاتف المكتوبة بأي شكل إلى صيغة E.164 الدولية.

</div>

## Why

Three Gulf currencies use three decimals: the Omani rial, the Kuwaiti dinar and the Bahraini dinar. gulf-format knows the decimals of every Gulf currency, so `12.345` Omani rials display as `OMR 12.345` and go to a payment API as `12345` baisa.

People type phone numbers in many ways: with `+`, `00`, a local `0`, spaces, dashes, Arabic-Indic digits (`٩٦٨`), and invisible direction marks copied from Arabic chats. This library accepts all of them and gives you one clean E.164 number.

## Install

```sh
npm install github:vicatoo/gulf-format
```

Node 20 or newer, or any modern browser (ES modules).

## Money

```js
import { formatMoney, toMinorUnits, fromMinorUnits, minorUnits } from '@vicatoo/gulf-format';

formatMoney(150, 'OMR');                                  // 'OMR 150.000'
formatMoney(1234.5, 'AED');                               // 'AED 1,234.50'
formatMoney(150, 'OMR', { locale: 'ar' });                // '150.000 ر.ع.'
formatMoney(1234.5, 'AED', { locale: 'ar', digits: 'arabic' }); // '١٬٢٣٤٫٥٠ د.إ'
formatMoney(150, 'OMR', { trimZeros: true });             // 'OMR 150'

minorUnits('KWD');            // 3
toMinorUnits(12.345, 'OMR');  // 12345  (baisa, for payment APIs)
fromMinorUnits(1999, 'AED');  // '19.99'
```

| Currency | Decimals | Arabic |
| --- | --- | --- |
| AED UAE dirham | 2 | د.إ |
| SAR Saudi riyal | 2 | ر.س |
| QAR Qatari riyal | 2 | ر.ق |
| OMR Omani rial | 3 | ر.ع. |
| KWD Kuwaiti dinar | 3 | د.ك |
| BHD Bahraini dinar | 3 | د.ب |

Decimals follow ISO 4217.

**Options for `formatMoney`**

| Option | Values | Default |
| --- | --- | --- |
| `locale` | `'en'` (code before amount), `'ar'` (amount before abbreviation) | `'en'` |
| `digits` | `'latin'`, `'arabic'` (٠١٢٣٤٥٦٧٨٩ with Arabic separators ٫ and ٬) | `'latin'` |
| `symbol` | `'code'`, `'local'` (Arabic abbreviation), `'none'` | `'code'` for en, `'local'` for ar |
| `trimZeros` | drop an all-zero fraction | `false` |
| `grouping` | thousands separators | `true` |

**Rounding** is half away from zero and done on the decimal digits, not on binary floats, so `1.005 AED` becomes `1.01`, not `1.00`. Amounts can be numbers, strings (`'1,250.5'`, `'١٢٫٥'`) or BigInt. Strings use `.` or `٫` as the decimal point; `1.250,5` style is not supported.

## Phones

```js
import { parseGulfPhone, formatGulfPhone, isGulfPhone } from '@vicatoo/gulf-format';

parseGulfPhone('+968 9123 4567');
// { country: 'OM', callingCode: '968', national: '91234567', e164: '+96891234567' }

parseGulfPhone('٠٥٠١٢٣٤٥٦٧', { defaultCountry: 'AE' }).e164; // '+971501234567'
parseGulfPhone('00966 55 123 4567').e164;                     // '+966551234567'

formatGulfPhone('+971501234567');                        // '+971 50 123 4567'
formatGulfPhone('+971501234567', { style: 'national' }); // '050 123 4567'
formatGulfPhone('+96891234567', { digits: 'arabic' });   // '+٩٦٨ ٩١٢٣ ٤٥٦٧'
formatGulfPhone('+96891234567', { isolate: true });      // '\u2066+968 9123 4567\u2069'

isGulfPhone('+974 5512'); // false
```

| Country | Code | National digits | Local trunk 0 |
| --- | --- | --- | --- |
| United Arab Emirates (AE) | +971 | 8 (landline) or 9 (mobile) | yes |
| Saudi Arabia (SA) | +966 | 9 | yes |
| Oman (OM) | +968 | 8 | no |
| Kuwait (KW) | +965 | 8 | no |
| Bahrain (BH) | +973 | 8 | no |
| Qatar (QA) | +974 | 8 | no |

What the parser does:

- accepts `+`, `00`, or the country code typed alone (`96891234567`);
- needs `defaultCountry` for a local number with no country code;
- converts Arabic-Indic (`٠-٩`) and Eastern Arabic-Indic (`۰-۹`) digits;
- removes spaces, dashes, dots, brackets and invisible bidi marks (U+200E, U+200F, U+202A–U+202E, U+2066–U+2069, U+061C);
- forgives a trunk `0` after the country code (`+971 050…`);
- checks the country code and the national length, and returns `null` unless both are valid.

It does not check whether a number is a mobile line or is in service: operators add and change number ranges. Use a carrier lookup when that matters.

**`isolate: true`** wraps the number in LEFT-TO-RIGHT ISOLATE (U+2066) and POP DIRECTIONAL ISOLATE (U+2069). Inside an Arabic sentence, a bare `+968 9123 4567` can render with its parts flipped. The isolate keeps it in reading order. For more right-to-left helpers, see [rtl-text-kit](https://github.com/vicatoo/rtl-text-kit).

## TypeScript

Types ship in `src/index.d.ts`.

## Tests

```sh
npm test
```

The tests use Node's built-in test runner and need no install. Every phone number in them is a made-up example in the right shape.

## License

MIT © 2026 Vicatoo, Inc. Made by the team behind [VICATOO](https://www.vicatoo.com), hotel apartments and suites for families.
