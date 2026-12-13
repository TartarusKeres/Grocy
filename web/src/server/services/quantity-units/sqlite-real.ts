// Owner WP: P2-03
import "server-only";

/**
 * SQLite's text rendering of a REAL (`CAST(x AS TEXT)`, or a REAL stored in a TEXT column), as
 * the SQLite of the trigger-parity oracle does it (`vdbeMemRenderNum`: `"%!.17g"`, with the
 * shortening heuristic of `sqlite3FpDecode`): 18 significant digits, rounded again to 17 unless
 * a shorter form round-trips; trailing zeros dropped but always a decimal point (`1000.0`);
 * exponent notation (`5.0e-05`, `1.0e+17`) below 1e-4 and from 1e17. Legacy writes the factor of
 * `cache__quantity_unit_conversions_resolved` (a TEXT column) this way.
 */
export function sqliteRealToText(value: number): string {
  if (Number.isNaN(value)) return "";
  if (!Number.isFinite(value)) return value > 0 ? "Inf" : "-Inf";
  if (value === 0) return "0.0";
  const sign = value < 0 ? "-" : "";
  const r = Math.abs(value);

  const { z, exp } = fp2Convert10(r);
  const n = z.length;
  let iDP = n + exp;

  let iRound = 17;
  const roundTrips = (digits: bigint, p: number) => r === Number(`${digits}e${p}`);
  if (z[15] === 9 && z[14] === 9) {
    let jj = 14;
    while (jj > 0 && z[jj - 1] === 9) jj--;
    const v2 = jj === 0 ? 1n : BigInt(z.slice(0, jj).join("")) + 1n;
    if (roundTrips(v2, exp + n - jj)) iRound = jj + 1;
  } else if (iDP >= n || (z[15] === 0 && z[14] === 0 && z[13] === 0)) {
    let jj = 13;
    while (z[jj - 1] === 0) jj--;
    if (roundTrips(BigInt(z.slice(0, jj).join("")), exp + n - jj)) iRound = jj + 1;
  }

  let digits = z.slice(0, iRound);
  if (z[iRound]! >= 5) {
    let j = iRound - 1;
    for (;;) {
      digits[j]! += 1;
      if (digits[j]! <= 9) break;
      digits[j] = 0;
      if (j === 0) {
        digits = [1, ...digits];
        iDP++;
        break;
      }
      j--;
    }
  }
  let text = digits.join("").replace(/0+$/, "") || "0";

  const exponent = iDP - 1;
  if (exponent < -4 || exponent > 16) {
    const e2 = Math.abs(exponent).toString().padStart(2, "0");
    return `${sign}${text[0]}.${text.slice(1) || "0"}e${exponent < 0 ? "-" : "+"}${e2}`;
  }
  if (iDP <= 0) return `${sign}0.${"0".repeat(-iDP)}${text}`;
  text = text.padEnd(iDP, "0");
  return `${sign}${text.slice(0, iDP)}.${text.slice(iDP) || "0"}`;
}

const pwr10to2 = (p: number) => Math.floor((p * 108853) / 32768);
const pwr2to10 = (p: number) => Math.floor((p * 78913) / 262144);
const TWO64 = 1n << 64n;

/** The most significant 64 bits of 10^p (SQLite `powerOfTen`, rounded like `mkfptab --round`). */
function powerOfTen(p: number): bigint {
  const shift = 63 - pwr10to2(p);
  if (p >= 0) {
    const v = 10n ** BigInt(p);
    return shift >= 0 ? v << BigInt(shift) : v >> BigInt(-shift);
  }
  return (1n << BigInt(shift)) / 10n ** BigInt(-p);
}

/** SQLite `sqlite3Fp2Convert10(m, e, 18)`: r ≈ digits × 10^exp with 18 digits. */
function fp2Convert10(r: number): { z: number[]; exp: number } {
  const view = new DataView(new ArrayBuffer(8));
  view.setFloat64(0, r);
  let bits = view.getBigUint64(0);
  let e = Number((bits >> 52n) & 0x7ffn);
  bits &= 0xfffffffffffffn;
  let m: bigint;
  if (e === 0) {
    const nn = 64 - bits.toString(2).length;
    m = bits << BigInt(nn);
    e = -1074 - nn;
  } else {
    m = (bits << 11n) | (1n << 63n);
    e -= 1086;
  }
  const p = 18 - 1 - pwr2to10(e + 63);
  let h = (m * powerOfTen(p)) / TWO64;
  h >>= BigInt(-(e + pwr10to2(p) + 2));
  const d = (h + ((h << 1n) & 2n)) >> 1n;
  return { z: d.toString().split("").map(Number), exp: -p };
}
