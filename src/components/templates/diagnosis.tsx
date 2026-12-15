import * as React from "react";
import { toast } from "sonner";

import { useIsMobile } from "@/hooks/use-mobile";
import { SectionTitle } from "@/components/ui/typography";

import { DiagnosisTable } from "./diagnosis/desktop";
import { DiagnosisMobile } from "./diagnosis/mobile";
import {
  type Coding,
  type DiagnosisEntry,
  type DiagnosisHistoryEntry,
  type DiagnosisProps,
  matchesQuery,
  toISODate,
  today,
} from "./diagnosis/model";
import {
  useDiagnosisController,
  useFavourites,
} from "./diagnosis/use-diagnosis";

export type {
  ClinicalStatus,
  Coding,
  DiagnosisEntry,
  DiagnosisHistoryEntry,
  DiagnosisProps,
  Severity,
  VerificationStatus,
} from "./diagnosis/model";

/**
 * An editable list of a patient's diagnoses for one encounter, aligned with
 * FHIR Condition. Controlled: pass `value` and `onChange`.
 *
 * Desktop is a keyboard-first Data Table; below the mobile breakpoint it
 * becomes a list with built-in search, a full-height card and bottom drawers.
 */
export function Diagnosis(props: DiagnosisProps) {
  const isMobile = useIsMobile();
  const { controller, announcement } = useDiagnosisController(props);
  const favourites = useFavourites(props.favourites, props.onFavouritesChange);
  const layout = props.layout ?? "auto";
  const mobile = layout === "mobile" || (layout === "auto" && isMobile);

  return mobile ? (
    <DiagnosisMobile
      props={props}
      controller={controller}
      announcement={announcement}
      favourites={favourites}
    />
  ) : (
    <DiagnosisTable
      props={props}
      controller={controller}
      announcement={announcement}
      favourites={favourites}
    />
  );
}

// ─── Docs demo ───────────────────────────────────────────────────────────────

const ICD10 = "http://hl7.org/fhir/sid/icd-10";
const icd = (code: string, display: string): Coding => ({
  system: ICD10,
  code,
  display,
});

const CATALOG: Coding[] = [
  icd("D81.32", "Adenosine deaminase 2 deficiency"),
  icd("I62.03", "Chronic nontraumatic intracranial subdural hematoma"),
  icd("E11.9", "Type 2 diabetes mellitus without complications"),
  icd("I10", "Essential (primary) hypertension"),
  icd("J20.9", "Acute bronchitis, unspecified"),
  icd("J18.9", "Pneumonia, unspecified organism"),
  icd("N39.0", "Urinary tract infection, site not specified"),
  icd("A90", "Dengue fever"),
  icd("D50.9", "Iron deficiency anaemia, unspecified"),
  icd("A09", "Infectious gastroenteritis and colitis, unspecified"),
  icd("G43.909", "Migraine, unspecified, not intractable"),
  icd("R50.9", "Fever, unspecified"),
  icd("J45.909", "Unspecified asthma, uncomplicated"),
  icd("E03.9", "Hypothyroidism, unspecified"),
  icd("J02.9", "Acute pharyngitis, unspecified"),
  icd("L03.119", "Cellulitis of unspecified part of limb"),
  icd("M17.9", "Osteoarthritis of knee, unspecified"),
  icd("N18.30", "Chronic kidney disease, stage 3 unspecified"),
  icd("M54.5", "Low back pain"),
  icd("J30.9", "Allergic rhinitis, unspecified"),
];

const byCode = (code: string) => CATALOG.find((c) => c.code === code)!;

// Demo options only, in the style of a SNOMED CT body site value set (no codes).
// A real host passes its own coded body sites.
const BODY_SITES: Coding[] = [
  "Brain structure",
  "Structure of frontal lobe",
  "Structure of parietal lobe",
  "Structure of temporal lobe",
  "Structure of occipital lobe",
  "Structure of cerebellum",
  "Scalp structure",
  "Structure of left eye",
  "Structure of right eye",
  "Structure of left ear",
  "Structure of right ear",
  "Nasal cavity structure",
  "Oral cavity structure",
  "Structure of tonsil",
  "Neck structure",
  "Thyroid structure",
  "Structure of left cervical lymph node",
  "Structure of right cervical lymph node",
  "Structure of left supraclavicular lymph node",
  "Structure of right supraclavicular lymph node",
  "Chest wall structure",
  "Heart structure",
  "Structure of left lung",
  "Structure of right lung",
  "Structure of left upper lobe of lung",
  "Structure of right lower lobe of lung",
  "Pleural cavity structure",
  "Structure of left breast",
  "Structure of right breast",
  "Structure of left axillary lymph node",
  "Structure of right axillary lymph node",
  "Abdominal structure",
  "Liver structure",
  "Gallbladder structure",
  "Pancreatic structure",
  "Stomach structure",
  "Small intestine structure",
  "Large intestine structure",
  "Appendix structure",
  "Structure of left kidney",
  "Structure of right kidney",
  "Urinary bladder structure",
  "Prostatic structure",
  "Uterine structure",
  "Structure of left ovary",
  "Structure of right ovary",
  "Structure of product of conception of ectopic pregnancy",
  "Structure of left inguinal region",
  "Structure of right inguinal region",
  "Structure of cervical spine",
  "Structure of thoracic spine",
  "Structure of lumbar spine",
  "Sacral structure",
  "Structure of left shoulder region",
  "Structure of right shoulder region",
  "Structure of left deltoid muscle",
  "Structure of right deltoid muscle",
  "Structure of left upper arm",
  "Structure of right upper arm",
  "Structure of left elbow region",
  "Structure of right elbow region",
  "Structure of left forearm",
  "Structure of right forearm",
  "Structure of left wrist region",
  "Structure of right wrist region",
  "Structure of left hand",
  "Structure of right hand",
  "Structure of left hip region",
  "Structure of right hip region",
  "Structure of left thigh",
  "Structure of right thigh",
  "Structure of left knee region",
  "Structure of right knee region",
  "Structure of left lower leg",
  "Structure of right lower leg",
  "Structure of left ankle region",
  "Structure of right ankle region",
  "Structure of left foot",
  "Structure of right foot",
  "Skin structure",
  "Surgical wound site",
  "Post-surgical excision site",
  "Neurosurgical site",
  "Catheter exit site",
  "Central venous catheter insertion site",
  "Peripheral IV insertion site",
  "Drain site",
  "Pressure injury site",
  "Stoma site",
].map((display) => ({
  code: display.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
  display,
}));

const HISTORY: DiagnosisHistoryEntry[] = [
  {
    id: "h-adenosine",
    code: byCode("D81.32"),
    existing: true,
    onsetDate: "2026-12-02",
    clinicalStatus: "recurrence",
    severity: "moderate",
    verificationStatus: "confirmed",
    bodySites: [],
    encounterLabel: "OP visit · 2 Dec 2026",
  },
  {
    id: "h-hypertension",
    code: byCode("I10"),
    existing: true,
    onsetDate: "2024-03-14",
    clinicalStatus: "active",
    verificationStatus: "confirmed",
    bodySites: [],
    encounterLabel: "OP visit · 14 Mar 2024",
  },
  {
    id: "h-dengue",
    code: byCode("A90"),
    existing: true,
    onsetDate: "2025-08-20",
    clinicalStatus: "resolved",
    abatementDate: "2025-08-29",
    severity: "severe",
    verificationStatus: "confirmed",
    bodySites: [],
    encounterLabel: "IP admission · 20 Aug 2025",
  },
  {
    id: "h-anaemia",
    code: byCode("D50.9"),
    existing: true,
    onsetDate: "2025-01-06",
    clinicalStatus: "remission",
    abatementDate: "2025-05-02",
    verificationStatus: "confirmed",
    bodySites: [],
    encounterLabel: "OP visit · 6 Jan 2025",
  },
];

function createInitialData(): DiagnosisEntry[] {
  return [
    {
      id: "dx-adenosine",
      code: byCode("D81.32"),
      existing: true,
      saved: true,
      onsetDate: "2026-12-02",
      clinicalStatus: "recurrence",
      severity: "moderate",
      verificationStatus: "confirmed",
      bodySites: [],
    },
    {
      id: "dx-subdural",
      code: byCode("I62.03"),
      existing: false,
      onsetDate: toISODate(today()),
      clinicalStatus: "active",
      severity: "moderate",
      verificationStatus: "confirmed",
      bodySites: [
        BODY_SITES.find((site) => site.display === "Brain structure")!,
      ],
      note: "CT head shows 8 mm left fronto-parietal collection; neurosurgery review requested.",
    },
  ];
}

/** Simulates a terminology server: name contains, or code starts with. */
function searchCatalog(query: string): Promise<Coding[]> {
  const results = CATALOG.filter((coding) => matchesQuery(coding, query));
  return new Promise((resolve) => setTimeout(() => resolve(results), 120));
}

const FAVOURITES = ["E11.9", "I10", "R50.9"].map(byCode);
const RECENT = ["A90", "J20.9", "N39.0", "I10"].map(byCode);

function DiagnosisDemo({
  layout,
  className,
  value,
  onChange,
}: {
  layout: DiagnosisProps["layout"];
  className?: string;
  value: DiagnosisEntry[];
  onChange: (next: DiagnosisEntry[]) => void;
}) {
  return (
    <Diagnosis
      layout={layout}
      className={className}
      value={value}
      onChange={onChange}
      onSave={() => new Promise((resolve) => setTimeout(resolve, 600))}
      onBack={() => toast("Would return to the encounter overview")}
      searchDiagnoses={searchCatalog}
      favourites={FAVOURITES}
      recent={RECENT}
      history={HISTORY}
      bodySiteOptions={BODY_SITES}
      required
    />
  );
}

export function DiagnosisTemplate() {
  const [value, setValue] = React.useState(createInitialData);

  return (
    <div className="flex flex-col gap-12">
      <section className="flex flex-col gap-4">
        <DiagnosisDemo layout="auto" value={value} onChange={setValue} />
        <p className="text-muted-foreground text-sm">
          Keyboard: <kbd>⌘⇧D</kbd> or <kbd>/</kbd> to search, <kbd>⌥↑</kbd>{" "}
          <kbd>⌥↓</kbd> to move between rows, a letter on a closed select to
          pick without opening, <kbd>⌥⌫</kbd> to remove a new diagnosis (or mark
          a saved one entered in error) and <kbd>⌘Z</kbd> to undo a remove.
        </p>
      </section>

      <section className="hidden flex-col gap-4 md:flex">
        <div className="space-y-1">
          <SectionTitle>Mobile preview</SectionTitle>
          <p className="text-muted-foreground max-w-prose text-sm">
            Below 768px the same component switches to this layout on its own.
            It shares state with the table above. In this preview, drawers open
            from the bottom of the window.
          </p>
        </div>
        <div className="border-foreground/80 mx-auto h-[780px] w-[390px] overflow-hidden rounded-[2.75rem] border-[10px] shadow-xl">
          <DiagnosisDemo
            layout="mobile"
            className="h-full"
            value={value}
            onChange={setValue}
          />
        </div>
      </section>
    </div>
  );
}
