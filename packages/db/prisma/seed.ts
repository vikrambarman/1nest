import {
  PrismaClient,
  ServiceTier,
  ExecutionType,
  CollectionType,
  FieldType,
} from "@prisma/client";

const prisma = new PrismaClient();

type SeedField = {
  key: string;
  label: string;
  type: FieldType;
  required: boolean;
  config?: Record<string, unknown>;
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
  visitFee?: number;
  fields?: SeedField[];
};

const categories = [
  {
    slug: "home-services",
    name: "Home Services",
    description:
      "Electrician, plumbing, carpentry, painting and other home services.",
    sortOrder: 1,
  },
  {
    slug: "cleaning",
    name: "Cleaning",
    description: "Sofa, car, water tank and home cleaning services.",
    sortOrder: 2,
  },
  {
    slug: "events",
    name: "Events & Decoration",
    description: "Event management, catering, tent house and decoration.",
    sortOrder: 3,
  },
  {
    slug: "property",
    name: "Property Services",
    description: "Real estate, rent assistance and property support.",
    sortOrder: 4,
  },
];

const services: SeedService[] = [
  {
    categorySlug: "home-services",
    slug: "electrician",
    name: "Electrician",
    shortDescription:
      "Fan, light, wiring, switch and appliance electrical work.",
    description:
      "Electrician service for fan repair, light fitting, wiring issues, switchboard repair and electrical inspection. Visit and diagnosis first, then estimate approval.",
    tier: ServiceTier.TIER2,
    executionType: ExecutionType.IN_HOUSE,
    collectionType: CollectionType.COMPANY_COLLECTS,
    visitFee: 199,
    fields: [
      {
        key: "problem_type",
        label: "Problem Type",
        type: FieldType.DROPDOWN,
        required: true,
        config: {
          options: [
            "Fan",
            "Light",
            "Wiring",
            "Switchboard",
            "Appliance",
            "Other",
          ],
        },
      },
      {
        key: "problem_description",
        label: "Problem Description",
        type: FieldType.TEXTAREA,
        required: true,
      },
      {
        key: "preferred_date",
        label: "Preferred Visit Date",
        type: FieldType.DATE,
        required: false,
      },
    ],
  },
  {
    categorySlug: "home-services",
    slug: "plumbing",
    name: "Plumbing",
    shortDescription: "Tap, leakage, bathroom fittings and pipe repair.",
    description:
      "Plumbing service for tap repair, water leakage, bathroom fittings, pipe issues and drainage problems.",
    tier: ServiceTier.TIER2,
    executionType: ExecutionType.IN_HOUSE,
    collectionType: CollectionType.COMPANY_COLLECTS,
    visitFee: 199,
    fields: [
      {
        key: "problem_type",
        label: "Problem Type",
        type: FieldType.DROPDOWN,
        required: true,
        config: {
          options: [
            "Tap",
            "Water Leakage",
            "Bathroom Fitting",
            "Pipe",
            "Drainage",
            "Other",
          ],
        },
      },
      {
        key: "problem_description",
        label: "Problem Description",
        type: FieldType.TEXTAREA,
        required: true,
      },
      {
        key: "preferred_date",
        label: "Preferred Visit Date",
        type: FieldType.DATE,
        required: false,
      },
    ],
  },
  {
    categorySlug: "cleaning",
    slug: "sofa-cleaning",
    name: "Sofa Cleaning",
    shortDescription: "Deep cleaning for sofas at home.",
    description:
      "Professional sofa cleaning service at home. Fixed package service.",
    tier: ServiceTier.TIER1,
    executionType: ExecutionType.IN_HOUSE,
    collectionType: CollectionType.COMPANY_COLLECTS,
    fields: [
      {
        key: "sofa_type",
        label: "Sofa Type",
        type: FieldType.DROPDOWN,
        required: true,
        config: {
          options: [
            "Single Seat",
            "Double Seat",
            "3+1",
            "3+2",
            "L Shape",
            "Other",
          ],
        },
      },
      {
        key: "preferred_date",
        label: "Preferred Date",
        type: FieldType.DATE,
        required: false,
      },
    ],
  },
  {
    categorySlug: "home-services",
    slug: "home-painting",
    name: "Home Painting",
    shortDescription: "Interior and exterior home painting consultation.",
    description:
      "Home painting service with site visit, material discussion and custom quotation.",
    tier: ServiceTier.TIER3,
    executionType: ExecutionType.MIXED,
    collectionType: CollectionType.COMPANY_COLLECTS,
    fields: [
      {
        key: "property_type",
        label: "Property Type",
        type: FieldType.DROPDOWN,
        required: true,
        config: {
          options: ["Flat", "House", "Shop", "Office", "Other"],
        },
      },
      {
        key: "approx_area",
        label: "Approx Area (sq ft)",
        type: FieldType.NUMBER,
        required: true,
        config: {
          min: 1,
        },
      },
      {
        key: "rooms",
        label: "Number of Rooms",
        type: FieldType.NUMBER,
        required: false,
        config: {
          min: 0,
        },
      },
      {
        key: "wall_condition",
        label: "Current Wall Condition",
        type: FieldType.DROPDOWN,
        required: true,
        config: {
          options: ["Good", "Average", "Bad", "Not Sure"],
        },
      },
      {
        key: "preferred_visit_date",
        label: "Preferred Site Visit Date",
        type: FieldType.DATE,
        required: false,
      },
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
      name: service.name,
      shortDescription: service.shortDescription,
      description: service.description,
      tier: service.tier,
      executionType: service.executionType ?? ExecutionType.IN_HOUSE,
      collectionType: service.collectionType ?? CollectionType.COMPANY_COLLECTS,
      visitFee: service.visitFee,
      isActive: true,
    },
    create: {
      slug: service.slug,
      categoryId: category.id,
      name: service.name,
      shortDescription: service.shortDescription,
      description: service.description,
      tier: service.tier,
      executionType: service.executionType ?? ExecutionType.IN_HOUSE,
      collectionType: service.collectionType ?? CollectionType.COMPANY_COLLECTS,
      visitFee: service.visitFee,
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

async function main() {
  console.log("Seeding categories...");
  await seedCategories();

  console.log("Seeding services...");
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