---
title: Benefits module
description: How Haq matches a few answers against central government schemes in India, and how to add a scheme.
order: 4
---

The Benefits module shows the central government schemes in India that a person may be able to join. They answer a few questions (age, work, income, income tax, bank account and so on), and Haq sorts every scheme into three groups:

| Group | Means |
| --- | --- |
| **You may be eligible** | Every rule Haq knows passes. |
| **Worth checking** | Nothing rules it out, but an answer was skipped, or the scheme needs a check Haq can't do (for example, whether a family is on the PM-JAY list). |
| **Not a match** | At least one rule fails. Haq shows the reason. |

Every answer can be skipped. Answers stay on the device.

## Schemes in the India pack

| Scheme | Who it is for | What it gives |
| --- | --- | --- |
| e-Shram card | Unorganised workers aged 16 to 59, not in EPF or ESIC, not income tax payers | A national ID that links to social security schemes |
| PM-SYM | Unorganised workers aged 18 to 40 earning ₹15,000 a month or less | A pension of at least ₹3,000 a month from 60 |
| Atal Pension Yojana | Ages 18 to 40 with a savings account, never an income tax payer (since 1 October 2022) | A pension of ₹1,000 to ₹5,000 a month from 60 |
| PMJJBY | Ages 18 to 50 with a savings account | ₹2 lakh life cover for ₹436 a year |
| PMSBY | Ages 18 to 70 with a savings account | ₹2 lakh accident cover for ₹20 a year |
| Ayushman Vay Vandana | Everyone aged 70 and above | Free hospital care up to ₹5 lakh a year |
| PM-JAY | Families on the government's list | Free hospital care up to ₹5 lakh a year per family |
| PM-KISAN | Farmer families with land, with exclusions | ₹6,000 a year |
| PMMVY | Pregnant women and new mothers, in the listed groups | ₹5,000 for the first child; ₹6,000 for a second child if she is a girl |
| National Scholarship Portal | Students | One place to apply for scholarships |
| Transgender certificate and ID card | Transgender persons | Legal recognition, needed for the schemes below |
| Ayushman Bharat TG Plus | Transgender persons with a certificate | Health cover up to ₹5 lakh a year, including transgender-specific care |
| SMILE scholarship | Transgender students with a certificate | A yearly scholarship |
| Garima Greh | Transgender persons in need | Shelter, food, medical care, counselling and skills |

Since 25 May 2026, the transgender certificate is issued after a medical board's recommendation, and the law covers a narrower group of people; Haq notes this on each card. There are no central schemes only for lesbian, gay or bisexual people, so Haq points to myScheme for state schemes.

**Try a sample person** fills in a sample person (a delivery worker, a farmer, a new mother, a transgender student, a senior citizen, a salaried taxpayer), and a live counter shows how many schemes fit as you answer.

### Work status

The **Your work status** question groups every answer by status, so people can find themselves quickly, and each answer maps to the scheme rules:

| Status | Answer | Used by |
|---|---|---|
| Employed | Salaried job in a private company | e-Shram (if not in PF or ESI) |
| Employed | Government or PSU job | Rules out e-Shram, PM-SYM and PMMVY |
| Employed | Daily wage, gig, domestic, construction | e-Shram, PM-SYM |
| Self-employed | Own shop, small business, trade or street vending | e-Shram, PM-SYM |
| Self-employed | Farming on family land | PM-KISAN, e-Shram, PM-SYM |
| Unemployed | Looking for work | e-Shram |
| Not working | Studying | National Scholarship Portal, SMILE scholarship |
| Not working | Homemaker or retired | Schemes that don't depend on work, such as insurance and Ayushman Vay Vandana |

### Why these sample people

Each sample person was chosen to show one group of scheme rules. There are ten, covering every work status (employed, self-employed, unemployed and not working), age limits, income tax and family situation. Together they cover all 14 schemes and the most common reasons a scheme doesn't fit. They are made-up people, not real cases. Choosing one shows a "Why this person" line, and **How were these sample people chosen?** lists them all.

| Sample person | What it shows |
|---|---|
| 25-year-old delivery worker | The main route for informal workers: e-Shram, the PM-SYM pension (ages 18 to 40, income up to ₹15,000 a month), Atal Pension Yojana and the two insurance schemes. |
| 45-year-old farmer | PM-KISAN for families that own farm land, and age limits: at 45 he is past the joining age (18 to 40) for PM-SYM and Atal Pension Yojana. |
| 27-year-old pregnant homemaker | PMMVY, the maternity benefit, alongside the schemes any working-age adult can join. |
| 19-year-old transgender student | The schemes for transgender persons (certificate and ID card, AB PM-JAY TG Plus, SMILE scholarship, Garima Greh) and national scholarships. |
| 72-year-old retired person | Ayushman Vay Vandana for everyone aged 70 or older, and how age limits rule out most other schemes. |
| 34-year-old salaried taxpayer | The exclusions: EPF or ESIC members and income tax payers cannot join e-Shram, PM-SYM or Atal Pension Yojana, but can join the two insurance schemes. |
| 38-year-old shop owner | Self-employed people, such as small shop owners and street vendors, can also join e-Shram, the PM-SYM pension and Atal Pension Yojana. |
| 29-year-old looking for work | What someone without a job can still join, such as Atal Pension Yojana and the two low-cost insurance schemes. |
| 31-year-old government teacher, pregnant | The exclusions for government employees: PMMVY is not for women with a regular government job, and NPS and income tax rule out the pension schemes. |
| 52-year-old domestic worker | Age limits for older workers: e-Shram and accident insurance still fit, but she is past the joining age for the pension schemes and PMJJBY. |

Each sample's reason is in `why` in `packs/benefits/india.json`, and `examples_note` holds the summary.

### Gentle checks

Nothing is required. Haq only stops an age outside 0 to 120 or a negative income. If age or work is left out, the results say so in a tip, with **Edit answers**, because most schemes depend on them. Answers are kept for the visit, like Report.

### Plain language

Scheme texts are written for someone with no legal or banking background: short sentences, everyday words ("hospitals on the scheme's list", not "empanelled hospitals"), and money explained in everyday terms ("Just ₹20 a year (less than ₹2 a month). Your bank takes it from your account once a year."). The facts and amounts stay exactly as in the official source.

Every scheme card has three parts, each from an official source shown on the card:

- **The office will ask for:** the documents, each with a box to tick when you have it. A counter ("1 / 3 ready") turns green when all are ready. Ticks stay on the device. Each document says whose it is and what exactly is needed, for example "Mobile number linked to your Aadhaar (for the OTP)".
- **How to apply**, with the official page and helpline.
- **If something goes wrong**: where to complain first (the scheme's helpline, grievance portal or email, or the bank or office that enrolled you), with a **Source** link. Every card also explains **CPGRAMS** ([pgportal.gov.in](https://pgportal.gov.in/)), the Government of India's free public grievance portal, as the next step if a complaint isn't solved.

The card ends with the official page the scheme details come from. For state schemes, Haq links to [myScheme](https://www.myscheme.gov.in/), the government's catalogue of central and state schemes.

## How a scheme is written

A scheme in `packs/benefits/india.json` has plain facts and a list of rules. Each rule names a question, a test and the reason shown when it fails:

```json
{
  "id": "apy",
  "name": "Atal Pension Yojana (APY)",
  "benefit": "A fixed pension of ₹1,000 to ₹5,000 a month from age 60.",
  "url": "https://www.myscheme.gov.in/schemes/apy",
  "source": "https://pfrda.org.in/web/pfrda/schemes/atal-pension-yojana-apy",
  "documents": ["Your savings bank or post office savings account (your monthly share is taken from it automatically)", "Your Aadhaar number (recommended)"],
  "how": "Ask your bank or post office, or use your bank's app.",
  "grievance": {
    "first": "Complain to your bank or post office first. If it isn't solved, lodge it on the Central Grievance Management System (CGMS). Still not solved after 30 days? Go to the NPS Trust, then to the PFRDA Ombudsman.",
    "portal": "https://www.npscra.proteantech.in/nps-grievances-sg.php",
    "phone": "18008891030",
    "source": "https://pfrda.org.in/web/pfrda/compliance/grievance"
  },
  "rules": [
    {"field": "age", "op": "gte", "value": 18, "why": "You must be 18 to 40 to join."},
    {"field": "age", "op": "lte", "value": 40, "why": "You must be 18 to 40 to join."},
    {"field": "taxpayer", "op": "eq", "value": "never", "why": "Since 1 October 2022, anyone who is or has been an income tax payer cannot join."}
  ]
}
```

Tests are `eq`, `ne`, `lt`, `lte`, `gt`, `gte` and `in`. Add `"check"` when a scheme needs something Haq can't test, such as a family list or a document. The validator checks that every rule uses a real question and a valid answer, and that a `grievance` has a first step and an `https` source. `grievance.portal`, `phone` and `email` are optional.

Scheme amounts and limits change. Each pack lists its official pages under `watch`, so the weekly source watcher opens an issue when one of them changes. For schemes this covers each scheme's official page and its grievance page or portal, so a change to the documents, a helpline or a complaint route is flagged for review. The watcher only says that a page changed; a person checks what changed and updates the pack.
