import { storePageSchema, type StorePage } from "../schema";

/**
 * Minimal, valid StorePage objects for tests only. These are in-memory test
 * fixtures; store pages themselves are DB-backed editorial rows and no JSON
 * content files exist at runtime.
 *
 * The Asus-style guide keeps the Admitad `/out?program=36176` mechanism, Milton
 * keeps its public-slug / canonical API-slug alias, and FirstCry keeps the
 * three standalone tool hrefs.
 */
export const guidePage: StorePage = storePageSchema.parse({
  schemaVersion: 1,
  slug: "asus",
  template: "guide",
  status: "published",
  needsReview: false,
  brand: {
    name: "ASUS",
    apiSlug: "asus",
    goSlug: "asus",
    domain: "asus.com",
    websiteUrl: "https://www.asus.com/in/",
  },
  seo: {
    title: "ASUS India Laptop Buying Guide",
    description: "Compare ASUS laptop families by use case, specs and budget.",
    canonical: "/stores/asus",
  },
  hero: {
    eyebrow: "ASUS India · Official eShop",
    title: "ASUS India Laptop Buying Guide",
    lead: "Compare laptop families by real use case and check official ASUS India pages for live pricing.",
    chips: ["ROG", "TUF Gaming", "Zenbook OLED", "Vivobook"],
    cta: {
      label: "Check Live Models & Offers on ASUS India",
      href: "/go/asus?src=asus-india-hero",
      via: "go",
      src: "asus-india-hero",
    },
  },
  highlights: [
    { title: "Compare the exact SKU", body: "Match the model number, CPU, GPU and memory before judging value." },
    { title: "Checkout decides the total", body: "Bank offers and EMI are confirmed on the ASUS India checkout." },
    { title: "Bundles are separate", body: "Adobe trials and warranty upgrades have their own terms." },
  ],
  blocks: [
    {
      type: "dealCards",
      eyebrow: "Official ASUS India listings",
      heading: "ASUS configurations worth comparing",
      intro: "A shortlist of ASUS SKUs to compare on the official site.",
      items: [
        {
          name: "ASUS Vivobook 16 (X1607)",
          model: "X1607AA-MB038WS",
          bestFor: "Students & everyday productivity",
          cta: {
            label: "View Vivobook 16 on ASUS",
            href: "https://www.asus.com/in/laptops/for-home/vivobook/asus-vivobook-16-x1607/",
            via: "admitad-out",
            program: "36176",
            sub: "asus-deal-vivobook-x1607aa-mb038ws",
          },
        },
        {
          name: "ASUS TUF Gaming A15",
          model: "FA506NCQ-IN081WS",
          bestFor: "Value-focused 1080p gaming",
          cta: {
            label: "View TUF Gaming A15 on ASUS",
            href: "https://www.asus.com/in/laptops/for-gaming/tuf-gaming/",
            via: "admitad-out",
            program: "36176",
            sub: "asus-deal-tuf-a15-fa506ncq-in081ws",
          },
        },
      ],
    },
    {
      type: "cta",
      heading: "Adobe Creative Cloud bundle eligibility",
      text: "Check the official ASUS offer page for eligibility and redemption steps.",
      cta: {
        label: "View Adobe Bundle Offer",
        href: "https://www.asus.com/in/content/asus-offers-adobe-creative-cloud/",
        via: "admitad-out",
        program: "36176",
        sub: "asus-adobe-creative-cloud",
      },
    },
    {
      type: "matcher",
      heading: "Find the right ASUS for how you work and play",
      options: [
        {
          id: "gaming",
          label: "Gaming & AAA",
          headline: "ROG & TUF — smoother play for esports and AAA titles",
          cta: {
            label: "View Matching Models on ASUS India",
            href: "/go/asus?src=asus-india-matcher",
            via: "go",
            src: "asus-india-matcher",
          },
        },
        {
          id: "creative",
          label: "Creative & OLED",
          headline: "Zenbook & ProArt — color-accurate screens for creators",
          cta: {
            label: "View Matching Models on ASUS India",
            href: "/go/asus?src=asus-india-matcher",
            via: "go",
            src: "asus-india-matcher",
          },
        },
      ],
    },
  ],
  faqs: [{ question: "Which ASUS laptop family is right for me?", answer: "Choose by workload, then compare the exact SKU." }],
  links: [],
  live: { offers: "ledger" },
  design: {},
  exploreCta: {
    text: "Browse the full ASUS India range and check live availability.",
    cta: { label: "Explore ASUS India", href: "/go/asus?src=store-page-bottom", via: "go", src: "store-page-bottom" },
  },
});

/** Public slug `milton` differs from the canonical backend store slug `milton-in`. */
export const miltonPage: StorePage = storePageSchema.parse({
  schemaVersion: 1,
  slug: "milton",
  template: "guide",
  status: "published",
  needsReview: false,
  brand: {
    name: "Milton",
    apiSlug: "milton-in",
    goSlug: "milton-in",
    domain: "milton.in",
    websiteUrl: "https://www.milton.in/",
  },
  seo: {
    title: "Milton Official Store Guide",
    description: "Explore Milton flasks, electric tiffins and copper bottles.",
    canonical: "/stores/milton",
  },
  hero: {
    eyebrow: "Durza · Daily carry & kitchenware",
    title: "Thermosteel, Electric Tiffins & Everyday Kitchenware",
    lead: "Explore Milton essentials with tracked links to the official store.",
    chips: ["Thermosteel", "Electric tiffins", "Copper bottles"],
    cta: {
      label: "Shop Milton",
      href: "https://www.milton.in/",
      via: "vcommission",
      brand: "milton",
      sub: "store_hub",
    },
  },
  highlights: [
    { title: "Pre-condition first", body: "A hot or cold rinse improves retention before filling." },
    { title: "Plain water in copper", body: "Use copper bottles for room-temperature or cool water." },
  ],
  blocks: [
    {
      type: "lineup",
      eyebrow: "Start with the routine",
      heading: "Four everyday Milton use cases",
      items: [
        {
          title: "24H Vacuum Thermosteel Flasks",
          copy: "Pre-condition a flask before filling for better retention.",
          cta: {
            label: "Shop Thermosteel Flasks",
            href: "https://www.milton.in/collections/thermosteel-flasks",
            via: "vcommission",
            brand: "milton",
            sub: "featured-thermosteel",
          },
        },
        {
          title: "Electric & Insulated Lunch Boxes",
          copy: "Check wattage, heating time and container material before buying.",
          cta: {
            label: "Shop Electric Tiffins",
            href: "https://www.milton.in/collections/electric-lunch-boxes",
            via: "vcommission",
            brand: "milton",
            sub: "featured-tiffin",
          },
        },
      ],
    },
  ],
  faqs: [{ question: "How do I care for a copper bottle?", answer: "Follow the cleaning instructions supplied with the product." }],
  links: [],
  live: { offers: "ledger" },
  design: {},
});

/** FirstCry keeps its three standalone tool hrefs as internal links. */
export const firstcryPage: StorePage = storePageSchema.parse({
  schemaVersion: 1,
  slug: "firstcry",
  template: "guide",
  status: "published",
  needsReview: false,
  brand: {
    name: "FirstCry",
    apiSlug: "firstcry",
    goSlug: "firstcry",
    domain: "firstcry.com",
    websiteUrl: "https://www.firstcry.com/",
  },
  seo: {
    title: "FirstCry Official Store Guide",
    description: "Shop diapers, baby gear and nursery essentials with Durza's tools.",
    canonical: "/stores/firstcry",
  },
  hero: {
    eyebrow: "Durza · Parenting essentials",
    title: "Diapers, Baby Gear & Nursery Essentials",
    lead: "Use Durza's calculators to plan restocks, then verify prices on the official store.",
    chips: ["Diapers & wipes", "Baby gear", "Parent tools"],
    cta: { label: "Shop FirstCry", href: "/go/firstcry?src=store-page", via: "go", src: "store-page" },
  },
  highlights: [{ title: "Plan the size", body: "Start with smaller diaper packs before buying jumbo boxes." }],
  blocks: [
    {
      type: "lineup",
      eyebrow: "Durza Tools for Parents",
      heading: "Plan restocks before you check out",
      items: [
        {
          title: "FirstCry Club Calculator",
          copy: "Estimate whether FirstCry Club pricing makes sense for your spend.",
          cta: { label: "Open tool", href: "/stores/firstcry/club-calculator" },
        },
        {
          title: "Baby Gear Fit & Safety Matrix",
          copy: "Compare stroller and car seat weight, fold and safety details.",
          cta: { label: "Open tool", href: "/stores/firstcry/baby-gear-finder" },
        },
        {
          title: "Diaper Cost Tracker",
          copy: "Compare per-piece diaper costs across pack sizes.",
          cta: { label: "Open tool", href: "/stores/firstcry/diaper-cost-tracker" },
        },
      ],
    },
  ],
  faqs: [{ question: "Which diaper size should I buy first?", answer: "Start small and move up once the fit settles." }],
  links: [],
  live: { offers: "ledger" },
  design: {},
});

export const luxuryPage: StorePage = storePageSchema.parse({
  schemaVersion: 1,
  slug: "aldo-shoes",
  template: "luxury",
  status: "published",
  needsReview: false,
  brand: {
    name: "ALDO India",
    apiSlug: "aldo-new",
    goSlug: "aldo-new",
    domain: "aldoshoes.in",
    websiteUrl: "https://www.aldoshoes.in/",
  },
  seo: {
    title: "ALDO India Official Store Guide",
    description: "Shop ALDO India Pillow Walk heels, loafers and handbags.",
    canonical: "/stores/aldo-shoes",
  },
  hero: {
    eyebrow: "Official Store Guide",
    title: "ALDO India — Pillow Walk Comfort Heels & Loafers",
    lead: "Dual-density Pillow Walk foam for formal shoes and party heels.",
    cta: { label: "Visit Official Store", href: "/go/aldo-new?src=store-page", via: "go", src: "store-page" },
  },
  highlights: [{ title: "Pillow Walk comfort", body: "Cushioned insoles for long festive events." }],
  blocks: [
    {
      type: "matcher",
      eyebrow: "Footwear Matcher",
      heading: "Choose your ALDO edit",
      options: [
        {
          id: "heels",
          label: "Cushioned Party & Wedding Heels",
          name: "Pillow Walk Stilettos, Platforms & Block Heels",
          detail: "Dual-density footbed padding for long events.",
          cta: {
            label: "Shop Pillow Walk Heels",
            href: "/go/aldo-new?src=matcher-pillow-walk-heels",
            via: "go",
            src: "matcher-pillow-walk-heels",
          },
        },
        {
          id: "bags",
          label: "Top-Handle Bags & Wallets",
          name: "Structured Satchels, Evening Clutches & Men's Billfolds",
          cta: {
            label: "Shop Bags & Wallets",
            href: "/go/aldo-new?src=matcher-bags-wallets",
            via: "go",
            src: "matcher-bags-wallets",
          },
        },
      ],
    },
  ],
  faqs: [{ question: "What is ALDO Pillow Walk technology?", answer: "A dual-density foam insole in select styles." }],
  links: [{ label: "Fashion category", href: "/categories/fashion" }],
  linksHeading: "Related collections and guides",
  live: { offers: "ledger" },
  design: { accent: "#9a7b2f" },
  exploreCta: {
    text: "Browse the full ALDO India range and check live availability.",
    cta: { label: "Explore ALDO India", href: "/go/aldo-new?src=store-page-bottom", via: "go", src: "store-page-bottom" },
  },
});

export const showcasePage: StorePage = storePageSchema.parse({
  schemaVersion: 1,
  slug: "adidas",
  template: "showcase",
  status: "published",
  needsReview: false,
  brand: {
    name: "Adidas India",
    apiSlug: "adidas",
    goSlug: "adidas",
    domain: "adidas.co.in",
    websiteUrl: "https://www.adidas.co.in/",
  },
  seo: {
    title: "Adidas India Official Store Guide",
    description: "Shop Adidas running and Originals sneakers plus adiClub perks.",
    canonical: "/stores/adidas",
  },
  hero: {
    eyebrow: "Official Store Guide",
    title: "Adidas India — Performance Running Tech & Originals",
    lead: "From Lightstrike Pro racers to Samba silhouettes.",
    cta: { label: "Visit Official Store", href: "/go/adidas?src=store-page", via: "go", src: "store-page" },
  },
  highlights: [{ title: "adiClub perks", body: "Member drops and early sale access." }],
  blocks: [
    {
      type: "matcher",
      eyebrow: "Sport Matcher",
      heading: "Choose your Adidas use case",
      options: [
        {
          id: "road",
          label: "Daily Road Running",
          name: "Ultraboost & Supernova Cushioning Series",
          cta: { label: "Shop Road Running", href: "/go/adidas?src=matcher-road-running", via: "go", src: "matcher-road-running" },
        },
        {
          id: "street",
          label: "Streetwear & Classic Sneakers",
          name: "Samba OG, Gazelle & Stan Smith Originals",
          cta: { label: "Shop Originals", href: "/go/adidas?src=matcher-streetwear", via: "go", src: "matcher-streetwear" },
        },
      ],
    },
  ],
  faqs: [{ question: "What is adiClub?", answer: "Adidas's free loyalty programme." }],
  links: [{ label: "Fashion category", href: "/categories/fashion" }],
  linksHeading: "Related guides and categories",
  live: { offers: "ledger" },
  design: {},
  exploreCta: {
    text: "Browse the full Adidas India range and check live availability.",
    cta: { label: "Explore Adidas India", href: "/go/adidas?src=store-page-bottom", via: "go", src: "store-page-bottom" },
  },
});

/** Minimal page for a live-offer /go fallback with a distinct brand slug. */
export const igpPage: StorePage = storePageSchema.parse({
  schemaVersion: 1,
  slug: "igp",
  template: "showcase",
  status: "published",
  brand: { name: "IGP", apiSlug: "igp", goSlug: "igp", domain: "igp.com", websiteUrl: "https://www.igp.com/" },
  seo: { title: "IGP Store Guide", description: "Shop IGP gifts through tracked links.", canonical: "/stores/igp" },
  hero: {
    title: "IGP Store Guide",
    cta: { label: "Shop IGP", href: "/go/igp?src=store-page", via: "go", src: "store-page" },
  },
  live: { offers: "ledger" },
  design: {},
});

/** Amazon links are render-time tokens; no resolved Associates URLs are stored. */
export const amazonPage: StorePage = storePageSchema.parse({
  schemaVersion: 1,
  slug: "amazon-in",
  template: "showcase",
  status: "published",
  needsReview: false,
  brand: {
    name: "Amazon India",
    apiSlug: "amazon-in",
    goSlug: "amazon-in",
    domain: "amazon.in",
    websiteUrl: "https://www.amazon.in/",
  },
  seo: {
    title: "Amazon India Official Store Guide",
    description: "Compare Amazon India picks through render-time product tokens.",
    canonical: "/stores/amazon-in",
  },
  hero: {
    title: "Amazon India Official Store Guide",
    lead: "Product links resolve to the current Associates tag at render time.",
    cta: { label: "Shop Amazon", href: "/go/amazon-in?src=store-page", via: "go", src: "store-page" },
  },
  blocks: [
    {
      type: "linkList",
      heading: "Curated picks",
      items: [
        { label: "Pick one", href: "https://link.amazon/B0FS1VB862" },
        { label: "Pick two", href: "https://link.amazon/B0FS1VB863" },
      ],
    },
  ],
  links: [{ label: "Pick three", href: "https://link.amazon/B0FS1VB864" }],
  live: { offers: "none" },
  design: {},
});

export const fixturePages: readonly StorePage[] = [
  guidePage,
  luxuryPage,
  showcasePage,
  miltonPage,
  firstcryPage,
  amazonPage,
];
