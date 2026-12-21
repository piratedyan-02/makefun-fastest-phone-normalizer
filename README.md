[![make.fun](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)
[![Rank](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984/piratedyan-02/makefun-fastest-phone-normalizer/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)
[![Reward](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984/piratedyan-02/makefun-fastest-phone-normalizer/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)

# Fastest Phone Normalizer

Entry for the make.fun bounty **"Fastest Phone Normalizer"** ($2, https://make.fun/bounty/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984), by @piratedyan-02. Closes Dec 25 08:00 WIB. Free entry, 1 paid place (fastest correct entry wins).

Node 22 program (`main.ts` importing `main.mjs`, standard library only) that reads messy international phone numbers, one per line, from `/input/<id>.in` and writes E.164 form or `INVALID`, one line per input line, to `/output/<id>.out`. It implements the bounty's exact seven steps in a single pass over the input bytes: extension tails (`x` / `ext` / `ext.` / `extension` / `#`, 1–6 digits) dropped; noise (spaces, tabs, `- . / ( )`) removed with at most one leading `+`; exactly one international prefix (`+`, `00` or `011`), a bare trunk `0` is `INVALID`, and ten bare digits starting 2–9 are a North American number; then the 46-calling-code table with each code's trunk-0 rule and national-number lengths (Italy `+39` keeps its `0`; `+1` national numbers begin 2–9).

Verified byte-identical against all four public kit examples, including the 52,000-line practice test.

## Run
```sh
printf '+1 (415) 555-2671\n0044 20 7946 0958\n020 7946 0958\n' | node main.ts
# +14155552671
# +442079460958
# INVALID
```
