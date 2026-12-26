export const FEATURES = [
  { id: "F1", name: "Requirement finder", href: "/app/analyze", do: 'Choose "Coastal Resilience Grant", click Analyse', see: "At least 12 requirements, each with an ID, a Mandatory, Desirable or Prohibition label, its source line and its rule ID", status: "Working" },
  { id: "F2", name: "Bangla call reader", href: "/app/analyze", do: "Choose the Bangla sample, click Analyse", see: "At least 6 requirements and a short Bangla summary with the deadline", status: "Working" },
  { id: "F3", name: "Missing and expired documents", href: "/app/documents", do: "Click Check documents", see: "The audit report marked Expired before deadline, one document marked Missing, each with its reason", status: "Working" },
  { id: "F4", name: "Go/no-go score", href: "/app/score", do: 'Choose "District ICT Training Tender", click Calculate, then click Add e-GP registration', see: "NO-GO caused by a knock-out, then a new decision and score", status: "Working" },
  { id: "F5", name: "Budget rule check", href: "/app/budget", do: "Click Check sample budget", see: "Allowed indirect US$46,500, claimed US$57,000, over by US$10,500, rule BR-02, with the steps", status: "Working" },
  { id: "F6", name: "Draft builder with sources", href: "/app/draft", do: "Click Build draft", see: 'Five sections with knowledge IDs such as KB-04, and one section reading "No approved content found, a person must write this"', status: "Working" },
  { id: "F7", name: "Deadline planner", href: "/app/timeline", do: 'Open "Coastal Resilience Grant"', see: "26 Feb 2027 5:00 PM New York shown as 27 Feb 2027 4:00 AM Dhaka, four milestones that avoid Friday and Saturday, and a calendar file to download", status: "Working" },
  { id: "F8", name: "Human approval and audit trail", href: "/admin/approvals", do: "Click Use demo admin, then Approve on the waiting item", see: "A receipt ID, and the same entry at the top of /audit", status: "Working" },
] as const;

export const FAQ: [string, string][] = [
  ["Does it write the proposal for me?", "It builds a first draft from text your team has already approved, and shows which block each part came from. If there is no approved text, it says so and leaves the section to a person."],
  ["Does it use an AI language model?", "No. This version runs on fixed rules, so the same call always gives the same answer. There is a place in the code where a model could be added later, behind the same checks."],
  ["Can it read a PDF or a scan?", "Not yet. Paste the text or upload a .txt file of up to 200 KB."],
  ["Where does my text go?", "It is sent to a server in Singapore to be read, then the server forgets it. Your workspace stays in your own browser for 30 days."],
  ["Is it legal advice?", "No. Rules marked Verify need a professional to confirm them, and the funder's own text always comes first."],
  ["Who submits the proposal?", "You do. ProposalSetu never submits to a funder's portal."],
];
export const POST_EN = `Grant calls hide the lines that get you rejected.

ProposalSetu reads a call in English or Bangla, lists every requirement it finds with the line number, checks your documents and budget, and plans the work back from the deadline in Dhaka time.

It is an early version with sample data and no customers yet. If you write proposals at an NGO in Bangladesh, please try the demo and tell us what it gets wrong. No sign-up.

Read every call. Miss nothing. Submit on time.`;
export const POST_BN = `অনুদানের আহ্বানে যে লাইনটি চোখ এড়িয়ে যায়, সেটির জন্যই অনেক প্রস্তাব বাতিল হয়।

প্রপোজালসেতু বাংলা বা ইংরেজি আহ্বান পড়ে, লাইন নম্বরসহ শর্তগুলো তালিকা করে, কাগজপত্র ও বাজেট যাচাই করে এবং ঢাকা সময় অনুযায়ী কাজের সময়সূচি সাজায়।

এটি একেবারে শুরুর সংস্করণ, নমুনা তথ্য দিয়ে তৈরি, এখনো কোনো গ্রাহক নেই। আপনি বাংলাদেশের কোনো এনজিওতে প্রস্তাব লিখলে ডেমোটি দেখুন এবং কোথায় ভুল করে তা আমাদের জানান। নিবন্ধন লাগবে না।

প্রতিটি আহ্বান পড়ুন। কিছুই বাদ দেবেন না। সময়মতো জমা দিন।`;
export const CHANNELS = [
  ["NGO networks and associations", "Founder", "Offer one call-reading session to a network", "5 pilot sign-ups a month"],
  ["Facebook and LinkedIn groups", "Marketing", "Post one short lesson from a real mistake, in Bangla and English", "40 demo visits a week"],
  ["Donor information sessions", "Founder", "Attend one session and help three officers read the call", "3 follow-up meetings a week"],
  ["University development departments", "Partnerships", "Teach a one-hour class on compliance checklists", "2 classes a month"],
];
export const FIRST_100 = [["Weeks 1 to 2", "Interview 20 proposal officers and time how long one checklist takes"], ["Weeks 3 to 6", "Free pilot with 10 NGOs"], ["Weeks 7 to 10", "Turn pilots into customers and reach 40 through referrals"], ["Weeks 11 to 16", "Partner workshops to reach 100"]];
export const COUNTRIES = [
  ["India", "English, Hindi", "INR", "FCRA, DPDP Act 2023", "India region"],
  ["Kenya", "English, Swahili", "KES", "Data Protection Act 2019, public tender rules", "Africa region"],
  ["United States", "English, Spanish", "USD", "2 CFR 200, SAM.gov registration, state privacy laws", "US region"],
];
export const LIMITS = [
  "Pattern rules miss unusual wording. In our own test calls they miss lines such as \"are expected to\".",
  "No PDF or scan reading yet. Paste text or use a .txt file.",
  "The test calls and their answer keys were written by the same author, so recall on real calls will probably be lower.",
  "Legal rules need professional confirmation. Rules marked Verify are reported, not confirmed.",
  "The rate limit is best effort: each server instance counts on its own.",
  "Demo roles are open to every visitor, so they show how access control works but do not protect anything private.",
];
export const ROLE_TABLE = [
  ["Officer", "Analyse calls, check documents, score, draft, request approval", "Approve, change rules, export the audit log"],
  ["Finance", "Everything an Officer can do, plus check changed budget figures", "Approve, change rules, export the audit log"],
  ["Approver/Admin", "Approve or reject, change rules and weights, check budgets, export the audit log", "Prepare an item for approval, so nobody approves their own work"],
];
