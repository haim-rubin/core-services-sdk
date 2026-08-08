/**
 * Generic permission-mask primitives.
 *
 * A permission ID is a **string** holding a positive decimal integer starting
 * at `'1'`. The ID itself is the bit position inside the mask:
 *
 * ```js
 * bitIndex = Number(permissionId) - 1
 * ```
 *
 * This module is intentionally a pure, framework-free, catalog-free copy of the
 * mask math so it can live alongside a service's own permission catalog without
 * depending on it. It knows nothing about which IDs are "real" — only about
 * their syntactic form. Deciding whether an ID is a legitimate permission (i.e.
 * exists in some catalog) is the caller's responsibility.
 *
 * All arithmetic uses `BigInt`. JavaScript's `Number` bitwise operators are
 * never used, because they truncate to 32 bits and would silently drop every
 * permission whose ID exceeds 32.
 *
 * The exact same algorithm is implemented, by deliberate design, in
 * `@fchange-ltd/taxdrop-core-iso`. Both packages carry identical deterministic
 * test vectors so the two implementations can never drift apart.
 */
/**
 * Checks whether a value is a syntactically well-formed permission ID: a string
 * holding a positive decimal integer, with no sign, whitespace, decimal point,
 * exponent, or leading zero.
 *
 * Well-formedness does not imply the ID is a real permission — only that it can
 * address a bit. Catalog membership is checked elsewhere by the caller.
 *
 * @param {unknown} permissionId - Candidate permission ID
 * @returns {boolean} `true` when the value is a positive-integer string
 */
export function isWellFormedPermissionId(permissionId: unknown): boolean
/**
 * Builds a `BigInt` permission mask from a collection of permission IDs.
 *
 * Each permission ID sets exactly one bit, at `Number(permissionId) - 1`, using
 * bitwise OR. Repeated IDs are idempotent (deduplicated), so the same input in
 * any order and with any multiplicity yields the same mask.
 *
 * Fails closed: invalid input throws instead of returning a partial mask, so a
 * malformed permission set can never be mistaken for a valid grant.
 *
 * @param {Iterable<string>} permissionIds - Array or iterable of permission ID strings
 * @returns {bigint} The permission mask; `0n` for an empty collection
 * @throws {TypeError} When `permissionIds` is not an iterable of values
 * @throws {RangeError} When any entry is not a well-formed permission ID
 *
 * @example
 * createPermissionMask(['1']) // => 1n
 * createPermissionMask(['1', '2', '3']) // => 7n
 */
export function createPermissionMask(permissionIds: Iterable<string>): bigint
/**
 * Tests whether a permission mask grants a permission, using bitwise AND on the
 * bit at `Number(permissionId) - 1`.
 *
 * Fails closed: returns `false` — never throws — for a non-`BigInt` mask, a
 * negative mask, or a permission ID that is not well-formed. An unanswerable
 * check is treated as "not granted".
 *
 * @param {bigint} permissionMask - Mask produced by {@link createPermissionMask}
 * @param {string} permissionId - Permission ID to test
 * @returns {boolean} `true` only when the mask is valid and the permission bit is set
 */
export function hasPermissionInMask(
  permissionMask: bigint,
  permissionId: string,
): boolean
/**
 * Serializes a `BigInt` permission mask to a lowercase `0x`-prefixed hex string.
 *
 * A serialized mask survives JSON round-trips without precision loss, unlike a
 * `BigInt`, which cannot be JSON-serialized at all.
 *
 * @param {bigint} permissionMask - Mask produced by {@link createPermissionMask}
 * @returns {string} Lowercase hexadecimal string with a `0x` prefix
 * @throws {TypeError} When `permissionMask` is not a non-negative `BigInt`
 */
export function serializePermissionMask(permissionMask: bigint): string
/**
 * Parses a serialized `0x`-hex permission mask back into a `BigInt`.
 *
 * Fails closed: returns `null` for any value that is not a well-formed
 * `0x`-prefixed lowercase-hex string, so a malformed mask can never be mistaken
 * for a grant on the verification side.
 *
 * @param {unknown} serializedMask - Candidate serialized mask
 * @returns {bigint | null} Parsed mask, or `null` when malformed
 */
export function parsePermissionMask(serializedMask: unknown): bigint | null
