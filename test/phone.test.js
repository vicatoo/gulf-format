import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseGulfPhone, isGulfPhone, formatGulfPhone } from '../src/index.js';

// All numbers below are made-up examples in the right shape, not real subscribers.

test('international input with + or 00 in every GCC country', () => {
  assert.equal(parseGulfPhone('+971 50 123 4567').e164, '+971501234567');
  assert.equal(parseGulfPhone('+966 55 123 4567').e164, '+966551234567');
  assert.equal(parseGulfPhone('00968 9123 4567').e164, '+96891234567');
  assert.equal(parseGulfPhone('+965 6123 4567').e164, '+96561234567');
  assert.equal(parseGulfPhone('+973 3612 3456').e164, '+97336123456');
  assert.equal(parseGulfPhone('+974 5512 3456').e164, '+97455123456');
});

test('parse result carries country, calling code and national number', () => {
  assert.deepEqual(parseGulfPhone('+968 9123 4567'), {
    country: 'OM',
    callingCode: '968',
    national: '91234567',
    e164: '+96891234567',
  });
});

test('local input needs defaultCountry; the trunk 0 is removed in AE and SA', () => {
  assert.equal(parseGulfPhone('050 123 4567'), null);
  assert.equal(parseGulfPhone('050 123 4567', { defaultCountry: 'AE' }).e164, '+971501234567');
  assert.equal(parseGulfPhone('0551234567', { defaultCountry: 'SA' }).e164, '+966551234567');
  assert.equal(parseGulfPhone('9123 4567', { defaultCountry: 'OM' }).e164, '+96891234567');
  assert.equal(parseGulfPhone('02 123 4567', { defaultCountry: 'AE' }).e164, '+97121234567');
});

test('country code typed without + or 00 is recognised', () => {
  assert.equal(parseGulfPhone('96891234567').country, 'OM');
  assert.equal(parseGulfPhone('971501234567').country, 'AE');
});

test('Arabic-Indic digits and copied direction marks are cleaned', () => {
  assert.equal(parseGulfPhone('+٩٦٨ ٩١٢٣ ٤٥٦٧').e164, '+96891234567');
  assert.equal(parseGulfPhone('٠٥٠١٢٣٤٥٦٧', { defaultCountry: 'AE' }).e164, '+971501234567');
  assert.equal(parseGulfPhone('\u200E+968 9123 4567\u200F').e164, '+96891234567');
  assert.equal(parseGulfPhone('+۹۶۶ ۵۵ ۱۲۳ ۴۵۶۷').e164, '+966551234567');
});

test('a trunk 0 after the country code is forgiven in AE and SA', () => {
  assert.equal(parseGulfPhone('+971 050 123 4567').e164, '+971501234567');
});

test('invalid input returns null', () => {
  assert.equal(parseGulfPhone(''), null);
  assert.equal(parseGulfPhone('+1 212 555 0100'), null, 'not a GCC country');
  assert.equal(parseGulfPhone('+968 9123 456'), null, 'too short');
  assert.equal(parseGulfPhone('+968 9123 45678'), null, 'too long');
  assert.equal(parseGulfPhone('+968 0123 4567'), null, 'national number cannot start with 0');
  assert.equal(parseGulfPhone('call me'), null);
  assert.equal(parseGulfPhone(12345678), null);
  assert.equal(isGulfPhone('+974 5512 3456'), true);
  assert.equal(isGulfPhone('+974 5512'), false);
  assert.throws(() => parseGulfPhone('91234567', { defaultCountry: 'EG' }), /Unsupported defaultCountry/);
});

test('international display grouping', () => {
  assert.equal(formatGulfPhone('+971501234567'), '+971 50 123 4567');
  assert.equal(formatGulfPhone('+97121234567'), '+971 2 123 4567');
  assert.equal(formatGulfPhone('+966551234567'), '+966 55 123 4567');
  assert.equal(formatGulfPhone('+96891234567'), '+968 9123 4567');
  assert.equal(formatGulfPhone('+97336123456'), '+973 3612 3456');
});

test('national and E.164 styles', () => {
  assert.equal(formatGulfPhone('+971501234567', { style: 'national' }), '050 123 4567');
  assert.equal(formatGulfPhone('+966551234567', { style: 'national' }), '055 123 4567');
  assert.equal(formatGulfPhone('+96891234567', { style: 'national' }), '9123 4567');
  assert.equal(formatGulfPhone('0501234567', { defaultCountry: 'AE', style: 'e164' }), '+971501234567');
});

test('Arabic digits and LTR isolation for Arabic text', () => {
  assert.equal(formatGulfPhone('+96891234567', { digits: 'arabic' }), '+٩٦٨ ٩١٢٣ ٤٥٦٧');
  const isolated = formatGulfPhone('+96891234567', { isolate: true });
  assert.equal(isolated, '\u2066+968 9123 4567\u2069');
  assert.equal(formatGulfPhone('nope'), null);
});
