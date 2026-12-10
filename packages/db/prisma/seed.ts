import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import {
  PrismaClient,
  ServiceTier,
  ExecutionType,
  CollectionType,
  FieldType,
  UserRole,
  UserStatus,
} from "@prisma/client";

function loadEnvFiles() {
  const repoRoot = path.resolve(__dirname, "../../..");
  const candidates = [
    path.join(repoRoot, ".env"),
    path.join(repoRoot, ".env.local"),
    path.join(__dirname, "../.env"),
    path.join(__dirname, "../.env.local"),
    path.join(repoRoot, "apps/api/.env"),
    path.join(repoRoot, "apps/api/.env.local"),
    path.join(repoRoot, "apps/admin/.env"),
    path.join(repoRoot, "apps/admin/.env.local"),
  ];

  for (const envPath of candidates) {
    if (fs.existsSync(envPath)) {
      dotenv.config({ path: envPath, override: true });
    }
  }
}

loadEnvFiles();

const prisma = new PrismaClient();


type SeedField = {
  key: string;
  label: string;
  type: FieldType;
  required: boolean;
  config?: Record<string, unknown>;
};

type SeedCategory = {
  slug: string;
  name: string;
  description: string;
  sortOrder: number;
};

type SeedService = {
  categorySlug: string;
  slug: string;
  name: string;
  shortDescription: string;
  description: string;
  tier: ServiceTier;
  executionType?: ExecutionType;
  collectionType?: CollectionType;
  basePrice?: number | null;
  visitFee?: number | null;
  cancellationFee?: number | null;
  gstEnabled?: boolean;
  gstRate?: number | null;
  isTrending?: boolean;
  trendingPriority?: number;
  seasonTag?: string | null;
  sortOrder?: number;
  fields?: SeedField[];
};

const categories: SeedCategory[] = [
  { slug: "home-cleaning", name: "Home Cleaning", description: "Deep cleaning, bathroom/kitchen cleaning, sofa cleaning, move-in/move-out and festive/post-Holi cleaning.", sortOrder: 1 },
  { slug: "plumbing-services", name: "Plumbing Services", description: "Tap, leakage, bathroom fittings, pipe repair and water tank/motor service.", sortOrder: 2 },
  { slug: "electrical-services", name: "Electrical Services", description: "Wiring, MCB/switchboard, fan/light/geyser/inverter installation and fault repair.", sortOrder: 3 },
  { slug: "ac", name: "AC", description: "Split and window AC servicing, installation, uninstallation, gas top-up and repair.", sortOrder: 4 },
  { slug: "carpenter", name: "Carpenter", description: "Door/window/lock repair, furniture assembly, hinges, channels and woodwork.", sortOrder: 5 },
  { slug: "painting", name: "Painting", description: "Interior/exterior home painting, waterproofing and wall texture/touch-up.", sortOrder: 6 },
  { slug: "pest-control", name: "Pest Control", description: "Cockroach, ant, termite, mosquito and rodent control treatments.", sortOrder: 7 },
  { slug: "gardening", name: "Gardening", description: "Lawn care, plant pruning, terrace/balcony garden setup and maintenance.", sortOrder: 8 },
  { slug: "packers", name: "Packers", description: "Local and shifting packing, loading, unloading and relocation support.", sortOrder: 9 },
  { slug: "laundry", name: "Laundry", description: "Wash & fold, wash & iron, steam press and dry cleaning.", sortOrder: 10 },
  { slug: "beauty", name: "Beauty", description: "Salon at home, bridal & wedding makeup, party makeover and grooming.", sortOrder: 11 },
  { slug: "healthcare", name: "Healthcare", description: "Home nursing, elderly care, physiotherapy and home sample/care coordination.", sortOrder: 12 },
  { slug: "education", name: "Education", description: "Home tuition, academic coaching, exam prep and skill sessions.", sortOrder: 13 },
  { slug: "event", name: "Event", description: "Tent, mandap, stage, shamiana, sound/lighting and event setup.", sortOrder: 14 },
  { slug: "catering", name: "Catering", description: "Wedding catering, house party/function meals, snacks and bhandara catering.", sortOrder: 15 },
  { slug: "photography", name: "Photography", description: "Wedding, pre-wedding, ritual/poojan, birthday and event photography.", sortOrder: 16 },
  { slug: "advertising", name: "Advertising", description: "Banners, pamphlets, local promotions, festive creatives and campaign setup.", sortOrder: 17 },
  { slug: "real-estate", name: "Real Estate", description: "Property inspection, buy/sell/rent assistance and site visit coordination.", sortOrder: 18 },
  { slug: "security", name: "Security", description: "Security guards, event access/bouncer support and safety arrangements.", sortOrder: 19 },
  { slug: "mobile", name: "Mobile", description: "Screen/battery replacement, charging port repair and mobile diagnostics.", sortOrder: 20 },
  { slug: "automotive", name: "Automotive", description: "Car/bike wash & detailing at home, periodic service and breakdown support.", sortOrder: 21 },
  { slug: "pet-care", name: "Pet Care", description: "Pet grooming at home, walking/sitting and pet care coordination.", sortOrder: 22 },
  { slug: "travel", name: "Travel", description: "Local cab, wedding/group transport, outstation taxi and travel planning.", sortOrder: 23 },
  { slug: "legal", name: "Legal", description: "Rental/property agreements, affidavits, documentation and legal consultation.", sortOrder: 24 },
  { slug: "accounting", name: "Accounting", description: "GST filing, bookkeeping, ITR and tax/compliance assistance.", sortOrder: 25 },
  { slug: "domestic-help", name: "Domestic Help", description: "Cook at home, full/part-time maid and household/child care help.", sortOrder: 26 },
  { slug: "solar", name: "Solar", description: "Rooftop solar survey, installation, panel cleaning and maintenance.", sortOrder: 27 },
  { slug: "rental", name: "Rental", description: "Tent/chair/table/utensil/appliance and event equipment rentals.", sortOrder: 28 },
  { slug: "tailoring", name: "Tailoring", description: "Bridal/festive blouse, suit, sherwani/kurta stitching and alterations.", sortOrder: 29 },
  { slug: "water", name: "Water", description: "RO purifier service/installation, water tank cleaning and drinking water supply.", sortOrder: 30 },
  { slug: "construction-labour", name: "Construction Labour", description: "Mason (rajmistri), helper/mazdoor, tile/plaster and civil work labour.", sortOrder: 31 },
  { slug: "religious", name: "Religious", description: "Pandit Ji fixed packages for Hawan, Bhoomi Poojan, Shadi, Mundan and Hindu rituals.", sortOrder: 32 },
  { slug: "daily-needs", name: "Daily Needs", description: "Everyday essentials, pooja/festive samagri and doorstep utility deliveries.", sortOrder: 33 },
];

const dateField: SeedField = {
  key: "preferred_date",
  label: "Preferred Date",
  type: FieldType.DATE,
  required: true,
};

const optionalDateField: SeedField = {
  key: "preferred_date",
  label: "Preferred Date",
  type: FieldType.DATE,
  required: false,
};

const services: SeedService[] = [
  // ================= HOME CLEANING =================
  {
    categorySlug: "home-cleaning",
    slug: "full-home-deep-cleaning",
    name: "Full Home Deep Cleaning",
    shortDescription: "Complete floor, kitchen, bathroom, fan, switch & wall dusting.",
    description: "End-to-end deep cleaning for apartments and houses before festivals, guests, or move-ins.",
    tier: ServiceTier.TIER1,
    executionType: ExecutionType.IN_HOUSE,
    collectionType: CollectionType.COMPANY_COLLECTS,
    basePrice: 2499,
    gstEnabled: true,
    gstRate: 18,
    isTrending: true,
    trendingPriority: 96,
    seasonTag: "DIWALI",
    sortOrder: 1,
    fields: [
      { key: "bhk_size", label: "Home Size", type: FieldType.DROPDOWN, required: true, config: { options: ["1 BHK", "2 BHK", "3 BHK", "4+ BHK / Bungalow"] } },
      { key: "furnished_state", label: "Furnishing Status", type: FieldType.DROPDOWN, required: true, config: { options: ["Furnished / Occupied", "Semi-Furnished", "Vacant / Move-in"] } },
      dateField,
    ],
  },
  {
    categorySlug: "home-cleaning",
    slug: "bathroom-and-kitchen-deep-cleaning",
    name: "Bathroom & Kitchen Deep Cleaning",
    shortDescription: "Grease removal, chimney/hob cleaning, tile descaling & drain sanitization.",
    description: "Focused deep cleaning for high-use kitchen and bathroom areas.",
    tier: ServiceTier.TIER1,
    executionType: ExecutionType.IN_HOUSE,
    collectionType: CollectionType.COMPANY_COLLECTS,
    basePrice: 1199,
    gstEnabled: true,
    gstRate: 18,
    isTrending: true,
    trendingPriority: 87,
    seasonTag: "DIWALI",
    sortOrder: 2,
    fields: [
      { key: "areas_count", label: "Select Areas", type: FieldType.DROPDOWN, required: true, config: { options: ["Kitchen Only", "1 Bathroom", "2 Bathrooms", "Kitchen + 1 Bathroom", "Kitchen + 2 Bathrooms"] } },
      dateField,
    ],
  },
  {
    categorySlug: "home-cleaning",
    slug: "sofa-cleaning",
    name: "Sofa Cleaning",
    shortDescription: "Deep shampoo, vacuum & stain removal for sofas at home.",
    description: "Fixed-price home sofa cleaning for fabric, velvet, and leatherette sofas.",
    tier: ServiceTier.TIER1,
    executionType: ExecutionType.IN_HOUSE,
    collectionType: CollectionType.COMPANY_COLLECTS,
    basePrice: 799,
    gstEnabled: true,
    gstRate: 18,
    sortOrder: 3,
    fields: [
      { key: "sofa_type", label: "Sofa Type", type: FieldType.DROPDOWN, required: true, config: { options: ["Single Seat", "Double Seat", "3+1", "3+2", "L Shape", "Other"] } },
      optionalDateField,
    ],
  },
  {
    categorySlug: "home-cleaning",
    slug: "post-holi-deep-cleaning",
    name: "Post-Holi & Festive Deep Cleaning",
    shortDescription: "Gulal/color stain wash, floor scrubbing, doors & courtyard cleanup.",
    description: "Specialized cleaning after Holi or festive gatherings for homes and event spaces.",
    tier: ServiceTier.TIER1,
    executionType: ExecutionType.IN_HOUSE,
    collectionType: CollectionType.COMPANY_COLLECTS,
    basePrice: 1499,
    gstEnabled: true,
    gstRate: 18,
    isTrending: true,
    trendingPriority: 92,
    seasonTag: "HOLI",
    sortOrder: 4,
    fields: [
      { key: "area_type", label: "Area Type", type: FieldType.DROPDOWN, required: true, config: { options: ["Living + Dining", "Full Flat / House", "Courtyard / Terrace", "Function Hall"] } },
      dateField,
    ],
  },

  // ================= PLUMBING SERVICES =================
  {
    categorySlug: "plumbing-services",
    slug: "plumbing-repair-and-fitting",
    name: "Plumbing Repair, Leakage & Fittings",
    shortDescription: "Tap, mixer, valve, pipe leakage, washbasin & WC fitting repair.",
    description: "Plumbing visit & diagnosis with transparent estimate for replacements and fittings.",
    tier: ServiceTier.TIER1,
    executionType: ExecutionType.IN_HOUSE,
    collectionType: CollectionType.COMPANY_COLLECTS,
    visitFee: 199,
    cancellationFee: 99,
    gstEnabled: true,
    gstRate: 18,
    sortOrder: 1,
    fields: [
      { key: "problem_type", label: "Problem Type", type: FieldType.DROPDOWN, required: true, config: { options: ["Tap", "Water Leakage", "Bathroom Fitting", "Pipe", "Drainage", "Other"] } },
      { key: "problem_description", label: "Problem Description", type: FieldType.TEXTAREA, required: true },
      optionalDateField,
    ],
  },
  {
    categorySlug: "plumbing-services",
    slug: "water-tank-and-pump-service",
    name: "Overhead Tank Cleaning & Motor Check",
    shortDescription: "Hygienic overhead tank cleaning, float valve & water pump check.",
    description: "Scheduled overhead tank cleaning and pump/pressure line check.",
    tier: ServiceTier.TIER2,
    executionType: ExecutionType.IN_HOUSE,
    collectionType: CollectionType.COMPANY_COLLECTS,
    basePrice: 899,
    gstEnabled: true,
    gstRate: 18,
    sortOrder: 2,
    fields: [
      { key: "tank_capacity", label: "Tank Capacity", type: FieldType.DROPDOWN, required: true, config: { options: ["500 Liters", "1000 Liters", "1500–2000 Liters", "Multiple Tanks"] } },
      dateField,
    ],
  },

  // ================= ELECTRICAL SERVICES =================
  {
    categorySlug: "electrical-services",
    slug: "electrical-repair-and-installation",
    name: "Electrical Repair, Wiring & Switchboard",
    shortDescription: "Fan, light, switchboard, MCB, short-circuit & wiring fault fix.",
    description: "Electrical diagnosis, appliance installation, and wiring safety checks.",
    tier: ServiceTier.TIER1,
    executionType: ExecutionType.IN_HOUSE,
    collectionType: CollectionType.COMPANY_COLLECTS,
    visitFee: 199,
    cancellationFee: 99,
    gstEnabled: true,
    gstRate: 18,
    sortOrder: 1,
    fields: [
      { key: "problem_type", label: "Problem Type", type: FieldType.DROPDOWN, required: true, config: { options: ["Fan", "Light", "Wiring", "Switchboard / MCB", "Appliance", "Other"] } },
      { key: "problem_description", label: "Problem Description", type: FieldType.TEXTAREA, required: true },
      optionalDateField,
    ],
  },
  {
    categorySlug: "electrical-services",
    slug: "festive-lighting-and-inverter-setup",
    name: "Festive / Wedding Lighting & Inverter Setup",
    shortDescription: "Decorative string lights, load balancing, geyser & inverter wiring.",
    description: "Safe lighting and power backup/inverter installation for homes and functions.",
    tier: ServiceTier.TIER2,
    executionType: ExecutionType.IN_HOUSE,
    collectionType: CollectionType.COMPANY_COLLECTS,
    basePrice: 699,
    gstEnabled: true,
    gstRate: 18,
    isTrending: true,
    trendingPriority: 89,
    seasonTag: "DIWALI",
    sortOrder: 2,
    fields: [
      { key: "setup_type", label: "Requirement", type: FieldType.DROPDOWN, required: true, config: { options: ["Festive / Event Lighting", "Inverter & Battery Setup", "Geyser / Heavy Appliance Point"] } },
      dateField,
    ],
  },

  // ================= AC =================
  {
    categorySlug: "ac",
    slug: "ac-jet-service",
    name: "AC Jet-Pump Servicing",
    shortDescription: "Deep indoor/outdoor coil, filter & drain wash for Split & Window AC.",
    description: "Fixed-price AC jet service to improve cooling efficiency and airflow.",
    tier: ServiceTier.TIER1,
    executionType: ExecutionType.IN_HOUSE,
    collectionType: CollectionType.COMPANY_COLLECTS,
    basePrice: 599,
    gstEnabled: true,
    gstRate: 18,
    sortOrder: 1,
    fields: [
      { key: "ac_type", label: "AC Type", type: FieldType.DROPDOWN, required: true, config: { options: ["Split AC", "Window AC", "Both Split & Window"] } },
      { key: "ac_count", label: "Number of Units", type: FieldType.NUMBER, required: true, config: { min: 1 } },
      dateField,
    ],
  },
  {
    categorySlug: "ac",
    slug: "ac-installation-and-repair",
    name: "AC Installation, Uninstallation & Gas Repair",
    shortDescription: "Mounting, shifting, leak check, gas top-up & cooling fault repair.",
    description: "AC installation/uninstallation and diagnostic repair with upfront estimate.",
    tier: ServiceTier.TIER2,
    executionType: ExecutionType.IN_HOUSE,
    collectionType: CollectionType.COMPANY_COLLECTS,
    visitFee: 249,
    gstEnabled: true,
    gstRate: 18,
    sortOrder: 2,
    fields: [
      { key: "work_needed", label: "Work Needed", type: FieldType.DROPDOWN, required: true, config: { options: ["Installation", "Uninstallation", "Not Cooling / Gas Check", "Noise / Water Leak / PCB"] } },
      { key: "problem_description", label: "Notes", type: FieldType.TEXTAREA, required: false },
    ],
  },

  // ================= CARPENTER =================
  {
    categorySlug: "carpenter",
    slug: "carpenter-repair-and-fittings",
    name: "Carpentry Repair, Doors, Locks & Assembly",
    shortDescription: "Door/window alignment, lock/handle, drawer channel & bed/table assembly.",
    description: "Woodwork repair, hardware fitting replacement, and furniture assembly.",
    tier: ServiceTier.TIER1,
    executionType: ExecutionType.IN_HOUSE,
    collectionType: CollectionType.COMPANY_COLLECTS,
    visitFee: 199,
    gstEnabled: true,
    gstRate: 18,
    sortOrder: 1,
    fields: [
      { key: "work_type", label: "Work Type", type: FieldType.DROPDOWN, required: true, config: { options: ["Door / Window / Lock", "Hinges / Drawer Channel", "Furniture Assembly", "Cupboard / Shelf Repair", "Other"] } },
      { key: "details", label: "Details", type: FieldType.TEXTAREA, required: true },
    ],
  },

  // ================= PAINTING =================
  {
    categorySlug: "painting",
    slug: "home-painting",
    name: "Interior & Exterior Home Painting",
    shortDescription: "Full home/room painting, putty/touch-up & site measurement quote.",
    description: "Home painting consultation, wall inspection, shade planning, and itemized estimate.",
    tier: ServiceTier.TIER2,
    executionType: ExecutionType.MIXED,
    collectionType: CollectionType.COMPANY_COLLECTS,
    gstEnabled: true,
    gstRate: 18,
    isTrending: true,
    trendingPriority: 85,
    seasonTag: "DIWALI",
    sortOrder: 1,
    fields: [
      { key: "property_type", label: "Property Type", type: FieldType.DROPDOWN, required: true, config: { options: ["Flat", "House", "Shop", "Office", "Other"] } },
      { key: "approx_area", label: "Approx Area (sq ft)", type: FieldType.NUMBER, required: true, config: { min: 1 } },
      { key: "rooms", label: "Number of Rooms", type: FieldType.NUMBER, required: false, config: { min: 0 } },
      { key: "wall_condition", label: "Current Wall Condition", type: FieldType.DROPDOWN, required: true, config: { options: ["Good", "Average", "Bad", "Not Sure"] } },
      { key: "preferred_visit_date", label: "Preferred Site Visit Date", type: FieldType.DATE, required: false },
    ],
  },

  // ================= PEST CONTROL =================
  {
    categorySlug: "pest-control",
    slug: "cockroach-and-general-pest-control",
    name: "Cockroach, Ant & General Home Pest Control",
    shortDescription: "Gel/spray treatment for kitchen, washrooms & living areas.",
    description: "Targeted household pest treatment with clear safety guidance.",
    tier: ServiceTier.TIER1,
    executionType: ExecutionType.IN_HOUSE,
    collectionType: CollectionType.COMPANY_COLLECTS,
    basePrice: 999,
    gstEnabled: true,
    gstRate: 18,
    sortOrder: 1,
    fields: [
      { key: "home_size", label: "Home Size", type: FieldType.DROPDOWN, required: true, config: { options: ["1 BHK", "2 BHK", "3 BHK", "4+ BHK / House"] } },
      dateField,
    ],
  },
  {
    categorySlug: "pest-control",
    slug: "termite-and-wood-borer-treatment",
    name: "Anti-Termite & Wood Treatment",
    shortDescription: "Inspection & treatment for wood frames, furniture & premises.",
    description: "Termite control assessment and treatment plan.",
    tier: ServiceTier.TIER2,
    executionType: ExecutionType.IN_HOUSE,
    collectionType: CollectionType.COMPANY_COLLECTS,
    visitFee: 249,
    gstEnabled: true,
    gstRate: 18,
    sortOrder: 2,
    fields: [
      { key: "affected_area", label: "Affected Area", type: FieldType.DROPDOWN, required: true, config: { options: ["Furniture / Doors", "Walls / Flooring", "Full House / Plot"] } },
      { key: "details", label: "Details", type: FieldType.TEXTAREA, required: false },
    ],
  },

  // ================= GARDENING =================
  {
    categorySlug: "gardening",
    slug: "garden-maintenance-and-setup",
    name: "Gardening, Trimming & Balcony/Lawn Care",
    shortDescription: "Grass trimming, pruning, soil/manure care & planter setup.",
    description: "Scheduled garden care and balcony/terrace green setup.",
    tier: ServiceTier.TIER2,
    executionType: ExecutionType.IN_HOUSE,
    collectionType: CollectionType.COMPANY_COLLECTS,
    basePrice: 699,
    gstEnabled: false,
    sortOrder: 1,
    fields: [
      { key: "space_type", label: "Space Type", type: FieldType.DROPDOWN, required: true, config: { options: ["Lawn / Yard", "Balcony / Terrace", "Full Garden"] } },
      dateField,
    ],
  },

  // ================= PACKERS =================
  {
    categorySlug: "packers",
    slug: "local-packers-and-movers",
    name: "Local Packers, Loading & Shifting",
    shortDescription: "Safe household/office packing, transport & shifting estimate.",
    description: "Local shifting support with clear estimate before move day.",
    tier: ServiceTier.TIER2,
    executionType: ExecutionType.MIXED,
    collectionType: CollectionType.COMPANY_COLLECTS,
    gstEnabled: true,
    gstRate: 18,
    sortOrder: 1,
    fields: [
      { key: "shifting_size", label: "Shifting Size", type: FieldType.DROPDOWN, required: true, config: { options: ["Few Items / Room", "1 BHK", "2 BHK", "3+ BHK / Office"] } },
      { key: "route", label: "Pickup & Drop Locality", type: FieldType.TEXT, required: true },
      dateField,
    ],
  },

  // ================= LAUNDRY =================
  {
    categorySlug: "laundry",
    slug: "laundry-and-steam-press",
    name: "Laundry, Steam Press & Dry Clean",
    shortDescription: "Wash & fold, steam iron & ethnic/festive dry cleaning.",
    description: "Convenient pickup and delivery laundry and steam pressing.",
    tier: ServiceTier.TIER1,
    executionType: ExecutionType.IN_HOUSE,
    collectionType: CollectionType.COMPANY_COLLECTS,
    basePrice: 299,
    gstEnabled: true,
    gstRate: 18,
    sortOrder: 1,
    fields: [
      { key: "service_mode", label: "Service Mode", type: FieldType.DROPDOWN, required: true, config: { options: ["Wash & Fold", "Wash & Steam Iron", "Dry Cleaning"] } },
      { key: "approx_items", label: "Approx Garments", type: FieldType.NUMBER, required: false, config: { min: 1 } },
    ],
  },

  // ================= BEAUTY =================
  {
    categorySlug: "beauty",
    slug: "salon-and-bridal-makeup-at-home",
    name: "Salon, Party & Bridal Makeup at Home",
    shortDescription: "Facial, cleanup, grooming, party look & wedding bridal packages.",
    description: "At-home beauty care and wedding/event makeup bookings.",
    tier: ServiceTier.TIER2,
    executionType: ExecutionType.VENDOR,
    collectionType: CollectionType.COMPANY_COLLECTS,
    basePrice: 1299,
    gstEnabled: true,
    gstRate: 18,
    isTrending: true,
    trendingPriority: 93,
    seasonTag: "WEDDING",
    sortOrder: 1,
    fields: [
      { key: "package_type", label: "Service / Package", type: FieldType.DROPDOWN, required: true, config: { options: ["Home Salon / Facial", "Party / Function Makeup", "Bridal / Wedding Makeup", "Family Grooming"] } },
      dateField,
    ],
  },

  // ================= HEALTHCARE =================
  {
    categorySlug: "healthcare",
    slug: "home-nursing-and-elder-care",
    name: "Home Nursing, Attendant & Physiotherapy",
    shortDescription: "Patient/elder attendant, home nursing & physiotherapy visits.",
    description: "Scheduled home care and recovery support.",
    tier: ServiceTier.TIER2,
    executionType: ExecutionType.MIXED,
    collectionType: CollectionType.COMPANY_COLLECTS,
    gstEnabled: false,
    sortOrder: 1,
    fields: [
      { key: "care_type", label: "Care Type", type: FieldType.DROPDOWN, required: true, config: { options: ["Elder / Patient Attendant", "Home Nursing", "Physiotherapy", "Other"] } },
      { key: "schedule_type", label: "Duration", type: FieldType.DROPDOWN, required: true, config: { options: ["Single Visit", "Daily Shifts", "Weekly / Monthly"] } },
    ],
  },

  // ================= EDUCATION =================
  {
    categorySlug: "education",
    slug: "home-tuition-and-coaching",
    name: "Home Tuition & Subject Coaching",
    shortDescription: "School subjects, board prep, spoken/computer & skill guidance.",
    description: "Personalized home tutoring and study support.",
    tier: ServiceTier.TIER3,
    executionType: ExecutionType.MIXED,
    collectionType: CollectionType.COMPANY_COLLECTS,
    gstEnabled: false,
    sortOrder: 1,
    fields: [
      { key: "class_level", label: "Class / Level", type: FieldType.TEXT, required: true },
      { key: "subjects", label: "Subjects / Topics", type: FieldType.TEXT, required: true },
    ],
  },

  // ================= EVENT =================
  {
    categorySlug: "event",
    slug: "event-mandap-tent-and-decoration",
    name: "Event Setup, Mandap, Tent & Decoration",
    shortDescription: "Wedding tent, mandap, stage, floral/festive decor & lighting.",
    description: "Complete event and decoration planning for weddings, festivals, and family functions.",
    tier: ServiceTier.TIER3,
    executionType: ExecutionType.VENDOR,
    collectionType: CollectionType.COMPANY_COLLECTS,
    gstEnabled: true,
    gstRate: 18,
    isTrending: true,
    trendingPriority: 99,
    seasonTag: "WEDDING",
    sortOrder: 1,
    fields: [
      { key: "event_type", label: "Occasion", type: FieldType.DROPDOWN, required: true, config: { options: ["Wedding / Reception", "Haldi / Mehendi / Engagement", "Diwali / Festive Decor", "Birthday / Pooja / Anniversary"] } },
      { key: "guests", label: "Approx Guests", type: FieldType.NUMBER, required: true, config: { min: 10 } },
      dateField,
    ],
  },

  // ================= CATERING =================
  {
    categorySlug: "catering",
    slug: "wedding-and-event-catering",
    name: "Wedding, Party & Bhandara Catering",
    shortDescription: "Custom menus for weddings, family events, snacks & bhandara.",
    description: "Catering packages for weddings, celebrations, and religious gatherings.",
    tier: ServiceTier.TIER3,
    executionType: ExecutionType.VENDOR,
    collectionType: CollectionType.COMPANY_COLLECTS,
    gstEnabled: true,
    gstRate: 5,
    isTrending: true,
    trendingPriority: 98,
    seasonTag: "WEDDING",
    sortOrder: 1,
    fields: [
      { key: "catering_type", label: "Event Type", type: FieldType.DROPDOWN, required: true, config: { options: ["Wedding / Reception", "House Party / Function", "Bhandara / Prasad", "Holi / Festive Refreshments"] } },
      { key: "guest_count", label: "Approx Guests", type: FieldType.NUMBER, required: true, config: { min: 10 } },
      dateField,
    ],
  },

  // ================= PHOTOGRAPHY =================
  {
    categorySlug: "photography",
    slug: "wedding-and-event-photography",
    name: "Wedding, Ritual & Event Photography",
    shortDescription: "Traditional & candid photo/video coverage for weddings & functions.",
    description: "Photography and videography bookings for weddings, rituals, and family events.",
    tier: ServiceTier.TIER3,
    executionType: ExecutionType.VENDOR,
    collectionType: CollectionType.COMPANY_COLLECTS,
    gstEnabled: true,
    gstRate: 18,
    isTrending: true,
    trendingPriority: 91,
    seasonTag: "WEDDING",
    sortOrder: 1,
    fields: [
      { key: "shoot_type", label: "Occasion", type: FieldType.DROPDOWN, required: true, config: { options: ["Wedding / Pre-Wedding", "Haldi / Engagement / Sangeet", "Poojan / Mundan / Griha Pravesh", "Birthday / Family Event"] } },
      dateField,
    ],
  },

  // ================= ADVERTISING =================
  {
    categorySlug: "advertising",
    slug: "local-promotions-and-print-ads",
    name: "Local Promotions, Banners & Campaign Setup",
    shortDescription: "Banners, pamphlets, festive ads & local brand outreach.",
    description: "Local advertising, print/design setup, and promotional campaign support.",
    tier: ServiceTier.TIER3,
    executionType: ExecutionType.VENDOR,
    collectionType: CollectionType.COMPANY_COLLECTS,
    gstEnabled: true,
    gstRate: 18,
    sortOrder: 1,
    fields: [
      { key: "campaign_details", label: "Promotion Requirement", type: FieldType.TEXTAREA, required: true },
      optionalDateField,
    ],
  },

  // ================= REAL ESTATE =================
  {
    categorySlug: "real-estate",
    slug: "property-advisory-and-site-visit",
    name: "Property Buy / Sell / Rent & Site Visit",
    shortDescription: "Property visit coordination, inspection & buy/sell/rent support.",
    description: "Real estate assistance and guided site visits.",
    tier: ServiceTier.TIER3,
    executionType: ExecutionType.MIXED,
    collectionType: CollectionType.COMPANY_COLLECTS,
    gstEnabled: true,
    gstRate: 18,
    sortOrder: 1,
    fields: [
      { key: "property_goal", label: "Requirement", type: FieldType.DROPDOWN, required: true, config: { options: ["Buy Property", "Sell Property", "Rent / Lease", "Site Inspection"] } },
      { key: "locality", label: "Area / Locality", type: FieldType.TEXT, required: true },
    ],
  },

  // ================= SECURITY =================
  {
    categorySlug: "security",
    slug: "security-guard-and-event-safety",
    name: "Security Guard & Event Safety Support",
    shortDescription: "Residential/site guards & event entry/safety arrangements.",
    description: "Security personnel and event safety support.",
    tier: ServiceTier.TIER3,
    executionType: ExecutionType.VENDOR,
    collectionType: CollectionType.COMPANY_COLLECTS,
    gstEnabled: true,
    gstRate: 18,
    sortOrder: 1,
    fields: [
      { key: "security_type", label: "Requirement", type: FieldType.DROPDOWN, required: true, config: { options: ["Home / Plot Guard", "Wedding / Event Security", "Commercial / Site Guard"] } },
      dateField,
    ],
  },

  // ================= MOBILE =================
  {
    categorySlug: "mobile",
    slug: "mobile-screen-battery-and-port-repair",
    name: "Mobile Screen, Battery & Charging Repair",
    shortDescription: "Display, battery, charging port, mic/speaker & software support.",
    description: "Smartphone repair and diagnostic service.",
    tier: ServiceTier.TIER1,
    executionType: ExecutionType.IN_HOUSE,
    collectionType: CollectionType.COMPANY_COLLECTS,
    visitFee: 99,
    gstEnabled: true,
    gstRate: 18,
    sortOrder: 1,
    fields: [
      { key: "brand_model", label: "Phone Brand & Model", type: FieldType.TEXT, required: true },
      { key: "issue", label: "Issue", type: FieldType.DROPDOWN, required: true, config: { options: ["Screen / Display", "Battery", "Charging Port", "Speaker / Mic", "Software / Other"] } },
    ],
  },

  // ================= AUTOMOTIVE =================
  {
    categorySlug: "automotive",
    slug: "car-and-bike-wash-at-home",
    name: "Car & Bike Wash / Detailing at Home",
    shortDescription: "Doorstep exterior/interior wash, foam clean & polish.",
    description: "At-home car and two-wheeler cleaning and care.",
    tier: ServiceTier.TIER1,
    executionType: ExecutionType.IN_HOUSE,
    collectionType: CollectionType.COMPANY_COLLECTS,
    basePrice: 499,
    gstEnabled: true,
    gstRate: 18,
    sortOrder: 1,
    fields: [
      { key: "vehicle_type", label: "Vehicle Type", type: FieldType.DROPDOWN, required: true, config: { options: ["Car (Hatchback / Sedan)", "SUV", "Bike / Scooter"] } },
      dateField,
    ],
  },

  // ================= PET CARE =================
  {
    categorySlug: "pet-care",
    slug: "pet-grooming-at-home",
    name: "Pet Grooming & Care at Home",
    shortDescription: "Bath, coat trim, nail care & home pet care support.",
    description: "At-home grooming and care for pets.",
    tier: ServiceTier.TIER2,
    executionType: ExecutionType.VENDOR,
    collectionType: CollectionType.COMPANY_COLLECTS,
    basePrice: 899,
    gstEnabled: true,
    gstRate: 18,
    sortOrder: 1,
    fields: [
      { key: "pet_info", label: "Pet Type & Breed", type: FieldType.TEXT, required: true },
      dateField,
    ],
  },

  // ================= TRAVEL =================
  {
    categorySlug: "travel",
    slug: "local-cab-and-wedding-transport",
    name: "Local Cab, Wedding & Outstation Travel",
    shortDescription: "Cars, group vehicles & guest transport for trips & weddings.",
    description: "Local, outstation, and event/wedding travel booking support.",
    tier: ServiceTier.TIER3,
    executionType: ExecutionType.VENDOR,
    collectionType: CollectionType.COMPANY_COLLECTS,
    gstEnabled: true,
    gstRate: 5,
    sortOrder: 1,
    fields: [
      { key: "trip_type", label: "Trip Type", type: FieldType.DROPDOWN, required: true, config: { options: ["Local Cab", "Outstation Trip", "Wedding / Group Transport"] } },
      dateField,
    ],
  },

  // ================= LEGAL =================
  {
    categorySlug: "legal",
    slug: "legal-drafting-and-consultation",
    name: "Legal Agreements, Affidavits & Consultation",
    shortDescription: "Rent/property agreements, affidavits & legal guidance.",
    description: "Legal documentation and consultation coordination.",
    tier: ServiceTier.TIER3,
    executionType: ExecutionType.VENDOR,
    collectionType: CollectionType.COMPANY_COLLECTS,
    gstEnabled: true,
    gstRate: 18,
    sortOrder: 1,
    fields: [
      { key: "legal_need", label: "Legal Requirement", type: FieldType.TEXTAREA, required: true },
    ],
  },

  // ================= ACCOUNTING =================
  {
    categorySlug: "accounting",
    slug: "gst-itr-and-bookkeeping-support",
    name: "GST Filing, ITR & Bookkeeping Support",
    shortDescription: "GST returns, accounting, tax filing & compliance assistance.",
    description: "Accounting and tax support for individuals and local businesses.",
    tier: ServiceTier.TIER3,
    executionType: ExecutionType.VENDOR,
    collectionType: CollectionType.COMPANY_COLLECTS,
    gstEnabled: true,
    gstRate: 18,
    sortOrder: 1,
    fields: [
      { key: "accounting_need", label: "Service Needed", type: FieldType.DROPDOWN, required: true, config: { options: ["GST Filing / Registration", "ITR Filing", "Bookkeeping / Accounts", "Other"] } },
    ],
  },

  // ================= DOMESTIC HELP =================
  {
    categorySlug: "domestic-help",
    slug: "cook-and-domestic-help",
    name: "Home Cook & Domestic Help",
    shortDescription: "Daily/meal cook, household help & family care support.",
    description: "Domestic help booking based on schedule and household duties.",
    tier: ServiceTier.TIER2,
    executionType: ExecutionType.MIXED,
    collectionType: CollectionType.COMPANY_COLLECTS,
    gstEnabled: false,
    sortOrder: 1,
    fields: [
      { key: "role_needed", label: "Requirement", type: FieldType.DROPDOWN, required: true, config: { options: ["Home Cook", "Household / Utensil Help", "Elder / Child Support", "Full-time Help"] } },
      { key: "timing", label: "Preferred Timing", type: FieldType.TEXT, required: true },
    ],
  },

  // ================= SOLAR =================
  {
    categorySlug: "solar",
    slug: "rooftop-solar-survey-and-cleaning",
    name: "Rooftop Solar Survey, Setup & Panel Cleaning",
    shortDescription: "Site survey, rooftop solar installation & panel cleaning.",
    description: "Solar installation planning and periodic panel maintenance.",
    tier: ServiceTier.TIER3,
    executionType: ExecutionType.MIXED,
    collectionType: CollectionType.COMPANY_COLLECTS,
    gstEnabled: true,
    gstRate: 18,
    sortOrder: 1,
    fields: [
      { key: "solar_need", label: "Requirement", type: FieldType.DROPDOWN, required: true, config: { options: ["New Rooftop Solar Setup", "Solar Panel Cleaning", "Solar Maintenance"] } },
      dateField,
    ],
  },

  // ================= RENTAL =================
  {
    categorySlug: "rental",
    slug: "event-and-function-rentals",
    name: "Tent, Chair, Table, Utensil & Function Rentals",
    shortDescription: "Event/family function seating, utensils, shamiana & rentals.",
    description: "Rental packages for weddings, poojan, and family gatherings.",
    tier: ServiceTier.TIER2,
    executionType: ExecutionType.VENDOR,
    collectionType: CollectionType.VENDOR_COLLECTS,
    gstEnabled: true,
    gstRate: 18,
    isTrending: true,
    trendingPriority: 88,
    seasonTag: "WEDDING",
    sortOrder: 1,
    fields: [
      { key: "rental_items", label: "Items Required", type: FieldType.TEXTAREA, required: true },
      dateField,
    ],
  },

  // ================= TAILORING =================
  {
    categorySlug: "tailoring",
    slug: "tailoring-and-festive-stitching",
    name: "Blouse, Suit, Kurta & Festive Stitching",
    shortDescription: "Custom stitching, fittings & wedding/festive alterations.",
    description: "Tailoring and alteration service for daily and ceremonial wear.",
    tier: ServiceTier.TIER2,
    executionType: ExecutionType.VENDOR,
    collectionType: CollectionType.COMPANY_COLLECTS,
    basePrice: 599,
    gstEnabled: true,
    gstRate: 5,
    isTrending: true,
    trendingPriority: 84,
    seasonTag: "WEDDING",
    sortOrder: 1,
    fields: [
      { key: "garment_type", label: "Garment Type", type: FieldType.DROPDOWN, required: true, config: { options: ["Blouse", "Suit / Salwar", "Kurta / Ethnic Wear", "Alteration"] } },
      dateField,
    ],
  },

  // ================= WATER =================
  {
    categorySlug: "water",
    slug: "ro-service-and-water-supply",
    name: "RO Purifier Service, Installation & Water Supply",
    shortDescription: "RO filter/membrane service, installation & clean water supply.",
    description: "RO servicing, repair, and drinking/utility water support.",
    tier: ServiceTier.TIER1,
    executionType: ExecutionType.IN_HOUSE,
    collectionType: CollectionType.COMPANY_COLLECTS,
    basePrice: 449,
    gstEnabled: true,
    gstRate: 18,
    sortOrder: 1,
    fields: [
      { key: "water_service", label: "Requirement", type: FieldType.DROPDOWN, required: true, config: { options: ["RO Service / Filter Change", "RO Installation", "RO Repair", "Water Supply"] } },
      dateField,
    ],
  },

  // ================= CONSTRUCTION LABOUR =================
  {
    categorySlug: "construction-labour",
    slug: "mason-and-construction-labour",
    name: "Mason (Rajmistri), Helper & Civil Labour",
    shortDescription: "Skilled mason, helper/mazdoor, brickwork, plaster & tile work.",
    description: "Daily or contract civil labour support with clear terms.",
    tier: ServiceTier.TIER2,
    executionType: ExecutionType.MIXED,
    collectionType: CollectionType.COMPANY_COLLECTS,
    basePrice: 750,
    gstEnabled: false,
    sortOrder: 1,
    fields: [
      { key: "labour_type", label: "Labour Type", type: FieldType.DROPDOWN, required: true, config: { options: ["Mason (Mistri)", "Helper / Mazdoor", "Tile / Plaster Work", "Mistri + Helper Team"] } },
      { key: "days_needed", label: "Estimated Days", type: FieldType.NUMBER, required: true, config: { min: 1 } },
      dateField,
    ],
  },

  // ================= RELIGIOUS (PANDIT JI FIXED PACKAGES) =================
  {
    categorySlug: "religious",
    slug: "pandit-hawan-and-shanti-puja-package",
    name: "Pandit Ji Package — Hawan & Shanti Poojan",
    shortDescription: "Fixed package for Hawan, Lakshmi-Ganesh, Navgraha & Vastu Shanti.",
    description: "Fixed-price Pandit Ji ritual package for Hawan and family poojan ceremonies.",
    tier: ServiceTier.TIER3,
    executionType: ExecutionType.VENDOR,
    collectionType: CollectionType.COMPANY_COLLECTS,
    basePrice: 3100,
    gstEnabled: false,
    isTrending: true,
    trendingPriority: 96,
    seasonTag: "DIWALI",
    sortOrder: 1,
    fields: [
      { key: "ritual_focus", label: "Poojan / Hawan Type", type: FieldType.DROPDOWN, required: true, config: { options: ["Hawan", "Lakshmi-Ganesh Poojan", "Navgraha Shanti", "Vastu Shanti", "Other"] } },
      { key: "samagri_option", label: "Pooja Samagri", type: FieldType.DROPDOWN, required: true, config: { options: ["Pandit Ji Brings Samagri (Add-on)", "Family Will Arrange", "Need Guidance"] } },
      dateField,
      { key: "preferred_time", label: "Preferred Muhurat / Time", type: FieldType.TIME, required: false },
    ],
  },
  {
    categorySlug: "religious",
    slug: "pandit-bhoomi-poojan-and-griha-pravesh-package",
    name: "Pandit Ji Package — Bhoomi Poojan & Griha Pravesh",
    shortDescription: "Fixed package for Bhoomi Poojan, plot/foundation & Griha Pravesh.",
    description: "Fixed-price Pandit Ji package for Bhoomi Poojan, Griha Pravesh, and new premise rituals.",
    tier: ServiceTier.TIER3,
    executionType: ExecutionType.VENDOR,
    collectionType: CollectionType.COMPANY_COLLECTS,
    basePrice: 5100,
    gstEnabled: false,
    isTrending: true,
    trendingPriority: 94,
    seasonTag: "ALL_SEASON",
    sortOrder: 2,
    fields: [
      { key: "ceremony_type", label: "Ceremony Type", type: FieldType.DROPDOWN, required: true, config: { options: ["Bhoomi Poojan", "Griha Pravesh", "Shop / Office Opening Poojan"] } },
      dateField,
      { key: "preferred_time", label: "Preferred Muhurat / Time", type: FieldType.TIME, required: false },
    ],
  },
  {
    categorySlug: "religious",
    slug: "pandit-vivah-shadi-ritual-package",
    name: "Pandit Ji Package — Vivah / Shadi Rituals",
    shortDescription: "Fixed package for marriage ceremonies, lagan, phere & wedding rituals.",
    description: "Traditional Hindu wedding ritual package by Pandit Ji with custom quote for extended ceremonies.",
    tier: ServiceTier.TIER3,
    executionType: ExecutionType.VENDOR,
    collectionType: CollectionType.COMPANY_COLLECTS,
    basePrice: 11000,
    gstEnabled: false,
    isTrending: true,
    trendingPriority: 100,
    seasonTag: "WEDDING",
    sortOrder: 3,
    fields: [
      { key: "wedding_scope", label: "Ceremony Scope", type: FieldType.DROPDOWN, required: true, config: { options: ["Main Vivah / Pheron Ritual", "Tilak / Sagai / Haldi / Mehndi + Vivah", "Full Multi-Day Wedding Package"] } },
      dateField,
      { key: "venue_details", label: "Venue / Mandap Location", type: FieldType.TEXT, required: true },
    ],
  },
  {
    categorySlug: "religious",
    slug: "pandit-mundan-namkaran-annaprashan-package",
    name: "Pandit Ji Package — Mundan, Namkaran & Annaprashan",
    shortDescription: "Fixed package for Mundan, Namkaran, Annaprashan & family sanskar.",
    description: "Fixed-price Pandit Ji package for child sanskar rituals at home or temple.",
    tier: ServiceTier.TIER3,
    executionType: ExecutionType.VENDOR,
    collectionType: CollectionType.COMPANY_COLLECTS,
    basePrice: 3500,
    gstEnabled: false,
    sortOrder: 4,
    fields: [
      { key: "sanskar_type", label: "Sanskar Ritual", type: FieldType.DROPDOWN, required: true, config: { options: ["Mundan Sanskar", "Namkaran Sanskar", "Annaprashan", "Combined Sanskar"] } },
      dateField,
      { key: "preferred_time", label: "Preferred Time", type: FieldType.TIME, required: false },
    ],
  },
  {
    categorySlug: "religious",
    slug: "pandit-satyanarayan-katha-and-rudrabhishek-package",
    name: "Pandit Ji Package — Satyanarayan Katha & Rudrabhishek",
    shortDescription: "Fixed package for Satyanarayan Katha, Rudrabhishek & path/poojan.",
    description: "Fixed-price Pandit Ji package for Satyanarayan Katha and Rudrabhishek rituals.",
    tier: ServiceTier.TIER3,
    executionType: ExecutionType.VENDOR,
    collectionType: CollectionType.COMPANY_COLLECTS,
    basePrice: 2500,
    gstEnabled: false,
    sortOrder: 5,
    fields: [
      { key: "katha_type", label: "Ritual Type", type: FieldType.DROPDOWN, required: true, config: { options: ["Satyanarayan Katha", "Rudrabhishek", "Sundarkand / Path", "Birthday / Anniversary Poojan"] } },
      dateField,
    ],
  },

  // ================= DAILY NEEDS =================
  {
    categorySlug: "daily-needs",
    slug: "daily-essentials-and-pooja-samagri",
    name: "Daily Essentials & Pooja Samagri Delivery",
    shortDescription: "Everyday household essentials & festive/ritual samagri delivery.",
    description: "Doorstep delivery of daily essentials and pooja/festive items.",
    tier: ServiceTier.TIER1,
    executionType: ExecutionType.IN_HOUSE,
    collectionType: CollectionType.COMPANY_COLLECTS,
    basePrice: 149,
    gstEnabled: false,
    isTrending: true,
    trendingPriority: 82,
    seasonTag: "DIWALI",
    sortOrder: 1,
    fields: [
      { key: "item_list", label: "Required Items", type: FieldType.TEXTAREA, required: true },
      dateField,
    ],
  },
];

async function seedCategories() {
  for (const category of categories) {
    await prisma.serviceCategory.upsert({
      where: { slug: category.slug },
      update: {
        name: category.name,
        description: category.description,
        sortOrder: category.sortOrder,
        isActive: true,
      },
      create: {
        slug: category.slug,
        name: category.name,
        description: category.description,
        sortOrder: category.sortOrder,
        isActive: true,
      },
    });
  }
}

async function seedService(service: SeedService) {
  const category = await prisma.serviceCategory.findUniqueOrThrow({
    where: { slug: service.categorySlug },
  });

  const existing = await prisma.service.upsert({
    where: { slug: service.slug },
    update: {
      categoryId: category.id,
      name: service.name,
      shortDescription: service.shortDescription,
      description: service.description,
      tier: service.tier,
      executionType: service.executionType ?? ExecutionType.IN_HOUSE,
      collectionType: service.collectionType ?? CollectionType.COMPANY_COLLECTS,
      basePrice: service.basePrice ?? null,
      visitFee: service.visitFee ?? null,
      cancellationFee: service.cancellationFee ?? null,
      gstEnabled: service.gstEnabled ?? false,
      gstRate: service.gstRate ?? null,
      isTrending: service.isTrending ?? false,
      trendingPriority: service.trendingPriority ?? 0,
      seasonTag: service.seasonTag ?? null,
      sortOrder: service.sortOrder ?? 0,
      isActive: true,
    },
    create: {
      categoryId: category.id,
      slug: service.slug,
      name: service.name,
      shortDescription: service.shortDescription,
      description: service.description,
      tier: service.tier,
      executionType: service.executionType ?? ExecutionType.IN_HOUSE,
      collectionType: service.collectionType ?? CollectionType.COMPANY_COLLECTS,
      basePrice: service.basePrice ?? null,
      visitFee: service.visitFee ?? null,
      cancellationFee: service.cancellationFee ?? null,
      gstEnabled: service.gstEnabled ?? false,
      gstRate: service.gstRate ?? null,
      isTrending: service.isTrending ?? false,
      trendingPriority: service.trendingPriority ?? 0,
      seasonTag: service.seasonTag ?? null,
      sortOrder: service.sortOrder ?? 0,
      isActive: true,
    },
  });

  await prisma.serviceField.deleteMany({
    where: { serviceId: existing.id },
  });

  if (service.fields?.length) {
    await prisma.serviceField.createMany({
      data: service.fields.map((field, index) => ({
        serviceId: existing.id,
        key: field.key,
        label: field.label,
        type: field.type,
        required: field.required,
        sortOrder: index + 1,
        config: (field.config ?? {}) as object,
        isActive: true,
      })),
    });
  }
}

async function seedAdminUser() {
  const email = process.env.ADMIN_LOGIN_EMAIL?.trim().toLowerCase();
  const phone = process.env.ADMIN_LOGIN_PHONE?.trim();
  const name = (process.env.ADMIN_LOGIN_NAME || "Admin").trim();

  if (!email || !phone) {
    throw new Error(
      "Missing ADMIN_LOGIN_EMAIL or ADMIN_LOGIN_PHONE in environment files"
    );
  }

  await prisma.user.upsert({
    where: { email },
    update: {
      phone,
      name,
      role: UserRole.ADMIN,
      status: UserStatus.ACTIVE,
    },
    create: {
      email,
      phone,
      name,
      role: UserRole.ADMIN,
      status: UserStatus.ACTIVE,
    },
  });

  console.log(`Admin user seeded: ${email} (${phone})`);
}

async function main() {
  console.log("Seeding admin user...");
  await seedAdminUser();

  console.log("Seeding 33 categories...");
  await seedCategories();

  console.log("Seeding expanded Tier 1, Tier 2, Tier 3 & Pandit Ji services...");
  for (const service of services) {
    await seedService(service);
  }

  console.log("Seed completed.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });