"""Write packs/map/world.json: the compliance map for the Check tab.

Kept as a script so each entry is easy to read and review. Run:
    python3 scripts/make_map_pack.py
Every entry names its official source; the watcher checks each one every week.
"""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from map_i18n import build as build_i18n  # noqa: E402

ALL = ["all"]

INDUSTRIES = [
    ("automotive", "Automotive"),
    ("healthcare", "Healthcare"),
    ("finance", "Banking and finance"),
    ("insurance", "Insurance"),
    ("tech", "Technology and SaaS"),
    ("ai", "Artificial intelligence"),
    ("ecommerce", "E-commerce and retail"),
    ("telecom", "Telecom"),
    ("energy", "Energy and utilities"),
    ("sustainability", "Environment and sustainability"),
    ("manufacturing", "Manufacturing"),
    ("education", "Education"),
    ("government", "Government and public sector"),
]

REGIONS = [
    ("in", "India"),
    ("eu", "European Union"),
    ("uk", "United Kingdom"),
    ("us", "United States"),
    ("other", "Other countries"),
]

# kind: "law" (or a rule made under a law) | "standard" (voluntary; customers often ask for it)
# status: "in-force" | "phased" | "proposed"
I = []


def add(id, name, kind, regions, industries, what, applies, source, status="in-force", dates="", watch=None):
    I.append({k: v for k, v in dict(
        id=id, name=name, kind=kind, regions=regions, industries=industries, what=what,
        applies=applies, dates=dates, status=status, source=source, watch=watch or [],
    ).items() if v not in ("", [])})


# ---------------- India ----------------
add("in-dpdp", "Digital Personal Data Protection Act, 2023 and DPDP Rules, 2025", "law", ["in"], ALL,
    "India's data protection law: notice, consent, security, breach reporting and people's rights over their data.",
    "You handle digital personal data of people in India, or offer goods or services to people in India.",
    "https://www.indiacode.nic.in/handle/123456789/22037", "phased",
    "Consent Manager rules from 13 November 2026; most duties, including breach reporting, from 13 May 2027.")
add("in-certin", "CERT-In Directions under Section 70B of the IT Act, 2000", "law", ["in"], ALL,
    "Report listed cyber incidents to CERT-In within 6 hours, keep system logs for 180 days in India and sync clocks to an official time source.",
    "You run computer systems, networks or online services in India, including service providers, data centres and companies.",
    "https://www.cert-in.org.in/PDF/CERT-In_Directions_70B_28.04.2022.pdf")
add("in-rbi-it", "RBI Cybersecurity, Technology: Risk, Resilience and Assurance Framework Directions, 2026", "law", ["in"], ["finance"],
    "IT and cyber risk rules for banks and other RBI-regulated entities, including reporting cyber incidents to RBI within 6 hours.",
    "You are a bank, NBFC or another entity regulated by the Reserve Bank of India.",
    "https://www.rbi.org.in/Scripts/BS_ViewMasDirections.aspx?id=13643", "in-force",
    "In force since 31 July 2026, with a separate version for each type of bank and for NBFCs. They replaced RBI's 2023 rules on IT governance.")
add("in-sebi-cscrf", "SEBI Cybersecurity and Cyber Resilience Framework (CSCRF)", "law", ["in"], ["finance"],
    "Cybersecurity and resilience rules for SEBI-regulated entities such as brokers, depositories and fund houses.",
    "You are regulated by SEBI.",
    "https://www.sebi.gov.in/legal/circulars/aug-2024/cybersecurity-and-cyber-resilience-framework-cscrf-for-sebi-regulated-entities-res-_85964.html")
add("in-irdai", "IRDAI Information and Cyber Security Guidelines, 2026", "law", ["in"], ["insurance"],
    "Information and cyber security rules for insurers and insurance intermediaries.",
    "You are an insurer or intermediary regulated by IRDAI.",
    "https://irdai.gov.in/en/document-detail?documentId=9189223", "in-force",
    "Issued on 6 April 2026. They follow the 2023 guidelines.")
add("in-telecom", "Telecommunications Act, 2023 and Telecom Cyber Security Rules, 2024", "law", ["in"], ["telecom"],
    "Security duties for telecom entities, including reporting security incidents to the Department of Telecommunications within 6 hours.",
    "You provide telecom services or run a telecom network in India.",
    "https://eservices.dot.gov.in/cyber-security/")
add("in-ais189", "AIS-189 and AIS-190: vehicle cyber security and software updates (draft rules)", "law", ["in"], ["automotive"],
    "Draft rules under the Central Motor Vehicles Rules would make a Cyber Security Management System and software-update management a condition of vehicle approval.",
    "You make or import vehicles for India. These are draft rules published in June 2026; check the final notification.",
    "https://morth.gov.in/en/ais", "proposed",
    "Proposed in phases from October 2026; not final yet.",
    ["https://morth.gov.in/en/Motor-Vehicle-Legislation"])
add("in-brsr", "SEBI Business Responsibility and Sustainability Reporting (BRSR)", "law", ["in"], ["sustainability", "energy", "manufacturing", "automotive", "finance"],
    "Yearly sustainability disclosures, with BRSR Core assurance phased in for the largest companies.",
    "You are among the top 1,000 listed companies in India by market value.",
    "https://www.sebi.gov.in/legal/circulars/may-2021/business-responsibility-and-sustainability-reporting-by-listed-entities_50096.html")
add("in-epa", "Environment (Protection) Act, 1986 and the waste rules made under it", "law", ["in"], ["sustainability", "energy", "manufacturing", "automotive"],
    "Pollution limits, consents and Extended Producer Responsibility for e-waste, plastic packaging and batteries.",
    "You manufacture, import or sell products, or run a site that releases emissions or waste, in India.",
    "https://www.indiacode.nic.in/handle/123456789/1876")
add("in-it-rules-sgi", "IT Rules, 2021 as amended in 2026: AI-generated content", "law", ["in"], ["ai", "tech", "telecom"],
    "Platforms that let people create or share AI-generated audio, images or video must label it, keep provenance data and act fast on unlawful deepfakes.",
    "You run an app, website or platform in India where users can make or share AI-generated content.",
    "https://www.indiacode.nic.in/handle/123456789/1999", "in-force", "In force since 20 February 2026.")
add("in-ai-guidelines", "India AI Governance Guidelines (MeitY)", "standard", ["in"], ["ai"],
    "Voluntary principles for safe and trusted AI, published by the Ministry of Electronics and IT in November 2025.",
    "You build or use AI systems in India. These are guidelines, not a law.",
    "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2186639")

# ---------------- European Union ----------------
add("eu-gdpr", "General Data Protection Regulation (GDPR)", "law", ["eu"], ALL,
    "The EU's data protection law: lawful basis, notices, rights, security, and breach reporting within 72 hours.",
    "You are in the EU, or you offer goods or services to people in the EU, or monitor their behaviour, even from outside the EU.",
    "https://eur-lex.europa.eu/eli/reg/2016/679/oj")
add("eu-ai-act", "EU AI Act (Regulation (EU) 2024/1689)", "law", ["eu"], ["ai", "healthcare", "finance", "insurance", "education", "government", "automotive", "tech"],
    "Risk-based rules for AI: banned practices, transparency for chatbots and deepfakes, duties for general-purpose AI, and strict duties for high-risk AI.",
    "You build, sell or use AI systems in the EU, for example in hiring, credit scoring, insurance pricing, education, medical devices or vehicles.",
    "https://eur-lex.europa.eu/eli/reg/2024/1689/oj", "phased",
    "Bans and AI literacy since 2 February 2025; general-purpose AI since 2 August 2025; transparency duties from 2 August 2026; high-risk AI from 2 December 2027 (Annex III) and 2 August 2028 (in regulated products), after the Digital Omnibus (Regulation (EU) 2026/1744).",
    ["https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai"])
add("eu-csa", "EU Cybersecurity Act (Regulation (EU) 2019/881)", "law", ["eu"], ["tech", "ai", "telecom", "manufacturing", "energy", "government", "automotive", "healthcare", "finance"],
    "Sets up ENISA and EU-wide cybersecurity certification schemes, such as EUCC for ICT products. Certification is voluntary unless another law asks for it.",
    "You sell ICT products, services or processes in the EU and want, or are asked for, an EU cybersecurity certificate. A revised 'Cybersecurity Act 2' was proposed in January 2026 and is still being negotiated.",
    "https://eur-lex.europa.eu/eli/reg/2019/881/oj", "in-force", "",
    ["https://digital-strategy.ec.europa.eu/en/policies/cybersecurity-act"])
add("eu-nis2", "NIS2 Directive (Directive (EU) 2022/2555)", "law", ["eu"], ["energy", "telecom", "finance", "healthcare", "tech", "manufacturing", "government", "automotive", "ecommerce"],
    "Cyber risk management and incident reporting (early warning within 24 hours, notification within 72 hours) for important sectors.",
    "You are a medium or large organisation in a listed sector in the EU, such as energy, health, banking, digital infrastructure, cloud, online marketplaces or certain manufacturing.",
    "https://eur-lex.europa.eu/eli/dir/2022/2555/oj")
add("eu-cra", "Cyber Resilience Act (Regulation (EU) 2024/2847)", "law", ["eu"], ["tech", "ai", "manufacturing", "telecom", "energy"],
    "Security by design, vulnerability handling and security updates for hardware and software products sold in the EU.",
    "You make, import or sell products with digital elements, such as apps, software, smart devices or network gear, on the EU market.",
    "https://eur-lex.europa.eu/eli/reg/2024/2847/oj", "phased",
    "Reporting of actively exploited vulnerabilities and severe incidents since 11 September 2026; most other duties from 11 December 2027.")
add("eu-dora", "Digital Operational Resilience Act (DORA)", "law", ["eu"], ["finance", "insurance"],
    "ICT risk management, incident reporting, resilience testing and oversight of ICT providers for financial firms.",
    "You are a bank, insurer, investment firm, payment or crypto firm in the EU, or a key ICT provider to one.",
    "https://eur-lex.europa.eu/eli/reg/2022/2554/oj", "in-force", "Applies since 17 January 2025.")
add("eu-csrd", "Corporate Sustainability Reporting Directive (CSRD)", "law", ["eu"], ["sustainability", "energy", "manufacturing", "automotive", "finance", "ecommerce"],
    "Sustainability reporting under European standards. The Omnibus I Directive (EU) 2026/470 narrowed who must report.",
    "You are a large company in the EU, broadly more than 1,000 employees and more than EUR 450 million turnover, or a large non-EU group selling in the EU.",
    "https://eur-lex.europa.eu/eli/dir/2022/2464/oj")
add("eu-mdr", "EU Medical Device Regulation (MDR)", "law", ["eu"], ["healthcare"],
    "Safety and performance rules for medical devices, including software that is a medical device.",
    "You make or sell medical devices or medical software in the EU. A simplification of the MDR, proposed in December 2025, is still being negotiated.",
    "https://eur-lex.europa.eu/eli/reg/2017/745/oj")
add("un-r155", "UN Regulations No. 155 and 156: vehicle cyber security and software updates", "law", ["eu", "uk", "other"], ["automotive"],
    "A certified Cyber Security Management System and Software Update Management System are needed for vehicle type approval.",
    "You make vehicles for the EU, UK, Japan, Korea or other countries that apply these UN regulations.",
    "https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security")

# ---------------- United Kingdom ----------------
add("uk-gdpr", "UK GDPR and Data Protection Act 2018", "law", ["uk"], ALL,
    "The UK's data protection law, as updated by the Data (Use and Access) Act 2025.",
    "You are in the UK, or you offer goods or services to people in the UK.",
    "https://www.legislation.gov.uk/ukpga/2018/12/contents", "in-force", "",
    ["https://ico.org.uk/for-organisations/"])
add("uk-nis", "Network and Information Systems (NIS) Regulations 2018", "law", ["uk"], ["energy", "telecom", "healthcare", "tech", "government"],
    "Security and incident reporting for essential services and some digital services. The Cyber Security and Resilience Bill, still in Parliament, would widen it.",
    "You run an essential service in the UK, such as energy, transport, water or health, or are a cloud, online marketplace or search provider.",
    "https://www.legislation.gov.uk/uksi/2018/506/contents", "in-force", "",
    ["https://bills.parliament.uk/bills/4035"])
add("uk-opres", "FCA and PRA operational resilience rules", "law", ["uk"], ["finance", "insurance"],
    "Firms must map important business services, set impact tolerances and stay within them during disruption.",
    "You are a bank, insurer or other firm regulated by the FCA or PRA.",
    "https://www.fca.org.uk/firms/operational-resilience", dates="In force since 31 March 2022. New rules on reporting incidents and third-party suppliers start on 18 March 2027.")
add("uk-ce", "Cyber Essentials", "standard", ["uk"], ALL,
    "A UK government-backed certificate for basic cyber controls. Needed for some UK government contracts.",
    "You sell to the UK public sector, or customers ask you to show basic cyber hygiene.",
    "https://www.ncsc.gov.uk/cyberessentials/overview")

# ---------------- United States ----------------
add("us-hipaa", "HIPAA Privacy, Security and Breach Notification Rules", "law", ["us"], ["healthcare", "insurance"],
    "Protects health information: safeguards, access rules and breach notices.",
    "You are a US health plan, healthcare provider or clearinghouse, or a business associate handling their health data.",
    "https://www.hhs.gov/hipaa/index.html")
add("us-glba", "Gramm-Leach-Bliley Act and the FTC Safeguards Rule", "law", ["us"], ["finance", "insurance"],
    "Financial firms must protect customer information with a written security programme.",
    "You offer financial products or services to consumers in the US, including lenders, brokers and some fintechs.",
    "https://www.ftc.gov/business-guidance/resources/ftc-safeguards-rule-what-your-business-needs-know")
add("us-state-privacy", "US state privacy laws (for example California's CCPA)", "law", ["us"], ALL,
    "Many states give consumers rights over their data and require notices and opt-outs.",
    "You do business with consumers in states with privacy laws and meet their size or data thresholds.",
    "https://oag.ca.gov/privacy/ccpa")
add("us-sec-cyber", "SEC cybersecurity disclosure rules", "law", ["us"], ALL,
    "Listed companies disclose material cyber incidents, usually within four business days, and describe their cyber risk management yearly.",
    "Your company is listed in the US.",
    "https://www.sec.gov/newsroom/press-releases/2023-139")
add("us-colorado-ai", "Colorado law on automated decision-making technology (SB 26-189)", "law", ["us"], ["ai", "finance", "insurance", "healthcare", "education"],
    "Rules for AI used in consequential decisions such as lending, insurance, housing, jobs, health and education.",
    "You build or use such AI for people in Colorado. Its start date has moved before; check the current status.",
    "https://leg.colorado.gov/bills/sb26-189", "phased", "Scheduled to start on 1 January 2027.")
add("us-coppa", "Children's Online Privacy Protection Act (COPPA)", "law", ["us"], ["tech", "ecommerce", "education", "ai"],
    "Parental consent before collecting personal information from children under 13.",
    "Your website or app is aimed at children, or you know you collect data from children under 13.",
    "https://www.ftc.gov/legal-library/browse/rules/childrens-online-privacy-protection-rule-coppa")
add("us-ferpa", "Family Educational Rights and Privacy Act (FERPA)", "law", ["us"], ["education"],
    "Protects student education records.",
    "You are a school or university receiving US federal funds, or a vendor handling their student records.",
    "https://studentprivacy.ed.gov/ferpa")
add("us-fda-cyber", "FDA cybersecurity rules for medical devices", "law", ["us"], ["healthcare"],
    "Cyber devices need a plan for vulnerabilities, an SBOM and updates before FDA clearance.",
    "You make medical devices with software that connect to networks for the US market.",
    "https://www.fda.gov/medical-devices/digital-health-center-excellence/cybersecurity")
add("us-cmmc", "Cybersecurity Maturity Model Certification (CMMC)", "law", ["us"], ["government", "manufacturing"],
    "Defence contractors must meet set cyber levels to win US Department of Defense contracts.",
    "You supply the US Department of Defense, directly or as a subcontractor.",
    "https://dodcio.defense.gov/CMMC/", "phased", "Being added to contracts in phases since 10 November 2025.")
add("us-fedramp", "FedRAMP", "standard", ["us"], ["government", "tech", "ai"],
    "Security authorisation for cloud services used by US federal agencies.",
    "You sell cloud services to US federal agencies.",
    "https://www.fedramp.gov/")
add("us-nerc-cip", "NERC Critical Infrastructure Protection (CIP) standards", "law", ["us"], ["energy"],
    "Mandatory cyber security standards for the North American bulk power system.",
    "You own or operate parts of the bulk electric system in North America.",
    "https://www.nerc.com/pa/Stand/Pages/ReliabilityStandards.aspx")

# ---------------- Standards that apply anywhere ----------------
ANY = ["in", "eu", "uk", "us", "other"]
add("iso-27001", "ISO/IEC 27001: information security management", "standard", ANY, ALL,
    "The most widely asked-for security certification: a managed system of risks and controls.",
    "Customers, partners or tenders ask you to prove you manage information security.",
    "https://www.iso.org/standard/27001")
add("nist-csf", "NIST Cybersecurity Framework 2.0", "standard", ANY, ALL,
    "A free framework to organise security: govern, identify, protect, detect, respond and recover.",
    "You want a clear, free structure for your security programme.",
    "https://www.nist.gov/cyberframework")
add("iso-27701", "ISO/IEC 27701: privacy information management", "standard", ANY, ["tech", "ai", "healthcare", "finance", "insurance", "ecommerce", "telecom", "education"],
    "Extends ISO 27001 to privacy, mapped to laws like GDPR and DPDP.",
    "You handle a lot of personal data and want to show a managed privacy programme.",
    "https://www.iso.org/standard/27701")
add("soc-2", "SOC 2 report", "standard", ANY, ["tech", "ai", "finance", "insurance", "healthcare", "ecommerce", "telecom"],
    "An independent auditor's report on your security, availability and privacy controls; common in US business deals.",
    "You provide software or services to businesses, especially in the US, and they ask for an assurance report.",
    "https://www.aicpa-cima.com/topic/audit-assurance/audit-and-assurance-greater-than-soc-2")
add("csa-star", "CSA STAR (Cloud Security Alliance)", "standard", ANY, ["tech", "ai"],
    "A public registry and certification of cloud security controls, based on the Cloud Controls Matrix.",
    "You sell cloud services and customers ask how you secure them.",
    "https://cloudsecurityalliance.org/star")
add("pci-dss", "PCI DSS", "standard", ANY, ALL,
    "Card industry rules for protecting card data, required by card brands and banks.",
    "You store, process or send payment card data, or your systems can affect its security.",
    "https://www.pcisecuritystandards.org/")
add("iso-22301", "ISO 22301: business continuity", "standard", ANY, ["finance", "insurance", "telecom", "energy", "government", "tech"],
    "Plans and tests to keep critical services running during disruption.",
    "Regulators or customers expect you to stay up during outages and disasters.",
    "https://www.iso.org/standard/75106.html")
add("tisax", "TISAX (automotive information security)", "standard", ANY, ["automotive"],
    "The automotive industry's information security assessment, based on VDA ISA; often required by carmakers.",
    "You supply car makers, especially German ones, and handle their confidential data or prototypes.",
    "https://enx.com/en-US/TISAX/")
add("iso-21434", "ISO/SAE 21434: road vehicle cybersecurity engineering", "standard", ANY, ["automotive"],
    "Cybersecurity across a vehicle's life, from design to decommissioning; supports UN R155.",
    "You design vehicles, parts or software for vehicles.",
    "https://www.iso.org/standard/70918.html")
add("iatf-16949", "IATF 16949: automotive quality management", "standard", ANY, ["automotive"],
    "The quality system most car makers require from parts suppliers.",
    "You make parts for the automotive supply chain.",
    "https://www.iatfglobaloversight.org/iatf-169492016/about/")
add("iso-42001", "ISO/IEC 42001: AI management system", "standard", ANY, ["ai"],
    "A managed system for responsible AI: risks, impact, data and oversight. Often used to prepare for the EU AI Act.",
    "You build or use AI and want to show it is governed.",
    "https://www.iso.org/standard/42001")
add("nist-ai-rmf", "NIST AI Risk Management Framework", "standard", ANY, ["ai"],
    "A free framework to map, measure and manage AI risks.",
    "You build or use AI and want a free structure for AI risk.",
    "https://www.nist.gov/itl/ai-risk-management-framework")
add("iso-14001", "ISO 14001: environmental management", "standard", ANY, ["sustainability", "energy", "manufacturing", "automotive"],
    "A managed system to control environmental impact and meet environmental laws.",
    "You have environmental impact to manage, or customers and tenders ask for it.",
    "https://www.iso.org/iso-14001-environmental-management.html")
add("iso-50001", "ISO 50001: energy management", "standard", ANY, ["energy", "manufacturing", "sustainability"],
    "A managed system to use energy better and cut costs and emissions.",
    "Energy is a big part of your costs or emissions.",
    "https://www.iso.org/iso-50001-energy-management.html")
add("ghg-protocol", "GHG Protocol", "standard", ANY, ["sustainability", "energy", "manufacturing", "automotive"],
    "The common method to measure greenhouse gas emissions (Scopes 1, 2 and 3).",
    "You report emissions, or customers ask for your carbon footprint.",
    "https://ghgprotocol.org/")
add("iec-62443", "ISA/IEC 62443: industrial automation security", "standard", ANY, ["manufacturing", "energy", "automotive"],
    "Security for factory, plant and control systems (OT), for owners, integrators and product makers.",
    "You run or build industrial control systems.",
    "https://www.isa.org/standards-and-publications/isa-standards/isa-iec-62443-series-of-standards")
add("iso-13485", "ISO 13485: medical device quality management", "standard", ANY, ["healthcare"],
    "The quality system expected from medical device makers by most regulators.",
    "You design or make medical devices or medical software.",
    "https://www.iso.org/iso-13485-medical-devices.html")
add("hitrust", "HITRUST CSF", "standard", ["us"], ["healthcare", "insurance"],
    "A certifiable security framework widely asked for in US healthcare.",
    "You handle health data for US healthcare organisations.",
    "https://hitrustalliance.net/")

# ---------------- Universal security checklist ----------------
CHECKLIST = [
    ("Know what you have", [
        "Keep a list of your systems, apps, cloud accounts and the data each holds.",
        "Keep a software bill of materials (SBOM) for the software you build or ship.",
    ]),
    ("Find known vulnerabilities (CVEs)", [
        "Scan code dependencies with a software composition analysis (SCA) tool.",
        "Scan container images before they go live.",
        "Scan servers, networks and cloud settings with a vulnerability scanner.",
        "Test your websites and APIs with a dynamic application security testing (DAST) scanner.",
        "Check your own code with a static analysis (SAST) tool.",
        "Scan code and files for leaked passwords and keys with a secret scanner.",
    ]),
    ("Watch what attackers are using", [
        "Follow the CISA Known Exploited Vulnerabilities catalogue and fix those first.",
        "Follow CERT-In advisories (India) and your national CSIRT.",
        "Look up CVEs in the NVD or the EU Vulnerability Database.",
        "Use exploit prediction scores (EPSS) to decide what to fix next.",
    ]),
    ("Patch on a schedule", [
        "Fix actively exploited and critical issues first, within days, not months.",
        "Patch operating systems, browsers and plugins automatically where you can.",
    ]),
    ("Logs and alerts", [
        "Send logs to a SIEM (security information and event management) tool and set alerts.",
        "Keep logs long enough for your laws; in India CERT-In asks for 180 days.",
        "Sync all system clocks to a trusted time source.",
    ]),
    ("Access", [
        "Turn on multi-factor authentication for every account, admins first.",
        "Give people only the access they need, and remove it when they leave.",
        "Use a password manager and never share accounts.",
    ]),
    ("Devices, email and web", [
        "Run endpoint detection and response (EDR) on laptops and servers.",
        "Set up SPF, DKIM and DMARC for your email domain.",
        "Use HTTPS everywhere, with security headers on your websites.",
    ]),
    ("Backups and continuity", [
        "Keep offline or immutable backups and test a restore regularly.",
        "Write down how you keep critical services running during an outage.",
    ]),
    ("Suppliers", [
        "Check the security of vendors that hold your data, and put duties in contracts.",
    ]),
    ("Incidents", [
        "Have an incident response plan with names, phone numbers and steps.",
        "Know your reporting clocks: India CERT-In 6 hours; RBI, SEBI and DoT 6 hours; NIS2 24 and 72 hours; GDPR 72 hours; EU Cyber Resilience Act 24 hours for exploited flaws; US SEC 4 business days.",
        "Practise the plan at least once a year.",
    ]),
    ("People and testing", [
        "Train staff on phishing and safe data handling.",
        "Get a penetration test at least once a year and after big changes.",
        "Keep policies, a risk register and evidence ready for audits.",
    ]),
]

SOURCES = [
    "https://www.cisa.gov/known-exploited-vulnerabilities-catalog",
    "https://www.cert-in.org.in/",
    "https://nvd.nist.gov/",
    "https://euvd.enisa.europa.eu/",
    "https://www.first.org/epss/",
]

OTHER_NOTE = "Laws differ by country, so Haq lists standards that apply anywhere. If you serve people in India, the EU, the UK or the US, add them under where your clients or users are; their laws can apply even if you are based elsewhere."

# Why a region's laws can reach a company based somewhere else (its clients or users are there).
CLIENT_NOTES = {
    "in": "Your clients or users are in India. The DPDP Act can apply to you even from abroad if you offer goods or services to people in India (Section 3).",
    "eu": "Your clients or users are in the EU. The GDPR can apply to you directly if you offer goods or services to people in the EU or monitor what they do there (Article 3(2)). If you only handle data for an EU client, you act as their processor, and the duties reach you through your contract, such as a data processing agreement.",
    "uk": "Your clients or users are in the UK. The UK GDPR can apply to you directly if you offer goods or services to people in the UK or monitor what they do there (Article 3(2)). If you only handle data for a UK client, the duties reach you through your contract, such as a data processing agreement.",
    "us": "Your clients or users are in the US. US rules mostly go by sector and state. Some, like state privacy laws, can apply to you directly; others, like HIPAA, usually reach you through your client's contract, such as a business associate agreement.",
    "other": OTHER_NOTE,
}

# Rules that change what applies when a company works for clients abroad.
RULES = [
    {
        "id": "in-outsourcing",
        "home": "in",
        "clients_outside": "in",
        "item": "in-dpdp",
        "text": "Based in India and working for clients abroad? Most of the DPDP Act does not apply when you handle data of people outside India under a contract with someone outside India (Section 17(1)(d)). You must still keep that data safe and stay responsible for it (Sections 8(1) and 8(5)), and the Act fully covers your own users and staff in India.",
        "source": "https://www.indiacode.nic.in/handle/123456789/22037",
    },
]

# What an auditor or regulator will ask to see, for the most used laws and standards.
EVIDENCE = {
    "in-dpdp": "Your privacy notice, consent records, the security measures you use, a breach response plan, and how people can use their rights.",
    "in-certin": "Incident reports you filed, 180 days of system logs kept in India, and clocks synced to an official time source.",
    "eu-gdpr": "A record of processing activities, privacy notices, the lawful basis for each use, data processing agreements and a breach log.",
    "eu-ai-act": "A list of your AI systems with their risk level, staff AI-literacy training and, for high-risk AI, technical documentation and risk management.",
    "eu-nis2": "Cyber risk policies, records of incidents and how they were reported, supply-chain security checks, and sign-off by management.",
    "eu-cra": "A vulnerability handling process, a software bill of materials, records of security updates, and technical documentation for each product.",
    "eu-dora": "An ICT risk framework, an incident register, resilience test results, and a register of ICT providers and their contracts.",
    "uk-gdpr": "A record of processing, privacy notices, the lawful basis for each use, processor contracts, a breach log and proof the ICO fee is paid.",
    "us-hipaa": "A risk analysis, written policies, business associate agreements, staff training records and breach notifications.",
    "us-state-privacy": "Your privacy notice, a working opt-out link, and records of consumer requests and how you answered them.",
    "iso-27001": "A statement of applicability, a risk assessment and treatment plan, internal audit reports and management review minutes.",
    "soc-2": "Proof each control worked over the audit period: access reviews, change tickets, logs and incident records.",
    "pci-dss": "A network diagram, scan and penetration test reports, access controls, and the right self-assessment questionnaire or report."
}
for _it in I:
    if _it["id"] in EVIDENCE:
        _it["evidence"] = EVIDENCE[_it["id"]]

# Reporting deadlines after an incident, for the reporting clock. "hours" or
# "days" count from when the business found out; "after" is a step whose
# clock starts later (a classification, a decision, an earlier report), shown
# without a time. "now" means without delay. "from" is when the duty starts.
# DPDP Rules, 2025: Gazette of India No. 760, G.S.R. 846(E), published 13 November 2025 (MeitY copy, opened 16 Dec 2026).
# Rule 1(4): rule 7 (breach intimation) starts eighteen months after publication, so 13 May 2027.
DPDP_RULES = "https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf"
DEADLINES = {
    "in-certin": [{"hours": 6, "to": "CERT-In", "do": "Report the cyber incident, if it is a listed type."}],
    "in-rbi-it": [{"hours": 6, "to": "RBI", "do": "Report the cyber incident."}],
    "in-sebi-cscrf": [{"hours": 6, "to": "SEBI and CERT-In", "do": "Report the cyber incident."}],
    "in-telecom": [{"hours": 6, "to": "Department of Telecommunications", "do": "Report the security incident."}],
    "in-dpdp": [
        {"now": True, "to": "Affected people and the Data Protection Board", "do": "Tell them about the personal data breach, without delay.", "from": "2027-05-13", "source": DPDP_RULES},
        {"hours": 72, "to": "Data Protection Board", "do": "Send the detailed report, unless the Board gives more time.", "from": "2027-05-13", "source": DPDP_RULES}],
    "eu-gdpr": [
        {"hours": 72, "to": "Your data protection authority", "do": "Report the personal data breach, unless it is unlikely to put people at risk."},
        {"now": True, "to": "Affected people", "do": "Tell them without undue delay if the risk to them is high."}],
    "eu-nis2": [
        {"hours": 24, "to": "Your CSIRT or authority", "do": "Send an early warning of a significant incident."},
        {"hours": 72, "to": "Your CSIRT or authority", "do": "Send the incident notification."},
        {"after": "One month after the notification", "to": "Your CSIRT or authority", "do": "Send the final report."}],
    "eu-cra": [
        {"hours": 24, "to": "ENISA's single reporting platform", "do": "Send an early warning of an actively exploited vulnerability or severe incident."},
        {"hours": 72, "to": "ENISA's single reporting platform", "do": "Send the notification."},
        {"after": "14 days after a fix is available, or one month for a severe incident", "to": "ENISA's single reporting platform", "do": "Send the final report."}],
    "eu-dora": [
        {"hours": 24, "to": "Your financial supervisor", "do": "Send the initial notification of a major incident: within 4 hours of classifying it as major, and no later than 24 hours after you found out."},
        {"after": "72 hours after the initial notification", "to": "Your financial supervisor", "do": "Send the intermediate report."},
        {"after": "One month after the intermediate report", "to": "Your financial supervisor", "do": "Send the final report."}],
    "uk-gdpr": [{"hours": 72, "to": "The ICO", "do": "Report the personal data breach, unless it is unlikely to put people at risk."}],
    "uk-nis": [{"hours": 72, "to": "Your regulator", "do": "Report an incident with a significant impact on your service."}],
    "us-hipaa": [
        {"days": 60, "to": "Affected people", "do": "Notify them without unreasonable delay, and no later than 60 days after discovery."},
        {"after": "Within 60 days if 500 or more people are affected; smaller breaches once a year", "to": "HHS", "do": "Report the breach."}],
    "us-sec-cyber": [{"after": "Four business days after you decide the incident is material", "to": "The SEC (Form 8-K, Item 1.05)", "do": "Disclose the material cyber incident."}],
}
for _it in I:
    if _it["id"] in DEADLINES:
        _it["deadlines"] = DEADLINES[_it["id"]]

# Short names people search for (GDPR, DSGVO, RGPD, जीडीपीआर…), in all six languages. Haq's search reads them.
ALIASES = {
 "in-dpdp":["DPDP","DPDPA","डेटा संरक्षण","ডেটা সুরক্ষা","protección de datos","protection des données","Datenschutz Indien"],
 "in-certin":["CERT-In","सर्ट-इन","साइबर घटना","সাইবার ঘটনা","incidente cibernético","incident cyber","Cybervorfall","6 hours"],
 "in-rbi-it":["RBI","आरबीआई","रिज़र्व बैंक","রিজার্ভ ব্যাংক","banco de la reserva","banque de réserve","Reserve Bank"],
 "in-sebi-cscrf":["SEBI","सेबी","সেবি","CSCRF"],
 "in-irdai":["IRDAI","आईआरडीएआई","बीमा नियामक","বিমা নিয়ন্ত্রক","Versicherungsaufsicht"],
 "in-ais189":["AIS-189","AIS-190","वाहन साइबर सुरक्षा","Fahrzeug-Cybersicherheit","ciberseguridad de vehículos","cybersécurité des véhicules"],
 "in-telecom":["दूरसंचार","টেলিকম","telecomunicaciones","télécommunications","Telekommunikation"],
 "in-brsr":["BRSR","स्थिरता रिपोर्ट","টেকসই প্রতিবেদন","informe de sostenibilidad","rapport de durabilité","Nachhaltigkeitsbericht"],
 "in-epa":["पर्यावरण","পরিবেশ","medio ambiente","environnement","Umweltschutz"],
 "in-it-rules-sgi":["IT Rules","आईटी नियम","deepfake","डीपफेक","ডিপফেক"],
 "in-ai-guidelines":["AI","एआई","এআই","IA","KI"],
 "eu-gdpr":["GDPR","DSGVO","RGPD","जीडीपीआर","জিডিপিআর"],
 "eu-ai-act":["AI Act","एआई अधिनियम","এআই আইন","Ley de IA","règlement sur l'IA","KI-Verordnung"],
 "eu-csa":["EU Cybersecurity Act","Cybersicherheitsrechtsakt","ley de ciberseguridad","acte sur la cybersécurité"],
 "eu-nis2":["NIS2","NIS 2","एनआईएस2"],
 "eu-cra":["CRA","Cyberresilienzgesetz","ley de ciberresiliencia","cyberrésilience"],
 "eu-dora":["DORA","डोरा"],
 "eu-csrd":["CSRD","Nachhaltigkeitsberichterstattung","informes de sostenibilidad","durabilité"],
 "eu-mdr":["MDR","Medizinprodukte","productos sanitarios","dispositifs médicaux","चिकित्सा उपकरण"],
 "un-r155":["R155","R156","UNECE"],
 "uk-gdpr":["UK GDPR","DPA 2018","britische DSGVO","RGPD del Reino Unido","RGPD britannique","यूके जीडीपीआर"],
 "uk-nis":["UK NIS"],
 "uk-opres":["FCA","PRA","operational resilience","operative Resilienz","résilience opérationnelle","resiliencia operativa"],
 "uk-ce":["Cyber Essentials"],
 "us-hipaa":["HIPAA","हिपा"],
 "us-glba":["GLBA","Safeguards Rule"],
 "us-state-privacy":["CCPA","CPRA","कैलिफ़ोर्निया","California"],
 "us-sec-cyber":["SEC"],
 "us-colorado-ai":["Colorado AI","SB 26-189"],
 "us-coppa":["COPPA","बच्चों की गोपनीयता","privacidad infantil","vie privée des enfants","Kinderdatenschutz"],
 "us-ferpa":["FERPA"],
 "us-fda-cyber":["FDA"],
 "us-cmmc":["CMMC"],
 "us-fedramp":["FedRAMP"],
 "us-nerc-cip":["NERC CIP"],
 "iso-27001":["ISO 27001","27001","आईएसओ 27001"],
 "nist-csf":["NIST CSF","NIST"],
 "iso-27701":["ISO 27701","27701"],
 "soc-2":["SOC2","SOC 2","सॉक 2"],
 "csa-star":["CSA STAR"],
 "pci-dss":["PCI","PCI DSS","कार्ड भुगतान","কার্ড পেমেন্ট","pagos con tarjeta","paiement par carte","Kartenzahlung"],
 "iso-22301":["ISO 22301","व्यवसाय निरंतरता","continuidad del negocio","continuité d'activité","Betriebskontinuität"],
 "tisax":["TISAX"],
 "iso-21434":["ISO 21434","21434"],
 "iatf-16949":["IATF 16949","16949"],
 "iso-42001":["ISO 42001","42001"],
 "nist-ai-rmf":["AI RMF"],
 "iso-14001":["ISO 14001","14001"],
 "iso-50001":["ISO 50001","50001"],
 "ghg-protocol":["GHG","ग्रीनहाउस गैस","গ্রিনহাউস গ্যাস","gases de efecto invernadero","gaz à effet de serre","Treibhausgas"],
 "iec-62443":["IEC 62443","62443"],
 "iso-13485":["ISO 13485","13485"],
 "hitrust":["HITRUST"],
}
for _it in I:
    if _it["id"] in ALIASES:
        _it["aliases"] = ALIASES[_it["id"]]

pack = {
    "id": "compliance-map",
    "name": "Compliance map: laws and standards by industry and region",
    "module": "map",
    "version": "0.3.0",
    "status": "community-draft",
    "review": {"reviewed_by": "Haq maintainers", "reviewer_type": "community", "credential": "", "date": "2026-12-06"},
    "note": "A starting point, not a full list. Laws change; every entry links to its official source, which Haq checks every week.",
    "other_note": OTHER_NOTE,
    "industries": [{"id": i, "label": l} for i, l in INDUSTRIES],
    "regions": [{"id": i, "label": l, "client_note": CLIENT_NOTES[i]} for i, l in REGIONS],
    "rules": RULES,
    "items": I,
    "checklist": [{"title": t, "items": x} for t, x in CHECKLIST],
    "checklist_sources": SOURCES,
    "i18n": build_i18n(I, INDUSTRIES, REGIONS, OTHER_NOTE, CHECKLIST, CLIENT_NOTES, RULES, EVIDENCE),
}

out = Path(__file__).resolve().parent.parent / "packs/map/world.json"
out.parent.mkdir(exist_ok=True)
out.write_text(json.dumps(pack, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"Wrote {out.relative_to(out.parent.parent.parent)}: {len(I)} entries, {sum(len(x) for _, x in CHECKLIST)} checklist items")
