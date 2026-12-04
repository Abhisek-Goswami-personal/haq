# Changelog

## 0.3.0: Benefits, languages, Uber services (2026-12-04)

- **Benefits module for India:** 10 central schemes (e-Shram, PM-SYM, APY, PMJJBY, PMSBY, Ayushman Vay Vandana, PM-JAY, PM-KISAN, PMMVY, National Scholarship Portal) sorted into "may be eligible", "worth checking" and "not a match", with reasons, documents and official links. Links to myScheme for state schemes.
- **Languages:** built-in Hindi and Bengali labels, offline. Optional machine translation of the whole page through a LibreTranslate server you choose; typed details, drafts and files are never sent.
- **Uber services:** Rides now shows Uber India's grievance redressal email and the 24x7 safety helpline. Uber Eats explains that it has not operated in India since January 2020 and routes you to the consumer helpline.
- Integration guide: links, CI checks, the JavaScript engines, your own rule packs and self-hosting.
- Offline: every rule pack is cached on the first visit, so all modules work offline.
- Validator checks benefits rules, service contacts and emails. 10 new tests.

## 0.2.0: Report module (2026-12-04)

- **Report module for India:** two incident types (abuse by a cab or bike-taxi driver; abusive, sexual or threatening messages online).
- **India criminal-law pack:** BNS sections with old IPC numbers, BNSS e-FIR and Zero FIR, BSA electronic evidence, IT Act.
- **Platform packs:** Uber and LinkedIn: community rules, report steps and grievance contacts.
- **Escalation ladder** with legal deadlines, official links and drafts to copy for the platform, the grievance officer and the police.
- **Evidence pack** with SHA-256 file fingerprints, printable as PDF or saved as one file.
- **Free legal aid** (NALSA, 15100) in every report.
- **Review field** on every rule pack: who reviewed it, as what, and when.
- **Integrity:** a manifest with SHA-256 fingerprints for every pack, optional Ed25519 signing, offline support.
- **Pipeline:** pack validation, weekly source watcher, code-owner approval, Cloudflare deploy, docs refresh hook.

## 0.1.0: Compliance module (2026-12-04)

- Privacy notice checker for GDPR Article 13 (12 rules) and the DPDP Act 2023 (7 rules).
- Browser app and command-line tool, sharing the same tested logic.
