export const publicPages = {
  about: ["About HousingBridge", "HousingBridge is an independent Emergency Rental Assistance prototype using fictional agencies and synthetic records."],
  "find-assistance": ["Find rental assistance", "Search fictional sample programmes by state, county, or ZIP code to explore how local availability and policies work."],
  eligibility: ["Preliminary eligibility", "Test synthetic household details against fictional agency policies. Demonstration screening only — not an official determination."],
  "how-it-works": ["How it works", "Search fictional programmes, check preliminary sample eligibility, save a draft application, and track simulated status."],
  faq: ["Frequently asked questions", "Answers about using the HousingBridge prototype."],
  contact: ["Contact and support", "Open the support widget to try the sample conversation and assisted verification pathway."],
  privacy: ["Privacy and transparency", "How HousingBridge handles browser-only simulations and server-side SQLite draft storage for synthetic prototype data."],
  terms: ["Terms of use", "HousingBridge is an independent demonstration. Fictional programmes and sample statuses carry no government affiliation, benefit decision, or payment commitment."],
  accessibility: ["Accessibility statement", "The prototype targets WCAG 2.1 AA and includes keyboard navigation, visible focus and reduced-motion support."],
  "program-details": ["Program details", "Review fictional agency service areas, availability status, income thresholds, and sample documentation rules."],
} as const;

export const authPages = {
  "sign-in": "Sign in",
  register: "Create an account",
  "verify-email": "Verify email",
  "verify-phone": "Verify phone",
  "forgot-password": "Forgot password",
  "reset-password": "Reset password",
  recovery: "Account recovery",
  sessions: "Session management",
} as const;

export const roles = {
  applicant: {title:"Applicant", sections:["Overview","My profile","Identity verification","New application","My applications","Application details","My documents","Payment status","Messages","Notifications","Account settings","Help and support"]},
  landlord: {title:"Landlord", sections:["Overview","Tenant assistance requests","Rental agreement confirmation","Outstanding rent confirmation","Documents","Payment status","Messages","Account settings"]},
  support: {title:"Support agent", sections:["Overview","Active conversations","Support tickets","Assigned cases","Conversation history","Knowledge base","Agent settings"]},
  agency: {title:"Agency administration", sections:["Overview","Applications","Applicants","Landlords","Caseworkers","Program management","Eligibility configuration","Funding management","Payment oversight","Support management","Reports","Audit logs","Agency settings"]},
  platform: {title:"Platform administration", sections:["Overview","Agency management","System health","Integration settings","Security events","Platform audit logs","Configuration management"]},
} as const;

export const applicationSteps = ["Program selection","Applicant information","Household information","Employment and income","Rental property","Outstanding rent","Financial hardship","Landlord information","Supporting documents","Review and declaration","Submission confirmation"];
export const applicationStatuses = ["Draft","Submitted","Received","Pending documentation","Under review","Additional information requested","Approved","Denied","Payment processing","Payment completed","Closed"] as const;
export const slug = (label: string) => label.toLowerCase().replaceAll(" ", "-");
export const hasKey = <T extends object>(record: T, key: PropertyKey): key is keyof T => Object.hasOwn(record, key);
