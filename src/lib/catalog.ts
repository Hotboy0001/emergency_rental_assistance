export const publicPages = {
  about: ["About HousingBridge", "HousingBridge is an independent directory of rental assistance and housing resources."],
  "demo-programmes": ["Demo programme directory", "Use the state, county, or ZIP filters to browse fictional programmes for the product demo."],
  eligibility: ["Preliminary eligibility", "Test synthetic household details against fictional agency policies. Demonstration screening only — not an official determination."],
  "how-it-works": ["How it works", "Find a provider in your state and contact them directly about rental assistance."],
  faq: ["Frequently asked questions", "Find out how to use the directory and contact a provider."],
  contact: ["Get housing support", "Find someone near you who can help you explore your options."],
  privacy: ["Privacy and transparency", "How HousingBridge handles directory filters, sign-in, and demo data."],
  terms: ["Terms of use", "HousingBridge provides information about housing resources. Each provider manages its own services."],
  accessibility: ["Accessibility statement", "HousingBridge targets WCAG 2.1 AA and includes keyboard navigation, visible focus and reduced-motion support."],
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
