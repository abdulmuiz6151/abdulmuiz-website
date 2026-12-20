# AM-OPT-01C — Standardisation of Website Tracking Code

Prepared: 20 December 2026. Production approval required. Scope: public Jekyll website and existing Cloudflare leads Worker. No calculator formulas, graphics, navigation or database schema change.

## Contract

All six calculators emit both event-scoped parameters `calculator` and `kalkulator`, with identical bounded values. Existing GA4 definitions (Calculator Usage and Kalkulator Lead dan PDF) continue to work prospectively.

| Module | Canonical value |
|---|---|
| CAL-01 | persaraan |
| CAL-02.1 | compound |
| CAL-02.2 | dca |
| CAL-02.3 | comparison |
| CAL-03 | kwsp |
| CAL-04 | perlindungan |

| Event | Meaning |
|---|---|
| calculator_hub_view | Enter calculator hub, not a direct calculator route |
| calculator_view | Visible module changes, including deep links/tabs |
| calculator_select | Explicit hub card or investment tab selection |
| calculator_start | First input or submit per module per page load |
| calculator_calculate | Successful explicit calculation, NOT automatic renders or form submits |
| calculator_analysis_view | Analysis rendered after successful explicit calculation (paired with calculate, not a second KPI conversion) |
| calculator_cross_navigation | Explicit retirement cross-link/transfer |
| report_request | Valid name, disclaimer accepted, generation begins |
| laporan_pdf_jana | PDF and preview ready |
| lead_form_open | Native lead form shown |
| lead_borang | NEW D1 lead inserted; deduplicated per existing person/source/24h rule |
| laporan_pdf_muat_turun | Download initiated, not confirmation of saved file |
| report_share | OS share promise resolved; recipient/delivery not verified |
| report_print | Print invoked; physical print not verified |
| whatsapp_klik | WhatsApp contact intent, not a sent message |
| appointment_click | Appointment CTA click; not a confirmed appointment |
| contact_form_success | Separate Web3Forms success, if configured; not a D1 lead |

Report actions use `report_action` = save, print, share or contact. New report-level parameters contain module names/action only; no calculator amounts, age, salary, personal contacts, or report content. WhatsApp custom events preserve topik/sumber/tag_wa/halaman and never send the message query. Automatic GA4 enhanced measurement is separately administered: review URL query redaction for `text`, `email`, `phone`, and avoid using auto form_submit or click as conversions. Never send customer PII to GA4. No tracking consent policy changes here.

## Attribution

GA4 handles inbound UTM attribution. Standard external campaign link example:
https://abdulmuiz.my/kalkulator/?utm_source=facebook&utm_medium=social&utm_campaign=retirement_2027&utm_content=afm001#persaraan

Use lowercase consistent source (facebook, instagram, tiktok, whatsapp), medium (social or paid_social, email when appropriate), campaign (stable campaign name) and content (post/ad ID). Article share links now use medium=social, campaign=article_share. Do not use UTMs on internal navigation or include customer PII.

## Migration and deployment gate

1. Review this PR. Do not deploy test traffic or production lead records for QA.
2. **Deploy Cloudflare Worker first** using existing authorized Wrangler pipeline for cloudflare/komen. New successful D1 inserts respond with `{ok:true,created:true}`. Duplicate/spam/rate-limited requests preserve `{ok:true}` but do not produce primary conversion. Atomic conditional insert uses existing schema; no migration required. Old frontend remains compatible. Confirm with local/staging D1, not personal leads.
3. Merge/deploy Jekyll website only after Worker update. Older Worker will still unlock PDF but won't confirm new leads for GA4; never falsely mark success based on HTTP 200 alone.
4. In GA4 keep lead_borang and whatsapp_klik key events already configured. Keep appointment_click separate, not confirmed booking. Add event-scoped report_action custom dimension if desired. In Looker Studio migrate legacy kalkulator_kira to calculator_calculate, whatsapp_click to whatsapp_klik; historical names and older broad pelaburan grouping remain historical, not retroactively rewritten. Do not sum calculator_calculate and calculator_analysis_view; do not sum WhatsApp and appointment clicks as unique leads.
5. Verify DebugView in deliberate debug sessions, and compare test lead records against GA4 in a staging setup. Then wait for normal reporting processing. Do not inject fake production leads. Developer traffic filter stays Testing until validation.
6. Rollback: revert website PR and Worker source if needed; no schema migration involved. If Worker is rolled back alone, newer client will conservatively not count primary leads until Worker restored.

Limitations: browser analytics may be blocked, consent withheld, or interrupted; D1 remains source of truth. Worker deduplicates per existing source (all investment submodules share a source); GA4 reports the module that first created a new lead. Qualified lead, confirmed appointment and customer conversion remain CRM integration work. The optional Web3Forms event is not a Cloudflare lead. Print/download/share are not verified delivery.

## QA

Run `node --test tools/*.test.mjs` from repo root using Node 24 (SQLite test uses built-in node:sqlite). Existing calculator regression suite plus analytics fixture tests. Worker tests execute real handler against in-memory SQLite via D1-compatible test adapter; no live API calls.
