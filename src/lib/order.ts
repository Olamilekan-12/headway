/**
 * Fractional ordering. A task's place in a column is a short string, and the order is plain string order.
 * To drop a task between two neighbours, take a string that sorts between theirs: nothing else has to move,
 * so a drag is one write however long the column is, and two people dragging different tasks never collide.
 *
 * A key has two parts. The first is a whole number whose first letter says how many digits it has
 * ("a" then one digit, "b" then two, and so on; capitals count down for numbers before zero), so appending
 * to a column grows keys logarithmically instead of by a character every few cards. The second is an
 * optional fraction, used when something has to go between two neighbours. Digits are 0-9, A-Z, a-z, which
 * sort in that order under byte comparison (the database column uses collation "C" for this reason), and a
 * fraction never ends in "0", or there would be no room left to put anything before it.
 *
 * The scheme is the one David Greenspan describes in "Implementing Fractional Indexing", written out here
 * for Headway with its own validation and column helpers.
 */
const DIGITS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const ZERO = DIGITS[0];
const TOP = DIGITS[DIGITS.length - 1];
const SMALLEST = `A${ZERO.repeat(26)}`;

/** Longest key the database accepts. A column that nears it should be renumbered with `orderRun`. */
export const MAX_KEY_LENGTH = 64;
/** Past this length a key is worth renumbering the column for, long before the hard limit. */
export const REBALANCE_AT = 40;

function integerLength(head: string): number {
  if (head >= "a" && head <= "z") return head.charCodeAt(0) - 96 + 1;
  if (head >= "A" && head <= "Z") return 90 - head.charCodeAt(0) + 2;
  throw new Error(`Not an order key: it starts with "${head}".`);
}

function integerPart(key: string): string {
  const length = integerLength(key[0]);
  if (length > key.length) throw new Error(`Not an order key: "${key}" is too short for its first letter.`);
  return key.slice(0, length);
}

function validate(key: string): void {
  if (key === SMALLEST) throw new Error(`Not an order key: "${key}" is the one value nothing can precede.`);
  if (integerPart(key).length < key.length && key.endsWith(ZERO)) throw new Error(`Not an order key: "${key}" has a fraction ending in zero.`);
}

/** True for a key this module could have produced, and the database accepts. */
export function isOrderKey(key: string): boolean {
  if (!key || key.length > MAX_KEY_LENGTH || !/^[A-Za-z][0-9A-Za-z]*$/.test(key)) return false;
  try {
    validate(key);
    return true;
  } catch {
    return false;
  }
}

/** A fraction strictly between `a` ("" for the start) and `b` (null for no upper bound). */
function midpoint(a: string, b: string | null): string {
  if (b !== null) {
    // Skip the digits they share, padding `a` with zeros as it runs out, then split what is left.
    let shared = 0;
    while ((a[shared] ?? ZERO) === b[shared]) shared++;
    if (shared > 0) return b.slice(0, shared) + midpoint(a.slice(shared), b.slice(shared));
  }
  const low = a ? DIGITS.indexOf(a[0]) : 0;
  const high = b !== null ? DIGITS.indexOf(b[0]) : DIGITS.length;
  if (high - low > 1) return DIGITS[Math.round((low + high) / 2)];
  // The leading digits are neighbours, so there is no digit between them: go one digit deeper.
  if (b !== null && b.length > 1) return b[0];
  return DIGITS[low] + midpoint(a.slice(1), null);
}

/** The whole number after `n`, or null when `n` is the largest there is. */
function increment(n: string): string | null {
  const head = n[0];
  const digits = n.slice(1).split("");
  let carry = true;
  for (let i = digits.length - 1; carry && i >= 0; i--) {
    const next = DIGITS.indexOf(digits[i]) + 1;
    if (next === DIGITS.length) digits[i] = ZERO;
    else {
      digits[i] = DIGITS[next];
      carry = false;
    }
  }
  if (!carry) return head + digits.join("");
  if (head === "Z") return `a${ZERO}`;
  if (head === "z") return null;
  const nextHead = String.fromCharCode(head.charCodeAt(0) + 1);
  // Moving up a letter adds a digit for lowercase and takes one away for capitals.
  if (nextHead > "a") digits.push(ZERO);
  else digits.pop();
  return nextHead + digits.join("");
}

/** The whole number before `n`, or null when `n` is the smallest there is. */
function decrement(n: string): string | null {
  const head = n[0];
  const digits = n.slice(1).split("");
  let borrow = true;
  for (let i = digits.length - 1; borrow && i >= 0; i--) {
    const prev = DIGITS.indexOf(digits[i]) - 1;
    if (prev === -1) digits[i] = TOP;
    else {
      digits[i] = DIGITS[prev];
      borrow = false;
    }
  }
  if (!borrow) return head + digits.join("");
  if (head === "a") return `Z${TOP}`;
  if (head === "A") return null;
  const prevHead = String.fromCharCode(head.charCodeAt(0) - 1);
  if (prevHead < "Z") digits.push(TOP);
  else digits.pop();
  return prevHead + digits.join("");
}

/** The key for a task that goes between `before` and `after`. Pass null at either end of the column. */
export function orderBetween(before: string | null, after: string | null): string {
  if (before !== null) validate(before);
  if (after !== null) validate(after);
  if (before !== null && after !== null && before >= after) throw new Error(`Cannot order between "${before}" and "${after}": they are out of order.`);

  if (before === null && after === null) return `a${ZERO}`;

  if (before === null) {
    const whole = integerPart(after!);
    const fraction = after!.slice(whole.length);
    if (whole === SMALLEST) return whole + midpoint("", fraction);
    if (whole < after!) return whole;
    const earlier = decrement(whole);
    if (earlier === null) throw new Error("Nothing can be ordered before that key.");
    return earlier;
  }

  const wholeBefore = integerPart(before);
  const fractionBefore = before.slice(wholeBefore.length);
  if (after === null) {
    const later = increment(wholeBefore);
    return later === null ? wholeBefore + midpoint(fractionBefore, null) : later;
  }

  const wholeAfter = integerPart(after);
  const fractionAfter = after.slice(wholeAfter.length);
  if (wholeBefore === wholeAfter) return wholeBefore + midpoint(fractionBefore, fractionAfter);
  const later = increment(wholeBefore);
  if (later === null) throw new Error("Nothing can be ordered after that key.");
  return later < after ? later : wholeBefore + midpoint(fractionBefore, null);
}

/**
 * `count` keys in order, all between `before` and `after`. For filling or renumbering a column. Keys are
 * spread evenly, so a long run stays short; adding to either open end simply counts up or down.
 */
export function orderRun(count: number, before: string | null = null, after: string | null = null): string[] {
  if (count <= 0) return [];
  if (after === null) {
    const keys: string[] = [];
    let last = before;
    for (let i = 0; i < count; i++) keys.push((last = orderBetween(last, null)));
    return keys;
  }
  if (before === null) {
    const keys: string[] = [];
    let first: string | null = after;
    for (let i = 0; i < count; i++) keys.push((first = orderBetween(null, first)));
    return keys.reverse();
  }
  const middle = orderBetween(before, after);
  const left = Math.floor((count - 1) / 2);
  return [...orderRun(left, before, middle), middle, ...orderRun(count - 1 - left, middle, after)];
}

/** True when a key has grown long enough that the column it belongs to should be renumbered. */
export const needsRenumbering = (key: string) => key.length >= REBALANCE_AT;
