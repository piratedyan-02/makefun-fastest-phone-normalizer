// Fastest Phone Normalizer: messy international numbers -> E.164 or INVALID.
// Entry for make.fun bounty "Fastest Phone Normalizer" ($2,
// https://make.fun/bounty/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984),
// by @piratedyan-02. Node 22, standard library only.
//
// Implements the bounty's exact seven steps in one pass over the input bytes:
// extension tail (x / ext / ext. / extension / #, 1-6 digits) dropped; noise
// (space, tab, - . / ( )) removed, one leading + allowed; one international
// prefix only (+, 00 or 011), a bare trunk 0 is INVALID, ten bare digits
// starting 2-9 are North American; then the 46-code calling-code table with
// its trunk-0 rule and national-number lengths (Italy +39 keeps its 0, +1
// national numbers begin 2-9). Anything else is INVALID.
// Reads /input/<id>.in, writes /output/<id>.out (MAKEFUN_INPUT_DIR /
// MAKEFUN_OUTPUT_DIR override); with no input file, stdin -> stdout.
import * as fs from "fs";
import * as path from "path";

// Table rows: [calling code, trunk 0?, national lengths].
const ROWS = [
  [1,0,[10]],[20,1,[8,9,10]],[27,1,[9]],[30,0,[10]],[31,1,[9]],[32,1,[8,9]],
  [33,1,[9]],[34,0,[9]],[39,0,[6,7,8,9,10,11]],[40,1,[9]],[41,1,[9]],
  [44,1,[9,10]],[45,0,[8]],[46,1,[7,8,9]],[47,0,[8]],[48,0,[9]],
  [49,1,[6,7,8,9,10,11]],[51,1,[8,9]],[52,0,[10]],[55,1,[10,11]],[56,0,[9]],
  [60,1,[8,9,10]],[61,1,[9]],[64,1,[8,9,10]],[65,0,[8]],[66,1,[8,9]],
  [81,1,[9,10]],[82,1,[8,9,10]],[84,1,[9,10]],[86,1,[10,11]],[90,1,[10]],
  [91,1,[10]],[92,1,[9,10]],[94,1,[9]],
  [212,1,[9]],[234,1,[8,10]],[254,1,[9]],[351,0,[9]],[353,1,[7,8,9]],
  [380,1,[9]],[420,0,[9]],[852,0,[8]],[886,1,[8,9]],[966,1,[9]],
  [971,1,[8,9]],[972,1,[8,9]],
];
// Packed lookup: trunk bit (1<<16) | length mask (bit L set = length L ok),
// plus code length in bits 17-18. Indexed by numeric 2- or 3-digit prefix.
const T2 = new Int32Array(100);
const T3 = new Int32Array(1000);
for (const [code, trunk, lens] of ROWS) {
  let mask = 0;
  for (const L of lens) mask |= 1 << L;
  const packed = mask | (trunk << 16) | (String(code).length << 17);
  if (code >= 10 && code < 100) T2[code] = packed; else if (code >= 100) T3[code] = packed;
}

const inDir = process.env.MAKEFUN_INPUT_DIR || "/input";
let files = [];
try { files = fs.readdirSync(inDir).filter((f) => f.endsWith(".in")).sort(); } catch {}
const input = files.length ? fs.readFileSync(path.join(inDir, files[0])) : fs.readFileSync(0);

const out = Buffer.alloc(input.length * 8 + 64);
let pos = 0;
const digits = new Uint8Array(128);
const INVALID = [73,78,86,65,76,73,68,10]; // "INVALID\n"

function writeInvalid() {
  for (let i = 0; i < 8; i++) out[pos++] = INVALID[i];
}

// Case-insensitive letter match of input[s..s+word.length) against word.
function matchWord(s, e, word) {
  if (s + word.length > e) return false;
  for (let i = 0; i < word.length; i++) {
    let c = input[s + i];
    if (c >= 65 && c <= 90) c += 32;
    if (c !== word.charCodeAt(i)) return false;
  }
  return true;
}

function line(s, e) {
  if (e > s && input[e - 1] === 13) e--; // CR of a CR LF line end
  // Step 1: extension tail from the first letter or #.
  let end = e;
  for (let i = s; i < e; i++) {
    const c = input[i];
    if ((c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c === 35) {
      let j;
      if (c === 35) j = i + 1;
      else if (matchWord(i, e, "extension")) j = i + 9;
      else if (matchWord(i, e, "ext.")) j = i + 4;
      else if (matchWord(i, e, "ext")) j = i + 3;
      else if (c === 120 || c === 88) j = i + 1;
      else return writeInvalid();
      while (j < e && (input[j] === 32 || input[j] === 9)) j++;
      let nd = 0;
      while (j < e && input[j] >= 48 && input[j] <= 57) { j++; nd++; }
      if (nd < 1 || nd > 6) return writeInvalid();
      while (j < e && (input[j] === 32 || input[j] === 9)) j++;
      if (j !== e) return writeInvalid();
      end = i;
      break;
    }
  }
  // Step 2: characters; collect digits, at most one + before any digit.
  let n = 0, plus = false;
  for (let i = s; i < end; i++) {
    const c = input[i];
    if (c >= 48 && c <= 57) digits[n++] = c - 48;
    else if (c === 43) { if (plus || n > 0) return writeInvalid(); plus = true; }
    else if (c === 32 || c === 9 || c === 45 || c === 46 || c === 47 || c === 40 || c === 41) {}
    else return writeInvalid();
  }
  if (n === 0) return writeInvalid();
  // Step 3: one international prefix, in the stated order.
  let start = 0;
  if (plus) start = 0;
  else if (digits[0] === 0 && n > 1 && digits[1] === 0) start = 2;
  else if (digits[0] === 0 && n > 2 && digits[1] === 1 && digits[2] === 1) start = 3;
  else if (digits[0] === 0) return writeInvalid();
  else if (n === 10 && digits[0] >= 2) {
    out[pos++] = 43; out[pos++] = 49;
    for (let i = 0; i < 10; i++) out[pos++] = digits[i] + 48;
    out[pos++] = 10;
    return;
  }
  // Step 4: calling code from the table (no code begins with another).
  let packed = 0, codeLen = 0, code = 0;
  if (start < n && digits[start] === 1) { packed = (1 << 10) | (1 << 17); codeLen = 1; code = 1; }
  else if (start + 1 < n) {
    const two = digits[start] * 10 + digits[start + 1];
    if (T2[two]) { packed = T2[two]; codeLen = 2; code = two; }
    else if (start + 2 < n) {
      const three = two * 10 + digits[start + 2];
      if (T3[three]) { packed = T3[three]; codeLen = 3; code = three; }
    }
  }
  if (!packed) return writeInvalid();
  // Step 5: one trunk 0 dropped where the table gives one.
  let nat = start + codeLen;
  if ((packed & (1 << 16)) && nat < n && digits[nat] === 0) nat++;
  // Step 6: national number length and first digit.
  const len = n - nat;
  if (len < 0 || len > 15 || !(packed & (1 << len))) return writeInvalid();
  if (digits[nat] === 0 && code !== 39) return writeInvalid();
  if (code === 1 && digits[nat] < 2) return writeInvalid();
  // Step 7: + code national.
  out[pos++] = 43;
  for (let i = start; i < start + codeLen; i++) out[pos++] = digits[i] + 48;
  for (let i = nat; i < n; i++) out[pos++] = digits[i] + 48;
  out[pos++] = 10;
}

let s = 0;
for (let i = 0; i < input.length; i++) {
  if (input[i] === 10) { line(s, i); s = i + 1; }
}
if (s < input.length) line(s, input.length);

if (files.length) {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, files[0].replace(/\.in$/, ".out")), out.subarray(0, pos));
} else {
  process.stdout.write(out.subarray(0, pos));
}
