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
    "platform": "Web"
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
    "overview": [
      "Mental health apps need exceptional sensitivity in design. Every interaction was designed to feel calm, non-judgmental and clear.",
      "The product bridges clinical behavioural health and day-to-day mental wellness through AI-driven personalisation and gamified engagement."
    ],
    "highlights": [
      "Calm, non-judgmental interaction design",
      "Serves practitioners and patients in one product"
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
    "highlights": [
      "Three core modules: Appointments, RPM, e-Pharmacy",
      "One system serving doctors, patients, caregivers and pharmacists"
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
    "highlights": [
      "Scalable information architecture for multi-campus use"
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
    "overview": [
      "Every animation was designed to reinforce the mental model of the product catalogue, guiding users intuitively between views."
    ],
    "highlights": [
      "Micro-interaction driven engagement"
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
    "overview": [
      "Full-bleed, imagery-first layouts, gesture-driven navigation and offline-friendly patterns."
    ],
    "highlights": [
      "Imagery-first, gesture-driven mobile UI"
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
    "overview": [
      "Accessibility was paramount — large touch targets, clear typography and voice-friendly reminder flows for elderly users."
    ],
    "highlights": [
      "Reminders, e-pharmacy and appointment booking in one app",
      "Accessibility-first design for elderly users"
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
