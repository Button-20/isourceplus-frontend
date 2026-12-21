// Static approved copy for the DPA public portal sections whose content is not
// yet DB-configurable (responsibilities, process, training, self-check,
// intake-status messages). Sourced from "iSourcePlus_DPA_Public_Portal_Copy"
// (December 2026). Admin-configurable content (programme profile, commercial
// terms, FAQs, legal, support, cohorts) comes from the dpa/config endpoints.

export const RESPONSIBILITIES = [
  {
    title: "Buyers",
    body: "Show businesses how to find suppliers, request quotations and manage sourcing activities through the platform.",
  },
  {
    title: "Suppliers and service providers",
    body: "Help businesses set up accurate profiles and listings and explain how to respond to buyer enquiries and quotation requests.",
  },
  {
    title: "Cargo transporters",
    body: "Help operators register their services and understand how to respond to relevant cargo enquiries.",
  },
];

export const FIELD_DUTIES = [
  "Identify eligible businesses and explain the platform and its subscription terms.",
  "Demonstrate relevant features and guide interested businesses through verified registration.",
  "Follow up on onboarding and eligible renewals.",
  "Keep accurate activity records and send issues you cannot resolve to the official support team.",
];

export const CONDUCT_RULES = [
  "Let customers make their own decisions.",
  "Use approved materials and payment channels.",
  "Keep business information secure.",
  "Make only commitments HMS has authorised.",
];

export const PROCESS_STEPS = [
  {
    title: "Choose an open intake",
    body: "Review the district, eligibility criteria and deadline. Select Apply Now and verify your contact details when prompted.",
  },
  {
    title: "Complete and submit",
    body: "Enter accurate information, upload only requested documents and keep your application reference. Signing in lets you resume an eligible draft or check a submitted application.",
  },
  {
    title: "Screening and shortlisting",
    body: "HMS reviews applications against the published criteria. Shortlisted candidates may be invited to an interview, assessment or verification.",
  },
  {
    title: "Training and assessment",
    body: "Invited candidates complete the required learning and supervised practical work. Check your portal account for instructions.",
  },
  {
    title: "Appointment and deployment",
    body: "HMS confirms outcomes and issues an agent agreement where applicable. Deployment depends on certification, approval and available assignments.",
  },
];

export const TRAINING_MODULES = [
  "Digital literacy and safe device use",
  "Procurement and source-to-pay fundamentals",
  "Buyer, supplier and cargo transporter workflows on i-SourcePlus",
  "Business onboarding, identity verification and consent",
  "Ethical selling and customer service",
  "Payments, e-invoicing awareness and recordkeeping",
  "Data protection, cybersecurity awareness and fraud prevention",
  "Field practicum and assessed business onboarding",
  "Entrepreneurship and the financial basics of commission-based work",
];

export const TRAINING = {
  durationHours: 76,
  thresholds: [
    { label: "Attendance", value: "80%" },
    { label: "Knowledge assessment", value: "70%" },
    { label: "Practical assessment", value: "80%" },
    { label: "Verified supervised onboardings", value: "2" },
  ],
  note: "Check your invitation for approved requirements, dates, delivery format and any applicable costs. Certification requires meeting the approved standards. Appointment and district placement are subject to separate approval and availability.",
};

export const SELF_CHECK_QUESTIONS = [
  {
    id: "age",
    question: "Do you meet the minimum age requirement shown for this intake?",
  },
  {
    id: "work",
    question: "Are you eligible to work in the district you selected?",
  },
  {
    id: "digital",
    question: "Can you use digital tools for demonstrations, onboarding and reporting?",
  },
];

export const INTAKE_STATUS_MESSAGES = {
  not_yet_open:
    "Not yet open. Applications for this intake have yet to open. Check your eligibility and return for the published opening date.",
  open:
    "Open. This district is accepting applications. Submit by the published deadline. A saved draft does not count as a submission.",
  closing_soon:
    "Closing soon. Complete and submit your application by the published deadline. A saved draft does not count as a submission.",
  full: "Full. This district has reached capacity for this intake. Check other available districts or return for future announcements.",
  closed:
    "Closed. This intake is closed to new submissions. Sign in to check your submitted application or review instructions for any saved draft.",
  paused:
    "Paused. Recruitment for this intake is temporarily paused. Check back for an update. Existing applicants can sign in for instructions.",
  tba: "Schedule to be announced. We'll publish opening and closing dates here once confirmed.",
};

export const COMMISSION_DISCLOSURE =
  "Earnings vary with actual results and costs. There is no guaranteed salary or income. Free trials, unpaid registrations and ineligible or reversed payments do not earn commission.";
