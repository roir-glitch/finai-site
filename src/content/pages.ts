// Copy for About, Contact and the legal pages, exactly as on the live site.

export const aboutCopy = {
  eyebrow: "About",
  title: "Weaving Intelligence.",
  lead: "FINAI SOLUTIONS LLC was founded with a singular mission: to demystify artificial intelligence and make it accessible to everyone. We believe AI literacy is the most important skill of the 21st century — and it shouldn't require a PhD to attain.",
  values: [
    {
      icon: "target",
      title: "Precision Over Volume",
      text: "Every page is engineered for maximum knowledge transfer. We cut the fluff so you get to mastery faster.",
    },
    {
      icon: "bolt",
      title: "Applied Intelligence",
      text: "Theory without practice is empty. Every concept comes with real-world frameworks you can implement immediately.",
    },
    {
      icon: "people",
      title: "Universal Access",
      text: "From complete beginners to seasoned engineers — our content scales to meet you where you are.",
    },
    {
      icon: "trend",
      title: "Evolving Knowledge",
      text: "AI moves fast. Our library updates continuously so your investment grows more valuable over time.",
    },
  ],
  audience: {
    eyebrow: "Audience",
    title: "Who Is This For?",
    items: [
      { title: "Entrepreneurs & Founders", text: "Integrate AI into your business strategy and operations." },
      { title: "Product Managers", text: "Make informed decisions about AI features and roadmaps." },
      { title: "Creative Professionals", text: "Unlock AI-powered workflows for design, writing, and media." },
      { title: "Students & Researchers", text: "Build a strong foundation in AI theory and application." },
      { title: "IT Teams", text: "Upskill your organization with structured AI training materials." },
      { title: "Anyone Curious About AI", text: "No prerequisites needed — just the desire to understand." },
    ],
  },
  cta: {
    title: "Ready to begin?",
    text: "Explore our complete library and find your path.",
    button: "Browse Products",
  },
} as const;

export const contactCopy = {
  eyebrow: "Contact",
  title: "Let's Connect.",
  lead: "Have a question, need support, or want to discuss enterprise licensing? We're here to help you on your AI mastery journey.",
  emailLabel: "Email",
  addressLabel: "Address",
  fields: { name: "Name", email: "Email", subject: "Subject", message: "Message" },
  submit: "Send Message",
} as const;

export interface LegalSection {
  heading: string;
  paragraphs?: readonly string[];
  list?: readonly string[];
}

export interface LegalPage {
  title: string;
  updated: string;
  intro?: { title: string; text: string };
  sections: readonly LegalSection[];
}

export const termsPage: LegalPage = {
  title: "Terms & Conditions",
  updated: "Last updated: March 2026",
  sections: [
    {
      heading: "1. Agreement to Terms",
      paragraphs: [
        "By accessing and using the FINAI SOLUTIONS LLC website and products, you agree to be bound by these Terms and Conditions. If you do not agree with any part of these terms, you may not access our services.",
      ],
    },
    {
      heading: "2. Company Information",
      paragraphs: [
        "FINAI SOLUTIONS LLC is a limited liability company registered in the Commonwealth of Virginia, United States. Our principal address is 1409 Rock Quarry Rd, Louisa, VA 23093.",
      ],
    },
    {
      heading: "3. Digital Products",
      paragraphs: [
        "All courses and digital materials sold through our platform are digital products delivered electronically. Upon purchase, you receive a personal, non-transferable, non-exclusive license to use the content for personal or internal business purposes.",
      ],
    },
    {
      heading: "4. Intellectual Property",
      paragraphs: [
        "All content, including but not limited to text, graphics, logos, and digital materials, is the property of FINAI SOLUTIONS LLC and is protected by United States copyright law and international treaties. Unauthorized reproduction, distribution, or modification is strictly prohibited.",
      ],
    },
    {
      heading: "5. Payment Terms",
      paragraphs: [
        "All prices are listed in US Dollars (USD). Payment is processed at the time of purchase. We accept major credit cards and other payment methods as displayed at checkout.",
      ],
    },
    {
      heading: "6. Refund Policy",
      paragraphs: [
        "We offer a 180-day, 100% money-back guarantee on all purchases. To request a refund, simply email us at support@finaisolutions.co. See our full Refund Policy for details.",
      ],
    },
    {
      heading: "7. Limitation of Liability",
      paragraphs: [
        "FINAI SOLUTIONS LLC shall not be liable for any indirect, incidental, special, consequential, or punitive damages resulting from your use of our products or services.",
      ],
    },
    {
      heading: "8. Governing Law",
      paragraphs: [
        "These Terms shall be governed by and construed in accordance with the laws of the Commonwealth of Virginia, United States, without regard to its conflict of law provisions.",
      ],
    },
    {
      heading: "9. Contact",
      paragraphs: ["For questions about these Terms, contact us at support@finaisolutions.co."],
    },
  ],
};

export const privacyPage: LegalPage = {
  title: "Privacy Policy",
  updated: "Last updated: March 2026",
  sections: [
    {
      heading: "1. Introduction",
      paragraphs: [
        'FINAI SOLUTIONS LLC ("we," "our," or "us") respects your privacy and is committed to protecting your personal data. This Privacy Policy explains how we collect, use, and safeguard your information in compliance with the Virginia Consumer Data Protection Act (VCDPA) and applicable federal law.',
      ],
    },
    {
      heading: "2. Information We Collect",
      paragraphs: ["We may collect the following types of personal data:"],
      list: [
        "Name and email address (when you make a purchase or contact us)",
        "Payment information (processed securely through third-party payment processors)",
        "Usage data (pages visited, time spent, browser type)",
        "Communication data (messages sent through our contact form)",
      ],
    },
    {
      heading: "3. How We Use Your Data",
      paragraphs: [
        "We use your personal data to: process and fulfill purchases, provide customer support, send important product updates, improve our website and products, and comply with legal obligations.",
      ],
    },
    {
      heading: "4. Your Rights Under VCDPA",
      paragraphs: [
        "As a Virginia resident, you have the right to: access your personal data, correct inaccuracies, delete your personal data, obtain a portable copy, and opt out of data processing for targeted advertising, sale of personal data, or profiling.",
      ],
    },
    {
      heading: "5. Data Security",
      paragraphs: [
        "We implement appropriate technical and organizational security measures to protect your personal data against unauthorized access, alteration, disclosure, or destruction.",
      ],
    },
    {
      heading: "6. Data Retention",
      paragraphs: [
        "We retain your personal data only for as long as necessary to fulfill the purposes for which it was collected and to comply with applicable laws.",
      ],
    },
    {
      heading: "7. Third-Party Services",
      paragraphs: [
        "We may use third-party services for payment processing, analytics, and email delivery. These services have their own privacy policies and data practices.",
      ],
    },
    {
      heading: "8. Contact Us",
      paragraphs: [
        "For privacy-related inquiries or to exercise your VCDPA rights, contact us at support@finaisolutions.co or write to: FINAI SOLUTIONS LLC, 1409 Rock Quarry Rd, Louisa, VA 23093.",
      ],
    },
  ],
};

export const refundPage: LegalPage = {
  title: "Refund Policy",
  updated: "Last updated: March 2026",
  intro: {
    title: "180-Day 100% Ascension Guarantee",
    text: "We believe in our content so deeply that the risk is entirely on us. Not satisfied? Get every penny back.",
  },
  sections: [
    {
      heading: "Our Promise",
      paragraphs: [
        "At FINAI SOLUTIONS LLC, we are confident that our AI education materials will provide exceptional value. That's why we offer one of the most generous refund policies in the industry.",
      ],
    },
    {
      heading: "180-Day Money-Back Guarantee",
      paragraphs: [
        "If for any reason you are not completely satisfied with your purchase, you have 180 days (approximately 6 months) from the date of purchase to request a full refund — 100% of your money back, no questions asked.",
      ],
    },
    {
      heading: "How to Request a Refund",
      paragraphs: [
        "Simply send us an email at support@finaisolutions.co with your order details. That’s it. No forms, no phone calls, no hassle.",
      ],
    },
    {
      heading: "Processing Time",
      paragraphs: [
        "Refunds are processed within 5-10 business days after we receive your request. The refund will be issued to the original payment method used for the purchase.",
      ],
    },
    {
      heading: "Contact",
      paragraphs: ["FINAI SOLUTIONS LLC", "1409 Rock Quarry Rd, Louisa, VA 23093", "support@finaisolutions.co"],
    },
  ],
};
