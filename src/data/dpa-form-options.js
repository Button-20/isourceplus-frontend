// Static option lists for the DPA application wizard — values mirror the
// backend enum values in plus_backend dpa/enums.py.

export const GENDERS = [
  { value: "female", label: "Female" },
  { value: "male", label: "Male" },
  { value: "prefer_not_to_say", label: "Prefer not to say" },
  { value: "other", label: "Other" },
];

export const QUALIFICATIONS = [
  { value: "no_formal_education", label: "No formal education" },
  { value: "basic_education", label: "Basic Education" },
  { value: "wassce_sssce", label: "WASSCE / SSSCE" },
  { value: "technical_vocational", label: "Technical / Vocational Certificate" },
  { value: "diploma", label: "Diploma" },
  { value: "hnd", label: "HND" },
  { value: "bachelors", label: "Bachelor's Degree" },
  { value: "postgraduate", label: "Postgraduate Qualification" },
  { value: "professional", label: "Professional Qualification" },
  { value: "other", label: "Other" },
];

export const DIGITAL_LITERACY = [
  { value: "beginner", label: "Beginner" },
  { value: "basic", label: "Basic" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

export const INTERNET_ACCESS = [
  { value: "personal_mobile_data", label: "Personal mobile data" },
  { value: "wifi", label: "Wi-Fi access" },
  { value: "shared", label: "Shared access" },
  { value: "limited", label: "Limited / unreliable access" },
];

export const SMARTPHONE_OS = [
  { value: "android", label: "Android" },
  { value: "ios", label: "iOS" },
  { value: "other", label: "Other" },
  { value: "not_applicable", label: "Not applicable" },
];

export const EMPLOYMENT_STATUSES = [
  { value: "unemployed", label: "Unemployed" },
  { value: "employed_full_time", label: "Employed — Full-time" },
  { value: "employed_part_time", label: "Employed — Part-time" },
  { value: "self_employed", label: "Self-employed" },
  { value: "student", label: "Student" },
  { value: "informal_sector", label: "Informal sector worker" },
  { value: "other", label: "Other" },
];

export const EXPERIENCE_YEARS = [
  { value: "none", label: "No relevant experience" },
  { value: "under_1", label: "Under 1 year" },
  { value: "1_3", label: "1–3 years" },
  { value: "3_5", label: "3–5 years" },
  { value: "5_plus", label: "5+ years" },
];

export const PROFICIENCIES = [
  { value: "basic", label: "Basic" },
  { value: "conversational", label: "Conversational" },
  { value: "fluent", label: "Fluent" },
  { value: "native_professional", label: "Native / Professional" },
];

export const LANGUAGES = [
  "English",
  "Akan / Twi",
  "Ga",
  "Ewe",
  "Dagbani",
  "Fante",
  "Nzema",
  "Gonja",
  "Other Ghanaian languages",
];

export const DEPLOYMENT_TYPES = [
  { value: "district_based", label: "District-based agent" },
  { value: "community_based", label: "Community-based agent" },
  { value: "market_cluster", label: "Market / business-cluster agent" },
  { value: "institutional", label: "Institutional onboarding agent" },
  { value: "mobile_multi_district", label: "Mobile / multi-district agent" },
];

export const AVAILABILITY = [
  { value: "immediately", label: "Immediately" },
  { value: "within_2_weeks", label: "Within 2 weeks" },
  { value: "within_1_month", label: "Within 1 month" },
  { value: "other", label: "Other" },
];

export const COMMUNICATION_CHANNELS = [
  { value: "sms", label: "SMS" },
  { value: "email", label: "Email" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "in_app", label: "In-app" },
];

export const DOCUMENT_TYPES = [
  { value: "ghana_card", label: "Ghana Card / identity document", required: true },
  { value: "photograph", label: "Applicant photograph", required: false },
  { value: "cv", label: "CV / résumé", required: false },
  { value: "certificate", label: "Educational certificates", required: false },
  { value: "proof_of_residence", label: "Proof of residence", required: false },
  { value: "other", label: "Other supporting document", required: false },
];

export const DIGITAL_SKILL_QUESTIONS = [
  { key: "use_smartphone", label: "Can you use a smartphone to access online services?" },
  { key: "use_email", label: "Can you use email?" },
  { key: "word_docs", label: "Can you use Microsoft Word or Google Docs?" },
  { key: "spreadsheets", label: "Can you use spreadsheets such as Excel or Google Sheets?" },
  { key: "online_forms", label: "Can you use online forms and registration portals?" },
  { key: "ecommerce", label: "Have you used any e-commerce or digital business platform?" },
  { key: "digital_payments", label: "Have you used digital payment services?" },
  { key: "procurement_platforms", label: "Have you used online procurement or supplier platforms?" },
];

export const EXPERIENCE_QUESTIONS = [
  { key: "sales_marketing", label: "Have you worked in sales or marketing?" },
  { key: "customer_service", label: "Have you worked in customer service?" },
  { key: "business_development", label: "Have you worked in business development?" },
  { key: "field_agent", label: "Have you worked as a field agent?" },
  { key: "sme_traders", label: "Have you worked with SMEs or traders?" },
  { key: "digital_platform", label: "Have you worked with a digital platform?" },
];

export const COMPETENCIES = [
  { key: "approaching_businesses", label: "Approaching and engaging businesses" },
  { key: "explaining_digital", label: "Explaining digital products and services" },
  { key: "registering_customers", label: "Registering customers on online platforms" },
  { key: "generating_leads", label: "Generating leads and referrals" },
  { key: "following_up", label: "Following up with potential customers" },
  { key: "supporting_customers", label: "Supporting customers with basic digital issues" },
  { key: "maintaining_records", label: "Maintaining activity and customer records" },
  { key: "presenting", label: "Conducting presentations or demonstrations" },
];

export const MOTIVATION_QUESTIONS = [
  { key: "why_agent", label: "Why do you want to become an i-SourcePlus Digital Procurement Agent?" },
  { key: "suitable_skills", label: "What skills or experience make you suitable for this role?" },
  { key: "how_introduce", label: "How would you introduce i-SourcePlus to a business owner?" },
  { key: "expected_challenges", label: "What challenges do you expect in onboarding businesses?" },
  { key: "address_concerns", label: "How would you address a business owner's concerns about using a digital platform?" },
  { key: "expectations", label: "What are your expectations from the programme? (optional)" },
];

export const COMMITMENT_QUESTIONS = [
  { key: "training", label: "Can you participate in required training?" },
  { key: "field_activities", label: "Can you participate in field onboarding activities?" },
  { key: "reports", label: "Can you submit periodic activity reports?" },
  { key: "code_of_conduct", label: "Can you comply with the agent code of conduct?" },
  { key: "agent_id_use", label: "Can you use your unique Agent ID for business referrals?" },
  { key: "commission_based", label: "Do you understand that the role is commission-based?" },
];

export const DECLARATION_ITEMS = [
  { key: "info_accurate", label: "I confirm that the information provided in this application is accurate and complete." },
  { key: "no_guarantee_selection", label: "I understand that submission of this application does not guarantee selection or deployment." },
  { key: "training_required", label: "I understand that approved agents must complete the required training and assessment." },
  { key: "commission_based", label: "I understand that the Digital Procurement Agent opportunity is commission-based." },
  { key: "commission_rate_20", label: "I understand that the proposed commission is 20% of qualifying paid subscriptions attributed to me, subject to the agency agreement and approved commission policy." },
  { key: "commission_not_guaranteed", label: "I understand that commission is not guaranteed and depends on qualifying subscription transactions." },
  { key: "code_of_conduct", label: "I agree to comply with the i-SourcePlus agent code of conduct and platform policies." },
  { key: "no_unauthorised_commitments", label: "I will not make unauthorised promises, misrepresent the platform, or collect money on behalf of Hyve Management Systems without written authorisation." },
  { key: "protect_information", label: "I will protect customer and business information and use it only for approved programme activities." },
  { key: "verification_checks", label: "I understand that my application and participation may be subject to verification and compliance checks." },
];

export const LOCAL_KNOWLEDGE_QUESTIONS = [
  { key: "familiar_businesses", label: "Are you familiar with the businesses in your preferred district?" },
  { key: "familiar_markets", label: "Are you familiar with local markets and business centres?" },
  { key: "existing_contacts", label: "Do you have existing business contacts?" },
];
