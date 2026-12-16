# Retirement planning • V2.6

The existing /kalkulator/#persaraan fragment switches the hub into the planner. Other tabs keep their own engines. Use Node 22.13+ for `node --test tools/retirement.test.mjs`. The review workflow builds Jekyll, serves it on loopback and runs Chromium with public font access and no live provider traffic.

## Calculation conventions

Amounts are RM. The engine accepts effective annual rates as fractions. For n accumulation years, h contribution years and k transactions per year, the annual contribution multiplier is expm1(h log1p(r)) / (k expm1(log1p(r)/k)) × (1+r)^(n−h), or h at zero return. Both plans contribute for the first h years only. The slider defaults to min(n,40) and disables at retirement. Contributions arrive at period end. For other funds use the current balance × (1 + separate annual return)^n, without new contributions. The UI defaults to an illustrative 5% (range 1–15%). An already projected amount uses a null rate and passes through unchanged. Add projected other funds once, settle the affordable portion of debt and report any unpaid balance. A review replaces initial principal with current market value. Never add historical principal to it.

At retirement, spending rises by (1+i)^n. For 12m monthly withdrawals, a = log1p(q)/12 and d = log1p(i)/12 − a. The month-end withdrawal multiplier is exp(−a) × expm1(12m d)/expm1(d), using 12m for the quotient at d=0. This geometric series starts with one month of discount and no first-month inflation increment. Affordable first-month spending divides net assets by this multiplier. The comparison sets i=0 before and after retirement.

Living target plus debt is the total target. A positive shortfall divided by the contribution multiplier gives the extra annual amount. Add this to the existing annual amount once. At immediate retirement there is no adjustment schedule. The revised donut uses the recalculated fund, with a floating-point equality tolerance of eight machine epsilons scaled by fund size. Undefined ratios are labelled. The chart arc saturates at 100% but the numeric label can exceed 100%.

Manual currency entries accept plain digits or correctly grouped commas and up to two cents digits. Calculations fail closed outside safe cent precision. The slider stops at RM5m without capping manual values. Ages are whole years through 150. Illustrative lower and higher returns differ by two percentage points and do not affect the base plan.

Reference case (40/60/80, RM60k + RM12k annually, quarterly, 6%/3%/0%, RM2,500 spending, RM300k debt, no other funds): gross 643666.770236, net 343666.770236, living target 1475838.707590, total 1775838.707590, gap 1132171.937354, adequacy 23.286201%. Extra annual 30108.377224 and revised annual 42108.377224. Full precision quarterly amounts 7527.094306 and 10527.094306 round to .09, a cent below the rounded examples. The model assumes unrounded instalments.

## Data and privacy

Verified 16 December 2026. See _data/retirement_v1.yml for the official KWSP My Money Matters 2.0 p.17 elderly columns, the framework effective 1 January 2026 and the RIA policy schedule. The older 2024 launch announcement described a five-year transition. Use the implementation leaflet for the separate three-year investment eligibility and excess withdrawal thresholds. The existing age-specific investment tool is outside this change.

Calculations stay in memory. A future sessionStorage handoff requires explicit invocation with a supported destination. Revised contributions replace the current schedule. The investment-only target already deducts other funds. Do not add debt again. No handoff runs now. Official delivery and consent inputs are disabled pending a secure backend. Expanding the report information emits only an interest event. Booking is a WhatsApp request, not a confirmed appointment. Future strategy transfer remains unavailable.
