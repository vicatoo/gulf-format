import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CURRENCIES,
  minorUnits,
  toMinorUnits,
  fromMinorUnits,
  formatMoney,
} from '../src/index.js';

test('minor units follow ISO 4217', () => {
  assert.equal(minorUnits('AED'), 2);
  assert.equal(minorUnits('SAR'), 2);
  assert.equal(minorUnits('QAR'), 2);
  assert.equal(minorUnits('OMR'), 3);
  assert.equal(minorUnits('KWD'), 3);
  assert.equal(minorUnits('BHD'), 3);
  assert.equal(minorUnits('omr'), 3, 'currency code is case-insensitive');
  assert.deepEqual(Object.keys(CURRENCIES).sort(), ['AED', 'BHD', 'KWD', 'OMR', 'QAR', 'SAR']);
});

test('unsupported currency throws a clear error', () => {
  assert.throws(() => formatMoney(10, 'USD'), /Unsupported currency "USD"/);
});

test('English format: code first, fixed decimals, thousands separators', () => {
  assert.equal(formatMoney(1234.5, 'AED'), 'AED 1,234.50');
  assert.equal(formatMoney(150, 'OMR'), 'OMR 150.000');
  assert.equal(formatMoney(0.25, 'KWD'), 'KWD 0.250');
  assert.equal(formatMoney(1234567.891, 'BHD'), 'BHD 1,234,567.891');
  assert.equal(formatMoney(-75.5, 'SAR'), 'SAR -75.50');
});

test('Arabic format: amount first, local abbreviation', () => {
  assert.equal(formatMoney(150, 'OMR', { locale: 'ar' }), '150.000 ر.ع.');
  assert.equal(formatMoney(99.9, 'SAR', { locale: 'ar' }), '99.90 ر.س');
  assert.equal(formatMoney(5, 'KWD', { locale: 'ar', symbol: 'code' }), '5.000 KWD');
});

test('Arabic-Indic digits use Arabic decimal and thousands separators', () => {
  assert.equal(formatMoney(1234.5, 'AED', { locale: 'ar', digits: 'arabic' }), '١٬٢٣٤٫٥٠ د.إ');
  assert.equal(formatMoney(12.345, 'OMR', { locale: 'ar', digits: 'arabic' }), '١٢٫٣٤٥ ر.ع.');
});

test('rounding is half away from zero and free of float errors', () => {
  assert.equal(formatMoney(1.005, 'AED', { symbol: 'none' }), '1.01');
  assert.equal(formatMoney(2.675, 'SAR', { symbol: 'none' }), '2.68');
  assert.equal(formatMoney(0.0005, 'OMR', { symbol: 'none' }), '0.001');
  assert.equal(formatMoney(0.0004, 'OMR', { symbol: 'none' }), '0.000');
  assert.equal(formatMoney(-1.005, 'AED', { symbol: 'none' }), '-1.01');
  assert.equal(formatMoney(1e-7, 'KWD', { symbol: 'none' }), '0.000');
  assert.equal(formatMoney(1e21, 'AED', { symbol: 'none', grouping: false }), '1000000000000000000000.00');
});

test('string amounts, including Arabic digits and separators, are accepted', () => {
  assert.equal(formatMoney('1,250.5', 'QAR'), 'QAR 1,250.50');
  assert.equal(formatMoney('١٢٫٥', 'OMR'), 'OMR 12.500');
  assert.equal(formatMoney(10n, 'KWD'), 'KWD 10.000');
  assert.throws(() => formatMoney('abc', 'AED'), /Not a valid amount/);
  assert.throws(() => formatMoney(NaN, 'AED'), /finite/);
});

test('options: trimZeros, grouping, symbol none', () => {
  assert.equal(formatMoney(150, 'OMR', { trimZeros: true }), 'OMR 150');
  assert.equal(formatMoney(150.5, 'OMR', { trimZeros: true }), 'OMR 150.500');
  assert.equal(formatMoney(1234567, 'SAR', { grouping: false }), 'SAR 1234567.00');
  assert.equal(formatMoney(3, 'BHD', { symbol: 'none' }), '3.000');
});

test('minor units round-trip for payment APIs', () => {
  assert.equal(toMinorUnits(12.345, 'OMR'), 12345);
  assert.equal(toMinorUnits(0.25, 'KWD'), 250);
  assert.equal(toMinorUnits(19.99, 'AED'), 1999);
  assert.equal(toMinorUnits('0.1', 'SAR') + toMinorUnits('0.2', 'SAR'), 30);
  assert.equal(fromMinorUnits(12345, 'OMR'), '12.345');
  assert.equal(fromMinorUnits(5, 'BHD'), '0.005');
  assert.equal(fromMinorUnits(-1999, 'AED'), '-19.99');
  for (const amount of ['0.001', '1.5', '999.999', '123456.789']) {
    assert.equal(fromMinorUnits(toMinorUnits(amount, 'KWD'), 'KWD'), Number(amount).toFixed(3));
  }
});
