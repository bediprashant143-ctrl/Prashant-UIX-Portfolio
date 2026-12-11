/* ============================================================
   CASE-STUDIES.JS — OPTIONAL extra details for each project.

   You do NOT need to edit this file for a new Behance upload: every
   project in behance-feed.js shows up automatically (title, link, cover,
   views, appreciations). Add an entry here only when you want a richer
   page for a project. The key is the project's slug = the last part of its
   Behance link, lowercase with dashes
   (…/gallery/258101553/RPM-EHR-Healthcare-Web-Application → "rpm-ehr-healthcare-web-application").

   Every field is optional:
     title       override the Behance title
     category    one phrase — becomes a filter chip (guessed from the title if omitted)
     tags        small labels, e.g. ["Healthcare","AI"]
     subtitle    short line under the title
     summary     1–2 sentences on cards
     problem     "The challenge" paragraph on the case-study page
     solution    "Design solution" paragraph
     overview    list of paragraphs (used if problem/solution are missing)
     highlights  list of short bullet points
     tools       e.g. ["Figma","Protopie"]
     role, platform, domain, duration, year
     metrics     [{value:"3-IN-1", label:"BOOKING · RPM · E-PHARMACY"}, …]  (3 recommended)
     featured    true → pin it to the home page (otherwise the newest HOME_LIMIT show)
     hidden      true → hide a project from the site

   Images do NOT go here — they use fixed file paths, see assets/images/README.md.
   ============================================================ */
window.CASE_DETAILS = {
  "rpm-ehr-healthcare-web-application": {
    "category": "Healthcare",
    "tags": [
      "RPM",
      "EHR",
      "Healthcare"
    ],
    "summary": "A remote patient monitoring (RPM) and electronic health record (EHR) web application for healthcare.",
    "subtitle": "CareHalo, a role-aware workspace for remote care",
    "platform": "Web",
    "problem": "Remote readings only become useful when the care team can understand the patient around them. Vitals, adherence, assessments, notes and tasks were scattered, so clinicians spent time hunting for context instead of acting on it.",
    "solution": "I designed a modular product architecture built around the care lifecycle. Navigation moves from organisation-level configuration to program operations and patient-level care: Administration, Programs, Patient care, Coordination and Performance, with supporting services available in context. The patient workspace brings trends, alerts, adherence, assessments, notes and tasks into a single review flow, alongside enrollment, vitals and compliance dashboards and program goals.",
    "metrics": [
      { "value": "5", "label": "PRODUCT AREAS ACROSS THE CARE LIFECYCLE" },
      { "value": "1", "label": "REVIEW FLOW PER PATIENT" },
      { "value": "24H", "label": "VITALS AND COMPLIANCE AT A GLANCE" }
    ],
    "highlights": [
      "Role-aware workspace: Administration, Programs, Patient care, Coordination, Performance",
      "Longitudinal vital trends with borderline and elevated thresholds",
      "Program-specific tasks, questionnaires and goals",
      "Shared care notes and intervention history",
      "Enrollment, sessions and compliance dashboards for care teams",
      "Claims, invoices, program reports and outcome summaries"
    ],
    "tools": [
      "Figma"
    ]
  },
  "remote-patient-monitoring-healthcare-platform": {
    "category": "Healthcare",
    "tags": [
      "RPM",
      "Healthcare",
      "Web + Mobile"
    ],
    "subtitle": "A comprehensive healthcare platform for patients and hospitals",
    "summary": "A comprehensive remote patient monitoring (RPM) healthcare platform for patients and hospitals, on web and mobile.",
    "platform": "Web + Mobile",
    "overview": [
      "A remote patient monitoring (RPM) platform for patients and hospitals, on web and mobile.",
      "The design had to be reassuring, not alarming, while still surfacing critical alerts when needed."
    ],
    "highlights": [
      "Calm UI for daily health check-ins",
      "Real-time patient health monitoring interface",
      "Patient home screen with 10 quick-access modules: Care Team, Vital Summary, Dashboard, Add Vitals, Messages, My Devices, Settings, FAQ, Share, Contact Us"
    ]
  },
  "intelligence-based-behavioural-healthcare-application": {
    "category": "AI & Data",
    "tags": [
      "Healthcare",
      "AI",
      "Web + Mobile"
    ],
    "subtitle": "MindFlow AI — intelligence-based mental wellness",
    "summary": "An intelligence-based behavioural healthcare application that supports mental health practitioners and patients alike.",
    "role": "Lead UIX Designer",
    "platform": "Web + Mobile",
    "problem": "Mental health apps need exceptional sensitivity. People arrive anxious or low, practitioners need structured data, and most wellness apps either feel clinical and cold or turn into noisy habit trackers. The product had to bridge clinical behavioural health and everyday wellbeing without making anyone feel judged.",
    "solution": "I started by mapping the whole system in one large user-flow board: onboarding, assessments, goal setting, daily check-ins, practitioner review and every branch between them. On top of that map sits a calm, low-contrast mobile UI. Users choose their path, set their own goals and intensity, describe their mood in their own words, and see sleep, weight, water and steps rolled into a single health score. AI-generated lifestyle suggestions appear as gentle nudges, never alerts.",
    "overview": [
      "Mental health apps need exceptional sensitivity in design. Every interaction was designed to feel calm, non-judgmental and clear.",
      "The product bridges clinical behavioural health and day-to-day mental wellness through AI-driven personalisation and gamified engagement."
    ],
    "metrics": [
      { "value": "1", "label": "HEALTH SCORE OUT OF 100" },
      { "value": "4", "label": "DAILY SIGNALS: SLEEP · WEIGHT · WATER · STEPS" },
      { "value": "2", "label": "AUDIENCES: SEEKERS · PRACTITIONERS" }
    ],
    "highlights": [
      "Calm, non-judgmental interaction design",
      "Serves practitioners and patients in one product",
      "End-to-end user-flow map covering onboarding, assessments, goals and practitioner review",
      "Self-set goals and intensity, with free-text mood journaling",
      "AI-generated lifestyle changes for conditions such as anxiety, shown as suggestions",
      "Activity tracking with day, week and month views"
    ],
    "tools": [
      "Figma",
      "FigJam"
    ]
  },
  "healthcare-webmobile-application": {
    "category": "Healthcare",
    "tags": [
      "Healthcare",
      "Web + Mobile",
      "e-Pharmacy"
    ],
    "subtitle": "Appointments, RPM and e-pharmacy in one platform",
    "summary": "A comprehensive healthcare platform covering appointment booking, remote patient monitoring (RPM), e-pharmacy and medication management.",
    "role": "Senior UIX Designer",
    "platform": "Web + Mobile",
    "overview": [
      "Healthcare users are diverse — doctors, patients, caregivers and pharmacists all use the same system with vastly different needs.",
      "The design brings appointment booking, remote patient monitoring, e-pharmacy and medication management together without making any one role feel like an afterthought."
    ],
    "problem": "Healthcare users are diverse: doctors, patients, caregivers and pharmacists all use the same system with very different needs. Patients were also expected to type in readings that their watches and phones already record, which leads to gaps and drop-off.",
    "solution": "The platform is organised around three modules (Appointments, RPM and e-Pharmacy), each with role-specific entry points. For patients, the app connects directly to Apple Health, Fitbit, Samsung Health and Garmin, so vitals and activity sync quietly in the background. The home screen shows steps, calories burned and progress against a daily target, with encouragement instead of warnings, and messages and the care team are always one tap away.",
    "overview": [
      "Healthcare users are diverse — doctors, patients, caregivers and pharmacists all use the same system with vastly different needs.",
      "The design brings appointment booking, remote patient monitoring, e-pharmacy and medication management together without making any one role feel like an afterthought."
    ],
    "metrics": [
      { "value": "3-IN-1", "label": "APPOINTMENTS · RPM · E-PHARMACY" },
      { "value": "4", "label": "HEALTH PLATFORMS SYNCED" },
      { "value": "4", "label": "USER ROLES IN ONE SYSTEM" }
    ],
    "highlights": [
      "Three core modules: Appointments, RPM, e-Pharmacy",
      "One system serving doctors, patients, caregivers and pharmacists",
      "Automatic device sync with Apple Health, Fitbit, Samsung Health and Garmin",
      "Daily activity dashboard: steps, calories and target with an hourly breakdown",
      "Positive progress feedback instead of alarm-style notifications",
      "Day, week and month views for trends"
    ],
    "tools": [
      "Figma"
    ]
  },
  "universities-management-web-platform": {
    "category": "Education",
    "tags": [
      "Education",
      "Web Platform",
      "SaaS"
    ],
    "subtitle": "Unitech — multi-campus admin dashboard",
    "summary": "A web platform for managing multiple universities — student records, faculty management, admission workflows and institutional analytics.",
    "role": "UIX Designer",
    "platform": "Web",
    "overview": [
      "University management involves deeply hierarchical data. The navigation scales from a single department to an entire university group.",
      "The dashboard turns records, admissions and analytics into something administrators can scan quickly."
    ],
    "problem": "University management involves deeply hierarchical data spread across campuses, departments, faculty and thousands of students. Course materials, grades, schedules, announcements, registration and fee payments often live in separate tools, which slows staff down and confuses students.",
    "solution": "Unitech brings these into one web platform with four goals: an enhanced student experience, streamlined administrative processes, safety and convenience, and academic support. Administrators land on a dashboard that summarises teachers, students, courses and their completion status, with a course overview chart, an assessments breakdown and a table of ongoing courses showing duration, level and teachers. The navigation scales from a single department to a whole university group.",
    "overview": [
      "University management involves deeply hierarchical data. The navigation scales from a single department to an entire university group.",
      "The dashboard turns records, admissions and analytics into something administrators can scan quickly."
    ],
    "metrics": [
      { "value": "3", "label": "AUDIENCES: STUDENTS · FACULTY · ADMIN" },
      { "value": "4", "label": "PRODUCT GOALS" },
      { "value": "1", "label": "PORTAL FOR THE WHOLE CAMPUS" }
    ],
    "highlights": [
      "Scalable information architecture for multi-campus use",
      "At-a-glance KPIs: teachers, students, courses, completed and in-progress",
      "Course overview and assessment completion charts",
      "Ongoing courses table with duration, level and assigned teachers",
      "Leads carousel for new enquiries and quick course creation",
      "Centralised course registration, schedules, announcements and fee payment"
    ],
    "tools": [
      "Figma"
    ]
  },
  "product-transition-ui-for-mobile-application": {
    "category": "UI Motion",
    "tags": [
      "Mobile",
      "Motion",
      "E-commerce"
    ],
    "subtitle": "Shoe app interaction",
    "summary": "A product transition UI for a mobile e-commerce app, focused on smooth animation and micro-interactions.",
    "role": "UIX Designer",
    "platform": "Mobile",
    "problem": "Moving between a product list, product details and checkout often feels abrupt on mobile, and users lose their place. The app also needed a clear structure behind the motion: hosts creating and managing slots, and first-time users registering quickly.",
    "solution": "I mapped the user flow first: a host can create new slots (starting from previously and most booked slots), add basic and payment details, browse all slots with their details and reminders, and manage or extend slot duration. The onboarding asks only for what is needed to register (name, email, phone and address) on a clean, editable account screen. Transitions then connect these views so each screen grows out of the one before it, keeping users oriented.",
    "overview": [
      "Every animation was designed to reinforce the mental model of the product catalogue, guiding users intuitively between views."
    ],
    "metrics": [
      { "value": "4", "label": "HOST FLOWS MAPPED" },
      { "value": "1", "label": "SHORT ONBOARDING FORM" },
      { "value": "3", "label": "STAGES: FLOW · ONBOARDING · MOTION" }
    ],
    "highlights": [
      "Micro-interaction driven engagement",
      "Host user flow: create, add details, list and manage slots",
      "Reuse of previously and most booked slots to speed up creation",
      "Reminders and the option to extend slot duration",
      "Minimal onboarding with an editable account profile",
      "Transitions that keep the product catalogue's mental model intact"
    ],
    "tools": [
      "Figma"
    ]
  },
  "travel-guide-mobile-application": {
    "category": "Mobile App",
    "tags": [
      "Travel",
      "Mobile",
      "Consumer"
    ],
    "subtitle": "Imagery-first discovery for explorers",
    "summary": "An immersive travel guide app that helps explorers discover destinations, plan itineraries and navigate with a minimal interface.",
    "role": "UIX Designer",
    "platform": "iOS + Android",
    "problem": "Travellers on the move, often in a car or walking, want to know about the place around them without stopping to search, read long pages or juggle several apps.",
    "solution": "The user flow runs from onboarding, login and signup into a home screen built around location. From there people can search a place, see nearby places, view demographics and history, and save interests. Each place opens on a map card that can be read or listened to, with auto-navigate to take them there. Full-bleed, imagery-first layouts and gesture-driven navigation keep it usable one-handed.",
    "overview": [
      "Full-bleed, imagery-first layouts, gesture-driven navigation and offline-friendly patterns."
    ],
    "metrics": [
      { "value": "2", "label": "WAYS TO LEARN: READ · LISTEN" },
      { "value": "4", "label": "HOME PATHS: LOCATION · SEARCH · NEARBY · INTERESTS" },
      { "value": "1", "label": "TAP TO AUTO-NAVIGATE" }
    ],
    "highlights": [
      "Imagery-first, gesture-driven mobile UI",
      "Complete user flow from onboarding and login to auto-navigation",
      "Location-aware home with nearby places",
      "Read or listen to information about a place, hands-free friendly",
      "Demographics and background for every searched place",
      "Personal interests that shape what is suggested"
    ],
    "tools": [
      "Figma",
      "Photoshop",
      "Principle"
    ]
  },
  "medicines-reminder-e-pharmacy-appointment-booking": {
    "category": "Healthcare",
    "tags": [
      "Healthcare",
      "Mobile",
      "Accessibility"
    ],
    "subtitle": "Reminders, pharmacy and appointments in one app",
    "summary": "A mobile healthcare app combining medicine reminders, an e-pharmacy marketplace and appointment booking.",
    "role": "UIX Designer",
    "platform": "Mobile",
    "problem": "People managing regular medication, especially older users, juggle pill schedules, pharmacy visits and doctor appointments across different apps and paper notes. Doctors, in turn, need a simple way to manage slots, prescriptions and reminders for their patients.",
    "solution": "The patient home puts the day first: a 'Your plan for today' card with progress, a shortcut to find nearby pharmacies on a map, upcoming appointments and the reminders list, all reachable from a simple bottom navigation and search bar. On the doctor side, a mapped flow covers appointment slots (add, remove, approve or decline), reminder management, the patient list with prescriptions, history, analytics and notes, plus notifications and profile.",
    "overview": [
      "Accessibility was paramount — large touch targets, clear typography and voice-friendly reminder flows for elderly users."
    ],
    "metrics": [
      { "value": "3-IN-1", "label": "REMINDERS · PHARMACY · APPOINTMENTS" },
      { "value": "2", "label": "SIDES: PATIENT · DOCTOR" },
      { "value": "5", "label": "DOCTOR MODULES MAPPED" }
    ],
    "highlights": [
      "Reminders, e-pharmacy and appointment booking in one app",
      "Accessibility-first design for elderly users",
      "Daily plan card showing how many doses are done",
      "Find nearby pharmacies on a map",
      "Doctor flow: slots, reminders, patients, notifications and profile",
      "Prescription management, patient history and analytics for doctors"
    ],
    "tools": [
      "Figma"
    ]
  },
  "rpm-healthcare-mobile-application": {
    "category": "Healthcare",
    "tags": [
      "RPM",
      "Healthcare",
      "Mobile"
    ],
    "summary": "A Remote Patient Monitoring app enabling continuous health data collection and communication between patients and providers.",
    "role": "UIX Designer",
    "platform": "Mobile",
    "overview": [
      "A Remote Patient Monitoring app enabling continuous health data collection and communication between patients and providers."
    ],
    "highlights": [
      "Calm UI for daily health check-ins",
      "Real-time patient health monitoring interface"
    ]
  },
  "parking-space-booking-platform": {
    "category": "Mobile App",
    "tags": [
      "Mobile",
      "Consumer"
    ],
    "subtitle": "Shared, smart, safe spots",
    "summary": "A mobile app for finding shared, safe parking spots."
  },
  "minimal-profile-banner-transition-design-process": {
    "category": "UI Motion",
    "tags": [
      "Motion",
      "UI"
    ],
    "summary": "A minimal profile banner transition, with the design process behind it."
  },
  "expense-tracking-mobile-application": {
    "category": "Mobile App",
    "tags": [
      "Fintech",
      "Mobile"
    ],
    "subtitle": "Track expenses and earn rewards",
    "summary": "An application for tracking expenses and getting rewards.",
    "tools": [
      "Figma"
    ]
  },
  "job-portal-web-ui-design": {
    "category": "Web Design",
    "tags": [
      "Web",
      "UI"
    ],
    "summary": "A web UI design for a job portal."
  },
  "social-media-posts-designs": {
    "category": "Branding & Graphics",
    "tags": [
      "Social media",
      "Graphics"
    ],
    "summary": "A set of social media post designs."
  },
  "cypher-logo-brand-identity": {
    "category": "Branding & Graphics",
    "tags": [
      "Logo",
      "Branding"
    ],
    "summary": "Logo and brand identity design for Cypher."
  },
  "creative-blogging-website-design": {
    "category": "Web Design",
    "tags": [
      "Web",
      "Blog"
    ],
    "summary": "A website design for a creative blog."
  },
  "website-to-provide-travel-guide-and-travel-packages": {
    "category": "Web Design",
    "tags": [
      "Web",
      "Travel"
    ],
    "summary": "A website that provides travel guides and travel packages."
  },
  "minimal-and-clean-menu-for-beauty-salon": {
    "category": "Branding & Graphics",
    "tags": [
      "Menu",
      "Print"
    ],
    "summary": "A minimal and clean menu design for a beauty salon."
  },
  "a-dark-theme-landing-page-for-an-corporate-agency": {
    "category": "Web Design",
    "tags": [
      "Web",
      "Landing page"
    ],
    "summary": "A dark-theme landing page design for a corporate agency."
  },
  "web-ui-transition-designing-full-process": {
    "category": "UI Motion",
    "tags": [
      "Motion",
      "Web"
    ],
    "summary": "A web UI transition design, shown through the full process."
  },
  "website-hero-section-transition": {
    "category": "UI Motion",
    "tags": [
      "Motion",
      "Web"
    ],
    "summary": "A website hero section transition."
  },
  "real-estate-website-design": {
    "category": "Web Design",
    "tags": [
      "Web",
      "Real estate"
    ],
    "summary": "A real estate website design."
  },
  "a-colorful-and-beautiful-dating-mobile-application": {
    "category": "Mobile App",
    "tags": [
      "Mobile App",
      "Consumer",
      "LGBTQ+"
    ],
    "subtitle": "A colourful, inclusive dating experience",
    "summary": "A vibrant dating app with customisable profiles, communities, stories and matching based on what people actually prefer.",
    "role": "Lead UIX Designer",
    "platform": "iOS + Android",
    "overview": [
      "An application that provides a vibrant experience: customise your profile, engage with communities, post stories and meet people who really match your preferences.",
      "It cares about the protection of profiles, verified profiles and healthy communities where people can share their thoughts."
    ],
    "highlights": [
      "Verified profiles and safer communities",
      "Profiles, stories and communities as core modules"
    ]
  },
  "restaurant-website-design": {
    "category": "Web Design",
    "tags": [
      "Web",
      "Restaurant"
    ],
    "summary": "A restaurant website design."
  }
};
