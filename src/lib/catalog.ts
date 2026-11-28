export const publicPages = {
  about: ["About HousingBridge", "HousingBridge is an independent prototype for a shared rental assistance platform."],
  "find-assistance": ["Find rental assistance", "Explore how the directory will help households find programs by location."],
  eligibility: ["Preliminary eligibility", "Participating agencies will set their own eligibility rules. This prototype provides a preparation checklist."],
  "how-it-works": ["How it works", "Find a program, prepare your information, and follow your application from your dashboard."],
  faq: ["Frequently asked questions", "Answers about using the HousingBridge prototype."],
  contact: ["Contact and support", "Open the support widget to try the sample conversation and assisted verification pathway."],
  privacy: ["Privacy information", "Use fictional information only. The demonstration keeps its interactive state in the current browser view."],
  terms: ["Terms of use", "HousingBridge is an independent demonstration. Sample statuses carry no benefit decision or payment commitment."],
  accessibility: ["Accessibility statement", "The prototype targets WCAG 2.1 AA and includes keyboard navigation, visible focus and reduced-motion support."],
  "program-details": ["Program details", "A participating agency would publish service area, deadlines, eligibility and documentation requirements here."],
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
