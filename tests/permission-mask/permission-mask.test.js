import { describe, it, expect } from 'vitest'

import {
  isWellFormedPermissionId,
  createPermissionMask,
  hasPermissionInMask,
  serializePermissionMask,
  parsePermissionMask,
} from '../../src/permission-mask/permission-mask.js'

// This package is catalog-free and purely generic. We exercise a synthetic
// contiguous range of IDs to prove the bit math holds across many bits; the
// specific length carries no meaning about any particular permission catalog.
const ALL_IDS = Array.from({ length: 161 }, (_, i) => String(i + 1))

describe('isWellFormedPermissionId', () => {
  it('accepts positive-integer strings', () => {
    for (const id of ['1', '2', '9', '10', '161', '200', '9999']) {
      expect(isWellFormedPermissionId(id)).toBe(true)
    }
  })

  it('rejects malformed values', () => {
    for (const bad of [
      '0',
      '01',
      '',
      ' 1',
      '1 ',
      '1.5',
      '-1',
      '+1',
      'abc',
      1,
      null,
      undefined,
      {},
    ]) {
      expect(isWellFormedPermissionId(bad)).toBe(false)
    }
  })
})

describe('createPermissionMask — deterministic vectors', () => {
  it("['1'] => 0x1", () => {
    expect(createPermissionMask(['1'])).toBe(1n)
    expect(serializePermissionMask(createPermissionMask(['1']))).toBe('0x1')
  })

  it("['2'] => 0x2", () => {
    expect(createPermissionMask(['2'])).toBe(2n)
    expect(serializePermissionMask(createPermissionMask(['2']))).toBe('0x2')
  })

  it("['1','2','3'] => 0x7", () => {
    expect(createPermissionMask(['1', '2', '3'])).toBe(7n)
    expect(serializePermissionMask(createPermissionMask(['1', '2', '3']))).toBe(
      '0x7',
    )
  })

  it("['161'] => high bit 160 (0x1 followed by 40 hex zeros)", () => {
    expect(createPermissionMask(['161'])).toBe(1n << 160n)
    expect(serializePermissionMask(createPermissionMask(['161']))).toBe(
      `0x1${'0'.repeat(40)}`,
    )
  })

  it('high IDs map to high bits (generic bit math, no catalog)', () => {
    expect(createPermissionMask(['200'])).toBe(1n << 199n)
    expect(createPermissionMask(['500'])).toBe(1n << 499n)
  })

  it('a full contiguous range (1..161) => 2^161 - 1', () => {
    expect(createPermissionMask(ALL_IDS)).toBe(2n ** 161n - 1n)
  })

  it('is order- and multiplicity-independent', () => {
    expect(createPermissionMask(['3', '1', '2', '1'])).toBe(
      createPermissionMask(['1', '2', '3']),
    )
  })

  it('empty collection => 0n', () => {
    expect(createPermissionMask([])).toBe(0n)
  })

  it('throws TypeError for non-iterable / string input', () => {
    expect(() => createPermissionMask('1')).toThrow(TypeError)
    expect(() => createPermissionMask(null)).toThrow(TypeError)
    expect(() => createPermissionMask(undefined)).toThrow(TypeError)
    expect(() => createPermissionMask(123)).toThrow(TypeError)
  })

  it('throws RangeError for a malformed ID (fail closed, no partial mask)', () => {
    expect(() => createPermissionMask(['1', '0'])).toThrow(RangeError)
    expect(() => createPermissionMask(['01'])).toThrow(RangeError)
    expect(() => createPermissionMask(['abc'])).toThrow(RangeError)
    expect(() => createPermissionMask([''])).toThrow(RangeError)
  })
})

describe('hasPermissionInMask', () => {
  it('grants exactly the bits that were set', () => {
    const mask = createPermissionMask(['1', '2', '200'])
    expect(hasPermissionInMask(mask, '1')).toBe(true)
    expect(hasPermissionInMask(mask, '2')).toBe(true)
    expect(hasPermissionInMask(mask, '200')).toBe(true)
    expect(hasPermissionInMask(mask, '3')).toBe(false)
    expect(hasPermissionInMask(mask, '199')).toBe(false)
  })

  it('fails closed for a non-BigInt or negative mask', () => {
    expect(hasPermissionInMask(/** @type {any} */ (1), '1')).toBe(false)
    expect(hasPermissionInMask(/** @type {any} */ ('0x1'), '1')).toBe(false)
    expect(hasPermissionInMask(-1n, '1')).toBe(false)
  })

  it('fails closed for a malformed permission ID', () => {
    const mask = createPermissionMask(['1'])
    expect(hasPermissionInMask(mask, '0')).toBe(false)
    expect(hasPermissionInMask(mask, 'abc')).toBe(false)
    expect(hasPermissionInMask(mask, /** @type {any} */ (1))).toBe(false)
  })
})

describe('serializePermissionMask / parsePermissionMask', () => {
  it('serializes to lowercase 0x-hex', () => {
    expect(serializePermissionMask(0n)).toBe('0x0')
    expect(serializePermissionMask(255n)).toBe('0xff')
  })

  it('throws for a non-BigInt / negative mask', () => {
    expect(() => serializePermissionMask(/** @type {any} */ (255))).toThrow(
      TypeError,
    )
    expect(() => serializePermissionMask(-1n)).toThrow(TypeError)
  })

  it('round-trips every representable mask', () => {
    for (const ids of [['1'], ['1', '2', '3'], ['161'], ['200'], ALL_IDS]) {
      const mask = createPermissionMask(ids)
      expect(parsePermissionMask(serializePermissionMask(mask))).toBe(mask)
    }
  })

  it('parse fails closed (null) for malformed input', () => {
    for (const bad of [
      '0xZZ',
      '7',
      '0X1',
      '0x',
      '',
      'ff',
      null,
      undefined,
      123,
      '0x1g',
    ]) {
      expect(parsePermissionMask(bad)).toBeNull()
    }
  })
})
