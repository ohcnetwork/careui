import * as React from "react";
import { format } from "date-fns";
import {
  CircleDot,
  Package,
  Pill,
  PillBottle,
  Salad,
  ShieldPlus,
  Syringe,
} from "lucide-react";

import { randomId } from "@/lib/random-id";

// ─── Data ─────────────────────────────────────────────────────────────────────

export interface DoseLine {
  id: string;
  dosage: string;
  schedule: string | null;
  duration: string | null;
  instructions: string[];
  route: string;
  site: string | null;
  method: string | null;
  asNeeded: boolean;
  prnReasons: string[];
}

export interface MedicationRequest {
  id: string;
  medicine: string;
  doses: DoseLine[];
  note: string;
  intent: string;
  authoredOn: string;
  requester: string | null;
}

export interface MedicationOptionsTarget {
  medicationId: string;
  doseId: string;
}

export interface DuplicateMedicationNotice {
  medicationId: string;
  token: string;
  visible: boolean;
}

export interface VaccinationRequest {
  id: string;
  vaccine: string;
  dose: string;
  doseAmount: string;
  route: string;
  site: string;
  plannedDate: string;
  indication: string;
}

export const SCHEDULES = [
  { value: "1-0-1", description: "Twice a day" },
  { value: "1-1-1", description: "Thrice a day" },
  { value: "1-0-0", description: "Morning only" },
  { value: "0-0-1", description: "Night only" },
  { value: "0-1-0", description: "Noon only" },
  { value: "1-1-0", description: "Morning & Noon" },
  { value: "0-1-1", description: "Noon & Night" },
  { value: "1-1-1-1", description: "Four times a day" },
  { value: "SOS", description: "As needed" },
  { value: "STAT", description: "Immediately" },
  { value: "QD", description: "Once a day" },
  { value: "QOD", description: "Alternate days" },
  { value: "Q6H", description: "Every 6 hours" },
  { value: "Q8H", description: "Every 8 hours" },
  { value: "Q12H", description: "Every 12 hours" },
  { value: "BED", description: "0-0-1" },
  { value: "WK", description: "Weekly" },
];

export const SCHEDULE_VALUES = SCHEDULES.map((schedule) => schedule.value);
export const SCHEDULE_DESCRIPTIONS = new Map(
  SCHEDULES.map((schedule) => [schedule.value, schedule.description])
);

export const PRN_SCHEDULE = "SOS";

export function getPrimaryShortcutModifier(): "Meta" | "Control" {
  if (typeof navigator === "undefined") return "Control";
  return /Mac|iPhone|iPad|iPod/i.test(navigator.platform) ? "Meta" : "Control";
}

export const PRN_REASONS = [
  "Chronic nontraumatic intracranial subdural haematoma",
  "Adenosine deaminase 2 deficiency",
  "Malignant melanoma of skin of left wrist",
  "Small bowel enteroscopy normal",
  "Renal scarring due to vesicoureteral reflux",
  "Venous ulcer of toe of left foot",
  "Acquired arteriovenous malformation of vascular structure of gastrointestinal tract",
  "Chronic respiratory failure due to obstructive sleep apnoea",
  "Venous ulcer of left ankle",
  "Pain",
  "Fever",
  "Nausea and vomiting",
  "Breathlessness",
  "Anxiety",
  "Insomnia",
];

export const DEFAULT_FAVORITE_PRN_REASONS = [
  "Pain",
  "Fever",
  "Nausea and vomiting",
];

export const DURATIONS = [
  "3 days",
  "5 days",
  "7 days",
  "10 days",
  "14 days",
  "1 month",
];

export const DURATION_UNITS = ["hour", "day", "week", "month", "year"];

export const DAY_RANGE_PATTERN = /^Day (\d+)–(\d+)$/;

export const DOSE_UNITS = [
  "tablets",
  "gram",
  "milligram",
  "microgram",
  "milliliter",
  "drop",
  "international unit",
  "count",
];

export const INSTRUCTIONS = [
  "Before food",
  "After food",
  "With food",
  "At bedtime",
  "Until symptoms improve",
  "Until next appointment",
  "Take on an empty stomach",
  "Use with caution",
  "Then stop",
  "Until finished",
  "Follow directions",
  "Then discontinue",
  "Until gone",
  "To be spread thinly",
  "Avoid alcohol",
  "Only if the tablet is suitable for splitting",
];

export const DEFAULT_FAVORITE_INSTRUCTIONS = [
  "After food",
  "Before food",
  "At bedtime",
];

export const ROUTES = [
  "Oral",
  "Intravenous",
  "Intramuscular",
  "Subcutaneous",
  "Sublingual",
];

export const MEDICATION_SITES = [
  "Left arm",
  "Right arm",
  "Left deltoid",
  "Right deltoid",
  "Left thigh",
  "Right thigh",
];

export const ADMINISTRATION_METHODS = [
  "Swallow",
  "Dissolve under the tongue",
  "IV push over 30 seconds",
  "IV infusion",
  "Injection",
];

export const MEDICATION_INTENTS = [
  "Proposal",
  "Plan",
  "Order",
  "Original Order",
  "Reflex Order",
  "Filler Order",
  "Instance Order",
];

export const MEDICINE_CATALOG = [
  "Amlodipine 5 mg oral tablet",
  "Paracetamol 650 mg oral tablet",
  "Amoxicillin 500 mg + clavulanic acid 125 mg oral tablet",
  "Pantoprazole 40 mg oral tablet",
  "Ondansetron 4 mg oral tablet",
  "Metformin 500 mg oral tablet",
  "Atorvastatin 10 mg oral tablet",
  "Cetirizine 10 mg oral tablet",
  "Prednisolone 10 mg oral tablet",
  "Telmisartan 40 mg oral tablet",
  "Cefixime 200 mg oral tablet",
  "Levothyroxine sodium 50 microgram oral tablet",
];

export type MedicationSource = "Personal" | "Formulary" | "Org" | "Catalog";
export type MedicationProductType =
  | "Medication"
  | "Nutritional Product"
  | "Consumable";
export type MedicationForm =
  | "tablet"
  | "capsule"
  | "sachet"
  | "powder"
  | "medicalDevice"
  | "protectiveEquipment";

export const MEDICATION_FORM_ICONS = {
  tablet: CircleDot,
  capsule: Pill,
  sachet: Package,
  powder: Salad,
  medicalDevice: Syringe,
  protectiveEquipment: ShieldPlus,
} satisfies Record<MedicationForm, typeof CircleDot>;

export const MEDICATION_PRODUCT_TYPE_ICONS = {
  Medication: PillBottle,
  "Nutritional Product": Salad,
  Consumable: Package,
} satisfies Record<MedicationProductType, typeof CircleDot>;

export const MEDICATION_PRODUCT_TYPES: MedicationProductType[] = [
  "Medication",
  "Nutritional Product",
  "Consumable",
];

export interface MedicationCatalogItem {
  medicine: string;
  title: string;
  detail?: string;
  source: MedicationSource;
  productType: MedicationProductType;
  form: MedicationForm;
  category: string;
  starred?: boolean;
  frequent?: boolean;
}

export const MEDICATION_PICKER_ITEMS: MedicationCatalogItem[] = [
  {
    medicine: MEDICINE_CATALOG[0],
    title: MEDICINE_CATALOG[0],
    detail: "Amlodipine 5 mg",
    source: "Personal",
    productType: "Medication",
    form: "tablet",
    category: "Cardiovascular",
    starred: true,
  },
  {
    medicine: MEDICINE_CATALOG[1],
    title: MEDICINE_CATALOG[1],
    detail: "Paracetamol 650 mg",
    source: "Formulary",
    productType: "Medication",
    form: "tablet",
    category: "Analgesics",
    starred: true,
  },
  {
    medicine: "Oral rehydration salts sachet",
    title: "Oral rehydration salts sachet",
    source: "Catalog",
    productType: "Nutritional Product",
    form: "sachet",
    category: "Oral rehydration",
    starred: true,
  },
  {
    medicine: "IV cannula 18G",
    title: "IV cannula 18G",
    source: "Catalog",
    productType: "Consumable",
    form: "medicalDevice",
    category: "Medical devices",
    starred: true,
  },
  {
    medicine: "Nitrile gloves (M)",
    title: "Nitrile gloves (M)",
    source: "Org",
    productType: "Consumable",
    form: "protectiveEquipment",
    category: "Protective equipment",
    frequent: true,
  },
  {
    medicine: MEDICINE_CATALOG[2],
    title: MEDICINE_CATALOG[2],
    detail: "Amoxicillin 500 mg + clavulanic acid 125 mg",
    source: "Formulary",
    productType: "Medication",
    form: "tablet",
    category: "Antibiotics",
    frequent: true,
  },
  {
    medicine: "Oral nutritional supplement powder",
    title: "Oral nutritional supplement powder",
    source: "Personal",
    productType: "Nutritional Product",
    form: "powder",
    category: "Nutritional supplements",
    frequent: true,
  },
  {
    medicine: "Surgical mask",
    title: "Surgical mask",
    source: "Formulary",
    productType: "Consumable",
    form: "protectiveEquipment",
    category: "Protective equipment",
    frequent: true,
  },
  {
    medicine: "Paracetamol 500 mg oral tablet",
    title: "Dolo 500",
    detail: "Paracetamol 500 mg tablets",
    source: "Formulary",
    productType: "Medication",
    form: "tablet",
    category: "Analgesics",
    frequent: true,
  },
  {
    medicine: "Gabapentin + nortriptyline oral tablet",
    title: "Gabanyl NT 100",
    detail: "Gabapentin + Nortriptyline tablets",
    source: "Formulary",
    productType: "Medication",
    form: "tablet",
    category: "Neuropathic pain",
  },
  {
    medicine: MEDICINE_CATALOG[3],
    title: MEDICINE_CATALOG[3],
    detail: "Pantoprazole 40 mg",
    source: "Personal",
    productType: "Medication",
    form: "tablet",
    category: "Gastro",
  },
  {
    medicine: MEDICINE_CATALOG[4],
    title: MEDICINE_CATALOG[4],
    detail: "Ondansetron 4 mg",
    source: "Formulary",
    productType: "Medication",
    form: "tablet",
    category: "Gastro",
  },
  {
    medicine: MEDICINE_CATALOG[5],
    title: MEDICINE_CATALOG[5],
    detail: "Metformin 500 mg",
    source: "Formulary",
    productType: "Medication",
    form: "tablet",
    category: "Diabetes",
  },
  {
    medicine: MEDICINE_CATALOG[6],
    title: MEDICINE_CATALOG[6],
    detail: "Atorvastatin 10 mg",
    source: "Personal",
    productType: "Medication",
    form: "tablet",
    category: "Cardiovascular",
  },
  {
    medicine: MEDICINE_CATALOG[7],
    title: MEDICINE_CATALOG[7],
    detail: "Cetirizine 10 mg",
    source: "Catalog",
    productType: "Medication",
    form: "tablet",
    category: "Allergy",
  },
  {
    medicine: MEDICINE_CATALOG[8],
    title: MEDICINE_CATALOG[8],
    detail: "Prednisolone 10 mg",
    source: "Formulary",
    productType: "Medication",
    form: "tablet",
    category: "Corticosteroids",
    frequent: true,
  },
  {
    medicine: MEDICINE_CATALOG[9],
    title: MEDICINE_CATALOG[9],
    detail: "Telmisartan 40 mg",
    source: "Formulary",
    productType: "Medication",
    form: "tablet",
    category: "Cardiovascular",
  },
  {
    medicine: MEDICINE_CATALOG[10],
    title: MEDICINE_CATALOG[10],
    detail: "Cefixime 200 mg",
    source: "Formulary",
    productType: "Medication",
    form: "tablet",
    category: "Antibiotics",
  },
  {
    medicine: MEDICINE_CATALOG[11],
    title: MEDICINE_CATALOG[11],
    detail: "Levothyroxine sodium 50 microgram",
    source: "Formulary",
    productType: "Medication",
    form: "tablet",
    category: "Thyroid",
  },
];

export interface MedicationProductCategory {
  productType: MedicationProductType;
  category: string;
}

export const MEDICATION_PRODUCT_CATEGORIES: MedicationProductCategory[] =
  MEDICATION_PRODUCT_TYPES.flatMap((productType) =>
    Array.from(
      new Set(
        MEDICATION_PICKER_ITEMS.filter(
          (item) => item.productType === productType
        ).map((item) => item.category)
      ),
      (category) => ({ productType, category })
    )
  );

export function productCategoryKey(
  productType: MedicationProductType,
  category: string
) {
  return `${productType}::${category}`;
}

export const PRODUCT_TYPE_FILTER_GROUP = "__product_type_filters__";
export const PRODUCT_CATEGORY_FILTER_GROUP = "__product_category_filters__";
export const FILTER_TYPE_PREFIX = "filter-type::";
export const FILTER_CATEGORY_PREFIX = "filter-category::";

export const PICKER_ITEM_BY_MEDICINE = new Map(
  MEDICATION_PICKER_ITEMS.map((item) => [item.medicine, item])
);

export const MEDICATION_SOURCES = [
  "All",
  "Personal",
  "Formulary",
  "Org",
  "Catalog",
] as const;

export const VACCINES = [
  "Influenza vaccine (inactivated)",
  "COVID-19 vaccine",
  "Tdap vaccine",
  "Hepatitis B vaccine",
  "HPV vaccine (9-valent)",
  "MMR vaccine",
  "Varicella vaccine",
  "Pneumococcal conjugate vaccine",
];

export const VACCINE_DOSES = [
  "Dose 1 of 1",
  "Dose 1 of 2",
  "Dose 1 of 3",
  "Dose 2 of 2",
  "Dose 2 of 3",
  "Dose 3 of 3",
  "Booster",
];
export const VACCINE_ROUTES = [
  "Intramuscular",
  "Subcutaneous",
  "Oral",
  "Intranasal",
];
export const VACCINE_SITES = [
  "Left deltoid",
  "Right deltoid",
  "Left thigh",
  "Right thigh",
  "Oral",
  "Intranasal",
];

export const REQUESTERS = [
  {
    value: "lakshmi-mohan",
    name: "Dr. Lakshmi Mohan",
    initials: "LM",
    avatarColor: "blue" as const,
  },
  {
    value: "arjun-nair",
    name: "Dr. Arjun Nair",
    initials: "AN",
    avatarColor: "teal" as const,
  },
  {
    value: "fatima-begum",
    name: "Dr. Fatima Begum",
    initials: "FB",
    avatarColor: "rose" as const,
  },
];

export const uid = () => `med-${randomId()}`;

export function parseDosage(dosage: string) {
  const match = dosage.trim().match(/^(\d+\/\d*|\d+(?:\.\d*)?|\.\d*)?\s*(.*)$/);
  const amount = match?.[1] ?? "";
  const rawUnit = match?.[2]?.toLowerCase() ?? "";
  const unit =
    DOSE_UNITS.find(
      (option) => option.replace(/s$/, "") === rawUnit.replace(/s$/, "")
    ) ?? rawUnit;
  return { amount, unit };
}

/** "1/2" → 0.5, "1.5" → 1.5; NaN when there's no amount. */
function amountValue(amount: string) {
  const [top, bottom] = amount.trim().split("/");
  return bottom === undefined
    ? Number(top || NaN)
    : Number(top) / Number(bottom);
}

/**
 * Agrees a dose unit with its amount: "1 tablet", "½ tablet", "2 tablets",
 * "1 gram", "2 grams". Only the units in DOSE_UNITS change; abbreviations
 * such as "IU" and the unit "count" read the same either way.
 */
export function unitForAmount(amount: string, unit: string) {
  const singular = unit.replace(/s$/, "");
  const known = DOSE_UNITS.some(
    (option) => option !== "count" && option.replace(/s$/, "") === singular
  );
  const value = amountValue(amount);
  if (!known || Number.isNaN(value)) return unit;
  return value > 0 && value <= 1 ? singular : `${singular}s`;
}

export function formatDosage(amount: string, unit: string) {
  return [amount.trim(), unitForAmount(amount, unit)].filter(Boolean).join(" ");
}

export function createDose(overrides: Partial<DoseLine> = {}): DoseLine {
  return {
    id: uid(),
    dosage: "1 Tablet",
    schedule: null,
    duration: null,
    instructions: [],
    route: "Oral",
    site: null,
    method: null,
    asNeeded: false,
    prnReasons: [],
    ...overrides,
  };
}

/**
 * The next step of a taper. A step usually changes only the amount and how
 * long it runs, so it carries the previous step's unit, schedule and route
 * and leaves the amount and duration to fill in.
 */
export function nextDose(previous: DoseLine | undefined): DoseLine {
  if (!previous) return createDose({ dosage: "" });
  return createDose({
    dosage: parseDosage(previous.dosage).unit,
    schedule: previous.schedule,
    instructions: previous.instructions,
    asNeeded: previous.asNeeded,
    prnReasons: previous.prnReasons,
    route: previous.route,
    site: previous.site,
    method: previous.method,
  });
}

export function createMedication(
  medicine: string,
  overrides: Partial<Omit<MedicationRequest, "id" | "medicine">> = {}
): MedicationRequest {
  return {
    id: uid(),
    medicine,
    doses: [createDose()],
    note: "",
    intent: "Order",
    authoredOn: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
    requester: null,
    ...overrides,
  };
}

export const INITIAL_NOTE =
  "Medication initiated after discussing benefits and risks with the patient.";

export function createInitialData(): MedicationRequest[] {
  return [
    createMedication(MEDICINE_CATALOG[1], { note: INITIAL_NOTE }),
    createMedication(MEDICINE_CATALOG[2], {
      doses: [
        createDose({ instructions: ["After food", "Follow directions"] }),
      ],
    }),
    createMedication(MEDICINE_CATALOG[3], { note: INITIAL_NOTE }),
    createMedication(MEDICINE_CATALOG[8], {
      note: "Take in the morning with food as directed. Follow the tapering schedule, reducing the dose on the specified dates. Do not change or stop the medication.",
      doses: [
        createDose({
          dosage: "3 tablets",
          schedule: "1-0-0",
          duration: "Day 1–3",
        }),
        createDose({
          dosage: "2 tablets",
          schedule: "1-0-0",
          duration: "Day 4–6",
        }),
        createDose({
          dosage: "1 tablet",
          schedule: "1-0-0",
          duration: "Day 7–9",
        }),
        createDose({
          dosage: "1/2 tablet",
          schedule: "1-0-0",
          duration: "Day 10–12",
          instructions: ["Only if the tablet is suitable for splitting"],
        }),
      ],
    }),
  ];
}

// ─── Favourites ──────────────────────────────────────────────────────────────

/** Starred and recently picked options shared by every cell of one picker type. */
export interface FavoritePicks {
  favorites: string[];
  toggleFavorite: (item: string) => void;
  recents: string[];
  recordRecents: (items: string[]) => void;
}

export function useFavoritePicks(
  initialFavorites: string[],
  initialRecents: string[] = []
): FavoritePicks {
  const [favorites, setFavorites] = React.useState(initialFavorites);
  const [recents, setRecents] = React.useState(initialRecents);
  return React.useMemo(
    () => ({
      favorites,
      toggleFavorite: (item) =>
        setFavorites((current) =>
          current.includes(item)
            ? current.filter((entry) => entry !== item)
            : [...current, item]
        ),
      recents,
      recordRecents: (items) => {
        if (!items.length) return;
        setRecents((current) => [
          ...items,
          ...current.filter((entry) => !items.includes(entry)),
        ]);
      },
    }),
    [favorites, recents]
  );
}

/** Medicines starred in the picker, shared by the desktop and mobile layouts. */
export interface StarredMedicines {
  starred: Set<string>;
  toggle: (medicine: string) => void;
}

export function useStarredMedicines(): StarredMedicines {
  const [starred, setStarred] = React.useState(
    () =>
      new Set(
        MEDICATION_PICKER_ITEMS.filter((item) => item.starred).map(
          (item) => item.medicine
        )
      )
  );
  return React.useMemo(
    () => ({
      starred,
      toggle: (medicine) =>
        setStarred((current) => {
          const next = new Set(current);
          if (next.has(medicine)) next.delete(medicine);
          else next.add(medicine);
          return next;
        }),
    }),
    [starred]
  );
}

/** Everything both layouts edit. The template owns it so they stay in step. */
export interface MedicationRequestState {
  medications: MedicationRequest[];
  setMedications: React.Dispatch<React.SetStateAction<MedicationRequest[]>>;
  requester: string;
  setRequester: (requester: string) => void;
  requestNote: string;
  setRequestNote: (note: string) => void;
  instructionPicks: FavoritePicks;
  prnReasonPicks: FavoritePicks;
  starredMedicines: StarredMedicines;
}

export function useMedicationRequestState(): MedicationRequestState {
  const [medications, setMedications] = React.useState(createInitialData);
  const [requester, setRequester] = React.useState(REQUESTERS[0].value);
  const [requestNote, setRequestNote] = React.useState("");
  const instructionPicks = useFavoritePicks(DEFAULT_FAVORITE_INSTRUCTIONS, [
    "Until symptoms improve",
    "Then stop",
  ]);
  const prnReasonPicks = useFavoritePicks(DEFAULT_FAVORITE_PRN_REASONS);
  const starredMedicines = useStarredMedicines();
  return {
    medications,
    setMedications,
    requester,
    setRequester,
    requestNote,
    setRequestNote,
    instructionPicks,
    prnReasonPicks,
    starredMedicines,
  };
}
