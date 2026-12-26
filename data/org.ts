// Synthetic organisation data. Nodi Alo Foundation does not exist.
import type { Doc, KnowledgeBlock, Rule } from "@/lib/types";

export const ORG = { name: "Nodi Alo Foundation", note: "Fictional organisation, sample data", staff: 34, city: "Dhaka" };

const checked = "2026-12-26";
const R = (id: string, text: string, source: string, jurisdiction: string, status: Rule["status"] = "Confirmed"): Rule =>
  ({ id, text, source, jurisdiction, lastChecked: checked, status });

export const RULES: Rule[] = [
  R("EX-01", '"must", "shall", "required", "mandatory", "will be rejected", "করতে হবে", "আবশ্যক", "বাধ্যতামূলক" mean MANDATORY.', "ProposalSetu reading rules", "Any"),
  R("EX-02", '"should", "preferred", "encouraged", "অগ্রাধিকার" mean DESIRABLE.', "ProposalSetu reading rules", "Any"),
  R("EX-03", '"must not", "shall not", "not eligible", "যাবে না" mean PROHIBITION. Checked before EX-01.', "ProposalSetu reading rules", "Any"),
  R("EX-04", "An eligibility line that is mandatory is a KNOCK-OUT. One failure means NO-GO, whatever the score.", "ProposalSetu reading rules", "Any"),
  R("EX-05", "A trigger word with no clear category gets LOW confidence and goes to human review.", "ProposalSetu reading rules", "Any"),
  R("DL-01", "Keep the deadline in the funder's time zone and also show Asia/Dhaka. Daylight saving is handled.", "IANA time zone data", "Any"),
  R("DL-02", "Bangladesh working days are Sunday to Thursday. A milestone on Friday or Saturday moves earlier.", "Bangladesh public sector working week", "Bangladesh"),
  R("DL-03", "Two different deadlines in one call: use the earlier one and raise a conflict for a human.", "ProposalSetu planning rules", "Any"),
  R("DC-01", "A document that expires before the submission deadline counts as missing.", "ProposalSetu document rules", "Any"),
  R("DC-02", "A document that expires within 30 days after the deadline gets a warning.", "ProposalSetu document rules", "Any"),
  R("BR-01", "Budget lines must add up to the stated total.", "ProposalSetu budget rules", "Any"),
  R("BR-02", "Without a negotiated rate, indirect cost is at most 15% of MTDC. MTDC leaves out equipment, participant support and the part of each subaward above US$50,000.", "2 CFR 200.414 and 2 CFR 200.1", "United States"),
  R("BR-03", "If the call states its own indirect cost cap, the call's cap wins.", "ProposalSetu budget rules", "Any"),
  R("BR-04", "Foreign donations: warn if administration is above 20% of the budget.", "Reported for the Foreign Donations Act 2016; check the 2026 amendment", "Bangladesh", "Verify"),
  R("SC-01", "A mandatory document that is missing or expired, or a failed budget rule, holds the decision at CONDITIONAL even when the score is 80 or more.", "ProposalSetu scoring rules", "Any"),
  R("BD-01", "Foreign-funded NGO projects go through the NGO Affairs Bureau on form FD-6. At Tk 50 lakh a year or less, prior approval may not be needed since the 2025-26 amendment.", "Reported 2025-26 amendment; confirm with the Bureau", "Bangladesh", "Verify"),
  R("BD-02", "Public tenders run through e-GP, so e-GP registration is a knock-out document.", "Public Procurement Rules 2025", "Bangladesh"),
];

export const DOCUMENTS: Doc[] = [
  { id: "D-01", type: "registration", name: "NGO registration certificate", issuedOn: "2024-07-01", expiresOn: "2029-06-30", present: true },
  { id: "D-02", type: "audit", name: "Audit report", issuedOn: "2026-01-31", expiresOn: "2027-01-31", present: true },
  { id: "D-03", type: "tax", name: "Tax clearance certificate", issuedOn: "2026-12-01", expiresOn: "2027-11-30", present: true },
  { id: "D-04", type: "vat", name: "VAT registration", issuedOn: "2023-01-10", expiresOn: "2028-12-31", present: true },
  { id: "D-05", type: "trade", name: "Trade licence", issuedOn: "2026-07-01", expiresOn: "2027-06-30", present: true },
  { id: "D-06", type: "bank", name: "Bank account and solvency letter", issuedOn: "2026-09-20", expiresOn: "2027-03-20", present: true },
  { id: "D-07", type: "safeguarding", name: "Safeguarding policy", issuedOn: "2025-04-01", expiresOn: "2028-03-31", present: true },
  { id: "D-08", type: "egp", name: "e-GP registration", issuedOn: null, expiresOn: null, present: false },
  { id: "D-09", type: "cv", name: "Signed CVs of key staff", issuedOn: "2026-10-15", expiresOn: "2027-12-31", present: true },
  { id: "D-10", type: "experience", name: "Completion certificates for past contracts", issuedOn: "2025-11-30", expiresOn: "2029-12-31", present: true },
];

const K = (id: string, title: string, tags: string[], owner: KnowledgeBlock["owner"], text: string): KnowledgeBlock =>
  ({ id, title, tags, owner, lastReviewed: "2026-11-15", text });

export const KNOWLEDGE: KnowledgeBlock[] = [
  K("KB-01", "Mission", ["mission", "organisation"], "Officer", "Nodi Alo Foundation works with river and coastal communities in Bangladesh. Our mission is that every family can earn, learn and stay safe where they live. We are a registered non-profit with 34 staff and a volunteer board that meets every quarter."),
  K("KB-02", "Past climate and disaster projects", ["experience", "climate", "disaster"], "Program lead", "Since 2018 we have run four community climate and disaster projects in coastal districts. The most recent one helped 4,200 households prepare cyclone plans and store clean water. Local disaster committees now keep and update those plans themselves."),
  K("KB-03", "Past skills and computer training", ["experience", "training", "skills"], "Program lead", "We have completed three skills contracts since 2021 and trained 2,600 young people, 54% of them women. Courses covered basic computer use, bookkeeping and mobile payments. Each course ended with a practical test and a follow-up call after three months."),
  K("KB-04", "Monitoring and evaluation", ["monitoring", "evaluation", "reporting"], "Program lead", "Each project starts with a baseline survey and a short list of indicators with targets. Field staff collect data on phones every month, and the monitoring officer checks one record in ten. Results are reviewed with communities each quarter, then reported to the funder."),
  K("KB-05", "Safeguarding", ["safeguarding", "protection"], "Officer", "Our board-approved safeguarding policy applies to staff, volunteers and partners. Everyone signs a code of conduct and completes training before field work. Concerns go to a named focal person, are recorded the same day and are followed up within 72 hours."),
  K("KB-06", "Staffing", ["staffing", "team"], "Program lead", "A full-time project manager leads each project with support from a finance officer, a monitoring officer and field facilitators. Job descriptions are written and approved. At least half of our field facilitators are women from the districts where we work."),
  K("KB-07", "Finance controls", ["finance", "budget"], "Finance", "Payments need two signatures and a budget code. Bank accounts are reconciled every month and an independent firm audits us every year. Finance staff compare spending with the approved budget monthly and explain any difference above 10%."),
  K("KB-08", "Sustainability", ["sustainability", "exit"], "Program lead", "We plan the hand-over from the first month. Community groups choose their own leaders, keep simple accounts and agree who will maintain what the project leaves behind. Local government officers join the final review so that support can continue."),
  K("KB-09", "Community consultation", ["consultation", "community", "activities"], "Program lead", "Before writing a proposal we hold separate meetings with women, men, young people and persons with disabilities. Their priorities shape the activities and the work plan. Notes from the meetings are shared back with the community for correction."),
  K("KB-10", "Gender and inclusion", ["gender", "inclusion", "activities"], "Program lead", "Activities are held at times and places that suit women, with child care on site. Information is given in plain Bangla, in pictures and by voice. Persons with disabilities are asked what support they need when they sign up."),
  K("KB-11", "Procurement", ["procurement"], "Finance", "Purchases follow a written policy. Small purchases need one quote, larger ones need three, and a committee of three people signs the decision. Suppliers are checked for conflicts of interest."),
  K("KB-12", "Risk management", ["risk"], "Officer", "Each project keeps a short risk list with an owner and an action for every risk. The list is reviewed monthly. Cyclone season, staff changes and price rises are always on it."),
];
