'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { isValidThaiId, maskThaiId } = require('../src/thai-id');

// เลขทดสอบสร้างขึ้นให้ checksum ถูก ไม่ใช่เลขของบุคคลจริง
const VALID = '1103700012346';

test('เลขที่ checksum ถูกต้อง ผ่าน', () => {
  assert.equal(isValidThaiId(VALID), true);
});

test('รับรูปแบบที่มีขีดและช่องว่าง', () => {
  assert.equal(isValidThaiId('1-1037-00012-34-6'), true);
  assert.equal(isValidThaiId('1 1037 00012 34 6'), true);
});

test('checksum ผิด ไม่ผ่าน', () => {
  assert.equal(isValidThaiId('1103700012347'), false);
});

test('ความยาวผิดหรือไม่ใช่ตัวเลข ไม่ผ่าน', () => {
  assert.equal(isValidThaiId('123'), false);
  assert.equal(isValidThaiId('11037000123AB'), false);
  assert.equal(isValidThaiId(undefined), false);
});

test('mask ไม่เผยเลขกลาง', () => {
  assert.equal(maskThaiId(VALID), '1-1037-xxxxx-xx-6');
});
