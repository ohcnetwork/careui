import * as React from "react";
import { format } from "date-fns";
import {
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  Check,
  ChevronDown,
  CornerDownRight,
  FlaskRound,
  Layers,
  MapPin,
  Printer,
  QrCode,
  Receipt,
  ScanLine,
  Search,
  Settings2,
  TestTube,
  TriangleAlert,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { Alert, AlertAction, AlertTitle } from "@/components/ui/alert";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Filters,
  type Filter,
  type FilterFieldConfig,
} from "@/components/ui/filters";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Kbd } from "@/components/ui/kbd";
import { Label } from "@/components/ui/label";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Progress } from "@/components/ui/progress";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TagSelector } from "@/components/ui/tag-selector";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

// ─── Specimen definitions ─────────────────────────────────────────────────────
//
// What a collector needs to know about each container: what it is called at
// the counter, its cap, where it goes, how much to draw, and how to handle it.
// The list API does not carry any of this; the sheet works it out from the
// service's activity definition when it opens.

/** How a specimen is taken. Picks the default body site and method. */
type CollectionKind =
  | "culture"
  | "venous"
  | "capillary"
  | "arterial"
  | "urine"
  | "stool"
  | "sputum"
  | "resp"
  | "swab"
  | "fluid"
  | "tissue"
  | "card"
  | "slide"
  | "dry"
  | "aliquot"
  | "breath"
  | "saliva"
  | "self";

type ContainerShape =
  | "culture"
  | "tube"
  | "micro"
  | "syringe"
  | "bag"
  | "capillary"
  | "cup"
  | "can"
  | "vtm"
  | "trap"
  | "jar"
  | "swab"
  | "card"
  | "slide"
  | "envelope";

interface ContainerType {
  key: string;
  /** What collectors at the counter call it. */
  name: string;
  /** Printed on the label: EDTA, SST, FL… */
  short: string;
  capLabel: string;
  cap: BadgeVariant;
  /** Drawing used in the containers list. */
  shape: ContainerShape;
  /** Tailwind palette fill for the cap or contents, nearest to the real cap. */
  fill: string;
  kind: CollectionKind;
  additive: string;
  /** Order of draw. Lower draws first. */
  order: number;
  defaultQty: number;
  /** In the first unit. Below this the sample is short. */
  minQty: number;
  /** The first unit is the default. */
  units: readonly string[];
  lab: string;
  examples: readonly string[];
  /** The patient takes the container away and brings it back. */
  takeHome?: boolean;
  /** Shown as the notes placeholder. */
  handling: string;
  /** Overrides the collection kind's default method or body site. */
  method?: string;
  site?: string;
}

// prettier-ignore
const CONTAINER_TYPES = [
  // Blood: vacuum tubes
  { key: "bc_aer", name: "Culture bottle, aerobic", short: "BC-A", capLabel: "Blue cap", cap: "blue", shape: "culture", fill: "fill-blue-500", kind: "culture", additive: "Aerobic broth with resin", order: 1, defaultQty: 10, minQty: 8, units: ["mL"], lab: "Microbiology", examples: ["Blood culture"], handling: "8 to 10 mL. Wipe the septum with alcohol and let it dry." },
  { key: "bc_ana", name: "Culture bottle, anaerobic", short: "BC-AN", capLabel: "Purple cap", cap: "violet", shape: "culture", fill: "fill-violet-600", kind: "culture", additive: "Anaerobic broth", order: 2, defaultQty: 10, minQty: 8, units: ["mL"], lab: "Microbiology", examples: ["Blood culture"], handling: "Fill after the aerobic bottle. Do not let air into it." },
  { key: "bc_paed", name: "Culture bottle, paediatric", short: "BC-P", capLabel: "Pink cap", cap: "pink", shape: "culture", fill: "fill-pink-400", kind: "culture", additive: "Paediatric broth with resin", order: 3, defaultQty: 2, minQty: 1, units: ["mL"], lab: "Microbiology", examples: ["Neonatal sepsis screen"], handling: "1 to 3 mL. Do not overfill." },
  { key: "bc_myco", name: "Myco / fungal culture bottle", short: "BC-MF", capLabel: "Red cap", cap: "red", shape: "culture", fill: "fill-red-600", kind: "culture", additive: "Lytic broth", order: 4, defaultQty: 5, minQty: 3, units: ["mL"], lab: "Microbiology", examples: ["Fungal culture", "AFB culture"], handling: "3 to 5 mL. Keep at room temperature." },
  { key: "sps", name: "SPS culture tube", short: "SPS", capLabel: "Yellow cap", cap: "yellow", shape: "tube", fill: "fill-yellow-400", kind: "culture", additive: "Sodium polyanethol sulfonate", order: 5, defaultQty: 8, minQty: 6, units: ["mL"], lab: "Microbiology", examples: ["Blood culture"], handling: "Invert 8 times. Send within 2 hours." },
  { key: "lightblue", name: "Citrate vial", short: "CIT", capLabel: "Light blue cap", cap: "sky", shape: "tube", fill: "fill-sky-300", kind: "venous", additive: "3.2% sodium citrate", order: 7, defaultQty: 2.7, minQty: 2.4, units: ["mL"], lab: "Haematology", examples: ["PT/INR", "aPTT", "D-dimer"], handling: "Fill to the line: 9:1 blood to citrate." },
  { key: "black", name: "ESR vial", short: "ESR", capLabel: "Black cap", cap: "neutral", shape: "tube", fill: "fill-neutral-800", kind: "venous", additive: "3.8% sodium citrate", order: 9, defaultQty: 1.6, minQty: 1.2, units: ["mL"], lab: "Haematology", examples: ["ESR"], handling: "Fill to the line: 4:1 blood to citrate." },
  { key: "discard", name: "Discard tube", short: "DIS", capLabel: "Clear cap", cap: "neutral", shape: "tube", fill: "fill-slate-200", kind: "venous", additive: "None", order: 6, defaultQty: 1, minQty: 0.5, units: ["mL"], lab: "Not sent", examples: ["Butterfly line prime"], handling: "Draw before the citrate vial with a butterfly set, then discard." },
  { key: "ctad", name: "CTAD vial", short: "CTAD", capLabel: "Light blue cap", cap: "sky", shape: "tube", fill: "fill-sky-200", kind: "venous", additive: "Citrate, theophylline, adenosine, dipyridamole", order: 8, defaultQty: 2.7, minQty: 2.4, units: ["mL"], lab: "Haematology", examples: ["Platelet function"], handling: "Fill to the line. Keep out of direct light." },
  { key: "red", name: "Plain vial", short: "PLN", capLabel: "Red cap", cap: "red", shape: "tube", fill: "fill-red-500", kind: "venous", additive: "Clot activator", order: 10, defaultQty: 5, minQty: 3, units: ["mL"], lab: "Biochemistry", examples: ["Serology", "Drug levels"], handling: "Let it clot upright for 30 minutes before sending." },
  { key: "gold", name: "SST vial", short: "SST", capLabel: "Yellow cap", cap: "amber", shape: "tube", fill: "fill-amber-400", kind: "venous", additive: "Clot activator and gel", order: 11, defaultQty: 5, minQty: 3, units: ["mL"], lab: "Biochemistry", examples: ["LFT", "KFT", "Lipid profile"], handling: "Invert 5 times. Let it clot upright for 30 minutes." },
  { key: "orange", name: "Rapid serum vial", short: "RST", capLabel: "Orange cap", cap: "orange", shape: "tube", fill: "fill-orange-400", kind: "venous", additive: "Thrombin", order: 12, defaultQty: 4, minQty: 3, units: ["mL"], lab: "Biochemistry", examples: ["Troponin", "Stat chemistry"], handling: "Invert 5 times. Clots in 5 minutes." },
  { key: "trace_serum", name: "Trace element serum vial", short: "TE-S", capLabel: "Royal blue cap", cap: "blue", shape: "tube", fill: "fill-blue-900", kind: "venous", additive: "None", order: 13, defaultQty: 6, minQty: 4, units: ["mL"], lab: "Biochemistry", examples: ["Zinc", "Copper"], handling: "Use a trace-element-free needle." },
  { key: "green", name: "Heparin vial", short: "HEP", capLabel: "Green cap", cap: "green", shape: "tube", fill: "fill-green-600", kind: "venous", additive: "Lithium heparin", order: 14, defaultQty: 4, minQty: 2, units: ["mL"], lab: "Biochemistry", examples: ["Ammonia", "Electrolytes"], handling: "Invert 8 times. Send on ice for ammonia." },
  { key: "darkgreen", name: "Sodium heparin vial", short: "NaHEP", capLabel: "Dark green cap", cap: "green", shape: "tube", fill: "fill-green-800", kind: "venous", additive: "Sodium heparin", order: 15, defaultQty: 4, minQty: 3, units: ["mL"], lab: "Cytogenetics", examples: ["Karyotype"], handling: "Invert 8 times. Do not refrigerate." },
  { key: "mint", name: "Heparin gel vial (PST)", short: "PST", capLabel: "Light green cap", cap: "lime", shape: "tube", fill: "fill-emerald-200", kind: "venous", additive: "Lithium heparin and gel", order: 16, defaultQty: 4, minQty: 3, units: ["mL"], lab: "Biochemistry", examples: ["Electrolytes", "Cardiac markers"], handling: "Invert 8 times. Spin within 2 hours." },
  { key: "lavender", name: "EDTA vial", short: "EDTA", capLabel: "Violet cap", cap: "violet", shape: "tube", fill: "fill-violet-400", kind: "venous", additive: "K2 EDTA", order: 17, defaultQty: 3, minQty: 1, units: ["mL"], lab: "Haematology", examples: ["CBC", "HbA1c"], handling: "Invert 8 times. Do not shake." },
  { key: "pink", name: "Blood bank vial", short: "BB", capLabel: "Pink cap", cap: "pink", shape: "tube", fill: "fill-pink-300", kind: "venous", additive: "K2 EDTA", order: 18, defaultQty: 6, minQty: 4, units: ["mL"], lab: "Blood bank", examples: ["Grouping", "Cross-match"], handling: "Write name, date and your initials on it by hand too." },
  { key: "royalblue", name: "Trace element vial", short: "TE", capLabel: "Royal blue cap", cap: "blue", shape: "tube", fill: "fill-blue-700", kind: "venous", additive: "K2 EDTA", order: 19, defaultQty: 6, minQty: 4, units: ["mL"], lab: "Biochemistry", examples: ["Zinc", "Selenium"], handling: "Use a trace-element-free needle." },
  { key: "tan", name: "Lead vial", short: "PB", capLabel: "Tan cap", cap: "amber", shape: "tube", fill: "fill-amber-600/60", kind: "venous", additive: "K2 EDTA", order: 20, defaultQty: 3, minQty: 2, units: ["mL"], lab: "Biochemistry", examples: ["Blood lead"], handling: "Invert 8 times." },
  { key: "white", name: "PPT vial", short: "PPT", capLabel: "White cap", cap: "neutral", shape: "tube", fill: "fill-stone-200", kind: "venous", additive: "K2 EDTA and gel", order: 21, defaultQty: 5, minQty: 4, units: ["mL"], lab: "Molecular lab", examples: ["HIV viral load", "HBV DNA"], handling: "Spin within 6 hours." },
  { key: "k3edta", name: "EDTA vial (K3, liquid)", short: "K3", capLabel: "Violet cap", cap: "violet", shape: "tube", fill: "fill-violet-500", kind: "venous", additive: "K3 EDTA, liquid", order: 22, defaultQty: 3, minQty: 1, units: ["mL"], lab: "Haematology", examples: ["CBC"], handling: "Invert 8 times." },
  { key: "grey", name: "Fluoride vial", short: "FL", capLabel: "Grey cap", cap: "neutral", shape: "tube", fill: "fill-gray-400", kind: "venous", additive: "Sodium fluoride and potassium oxalate", order: 23, defaultQty: 2, minQty: 1, units: ["mL"], lab: "Biochemistry", examples: ["FBS", "PPBS", "Lactate"], handling: "Invert 8 times. Note the time of the last meal." },
  { key: "oxalate", name: "Fluoride-oxalate vial", short: "FLOX", capLabel: "Grey cap", cap: "neutral", shape: "tube", fill: "fill-gray-500", kind: "venous", additive: "Sodium fluoride and oxalate", order: 24, defaultQty: 2, minQty: 1, units: ["mL"], lab: "Biochemistry", examples: ["Glucose", "Alcohol"], handling: "Invert 8 times." },
  { key: "acd", name: "ACD vial", short: "ACD", capLabel: "Pale yellow cap", cap: "yellow", shape: "tube", fill: "fill-yellow-300", kind: "venous", additive: "Acid citrate dextrose", order: 25, defaultQty: 8.5, minQty: 6, units: ["mL"], lab: "Molecular lab", examples: ["HLA typing"], handling: "Invert 8 times. Keep at room temperature." },
  // Blood: other
  { key: "micro_edta", name: "Microtainer EDTA", short: "µEDTA", capLabel: "Violet cap", cap: "violet", shape: "micro", fill: "fill-violet-400", kind: "capillary", additive: "K2 EDTA", order: 28, defaultQty: 0.5, minQty: 0.25, units: ["mL", "µL"], lab: "Haematology", examples: ["CBC"], handling: "Fill between the two lines. Mix gently 10 times." },
  { key: "micro_sst", name: "Microtainer SST", short: "µSST", capLabel: "Yellow cap", cap: "amber", shape: "micro", fill: "fill-amber-400", kind: "capillary", additive: "Clot activator and gel", order: 29, defaultQty: 0.5, minQty: 0.25, units: ["mL", "µL"], lab: "Biochemistry", examples: ["Bilirubin"], handling: "Fill after the EDTA microtainer. Keep out of light for bilirubin." },
  { key: "abg", name: "ABG syringe", short: "ABG", capLabel: "Blue cap", cap: "sky", shape: "syringe", fill: "fill-blue-400", kind: "arterial", additive: "Balanced lithium heparin", order: 26, defaultQty: 1, minQty: 0.5, units: ["mL"], lab: "Critical care", examples: ["Blood gas"], handling: "Expel air, cap it and send on ice within 15 minutes." },
  { key: "blood_bag", name: "Blood bag (donation)", short: "BAG", capLabel: "Red label", cap: "red", shape: "bag", fill: "fill-red-600", kind: "venous", additive: "CPDA-1", order: 40, defaultQty: 350, minQty: 300, units: ["mL"], lab: "Blood bank", examples: ["Whole blood donation"], handling: "Rock the bag gently while it fills. Seal the tubing." },
  { key: "cap_hct", name: "Capillary tube", short: "CAP", capLabel: "Red band", cap: "red", shape: "capillary", fill: "fill-red-500", kind: "capillary", additive: "Sodium heparin", order: 27, defaultQty: 0.07, minQty: 0.05, units: ["mL", "µL"], lab: "Haematology", examples: ["Haematocrit", "Bilirubin"], handling: "Fill to three quarters. Seal one end with clay." },
  { key: "cord", name: "Cord blood set", short: "CORD", capLabel: "Pink cap", cap: "pink", shape: "tube", fill: "fill-pink-600", kind: "venous", additive: "K2 EDTA and plain", order: 41, defaultQty: 3, minQty: 2, units: ["mL"], lab: "Blood bank", examples: ["Cord blood group", "Coombs test"], handling: "Draw from the placental end of the cord.", method: "Cord blood draw", site: "Umbilical cord, placental end" },
  { key: "salivette", name: "Saliva collection tube", short: "SAL", capLabel: "Teal cap", cap: "teal", shape: "tube", fill: "fill-teal-500", kind: "saliva", additive: "None", order: 42, defaultQty: 1, minQty: 0.5, units: ["mL"], lab: "Biochemistry", examples: ["Salivary cortisol"], handling: "No food, drink or brushing for 30 minutes before." },
  // Urine
  { key: "urine", name: "Urine container", short: "URC", capLabel: "Yellow cap", cap: "yellow", shape: "cup", fill: "fill-yellow-400", kind: "urine", additive: "None", order: 50, defaultQty: 30, minQty: 10, units: ["mL"], lab: "Clinical pathology", examples: ["Urine routine", "Urine culture"], takeHome: true, handling: "Midstream sample. Fill to the 30 mL mark." },
  { key: "urine24", name: "24-hour urine can", short: "U24", capLabel: "Amber can", cap: "amber", shape: "can", fill: "fill-amber-500", kind: "urine", additive: "Preservative as per test", order: 51, defaultQty: 1800, minQty: 500, units: ["mL", "L"], lab: "Biochemistry", examples: ["24-hour protein", "Creatinine clearance"], takeHome: true, handling: "Discard the first void. Collect every void for 24 hours. Keep cool.", method: "24-hour collection" },
  { key: "urine_boric", name: "Urine culture tube", short: "UCB", capLabel: "Grey cap", cap: "neutral", shape: "tube", fill: "fill-gray-500", kind: "urine", additive: "Boric acid", order: 52, defaultQty: 10, minQty: 3, units: ["mL"], lab: "Microbiology", examples: ["Urine culture"], takeHome: true, handling: "Fill to the line. Boric acid holds it for 48 hours." },
  { key: "urine_tube", name: "Urine vacuum tube", short: "UVT", capLabel: "Yellow cap", cap: "yellow", shape: "tube", fill: "fill-yellow-300", kind: "urine", additive: "None", order: 53, defaultQty: 10, minQty: 4, units: ["mL"], lab: "Clinical pathology", examples: ["Urine routine"], handling: "Fill from the cup through its built-in straw." },
  { key: "urine_bag", name: "Paediatric urine bag", short: "UBG", capLabel: "Clear bag", cap: "yellow", shape: "bag", fill: "fill-yellow-400", kind: "urine", additive: "None", order: 54, defaultQty: 10, minQty: 3, units: ["mL"], lab: "Clinical pathology", examples: ["Urine routine"], handling: "Clean and dry the skin. Check the bag every 15 minutes.", method: "Paediatric bag" },
  // Stool
  { key: "stool", name: "Stool container", short: "STL", capLabel: "Brown cap", cap: "amber", shape: "cup", fill: "fill-amber-700", kind: "stool", additive: "None", order: 60, defaultQty: 1, minQty: 1, units: ["g", "mL"], lab: "Microbiology", examples: ["Stool routine", "Occult blood"], takeHome: true, handling: "A spoonful, the size of a peanut. Keep urine out of it." },
  { key: "cary_blair", name: "Cary-Blair transport", short: "CB", capLabel: "Orange cap", cap: "orange", shape: "tube", fill: "fill-orange-500", kind: "stool", additive: "Cary-Blair medium", order: 61, defaultQty: 1, minQty: 1, units: ["g", "mL"], lab: "Microbiology", examples: ["Stool culture"], takeHome: true, handling: "Add stool up to the fill line. Do not overfill." },
  { key: "stool_formalin", name: "Stool O&P vial", short: "O&P", capLabel: "Green cap", cap: "green", shape: "cup", fill: "fill-lime-700", kind: "stool", additive: "10% formalin", order: 62, defaultQty: 1, minQty: 1, units: ["g", "mL"], lab: "Microbiology", examples: ["Ova and parasites"], takeHome: true, handling: "Add stool to the line and mix it into the formalin." },
  // Respiratory
  { key: "sputum", name: "Sputum container", short: "SPT", capLabel: "Teal cap", cap: "teal", shape: "cup", fill: "fill-teal-600", kind: "sputum", additive: "None", order: 70, defaultQty: 3, minQty: 1, units: ["mL"], lab: "Microbiology", examples: ["CBNAAT", "AFB smear"], takeHome: true, handling: "Rinse the mouth with water, then a deep cough. Not saliva." },
  { key: "vtm", name: "VTM tube", short: "VTM", capLabel: "Orange cap", cap: "orange", shape: "vtm", fill: "fill-orange-600", kind: "resp", additive: "Viral transport medium", order: 71, defaultQty: 1, minQty: 1, units: ["swab"], lab: "Molecular lab", examples: ["Influenza", "SARS-CoV-2"], handling: "Break the swab at the line and close tightly. Keep at 2 to 8 °C." },
  { key: "trap", name: "Mucus trap", short: "TRP", capLabel: "Teal cap", cap: "teal", shape: "trap", fill: "fill-teal-600", kind: "sputum", additive: "None", order: 72, defaultQty: 2, minQty: 1, units: ["mL"], lab: "Microbiology", examples: ["Tracheal aspirate culture"], handling: "Keep upright. Seal both suction ports.", method: "Endotracheal aspirate" },
  { key: "bal", name: "BAL container", short: "BAL", capLabel: "Teal cap", cap: "teal", shape: "jar", fill: "fill-slate-400", kind: "sputum", additive: "None", order: 73, defaultQty: 20, minQty: 10, units: ["mL"], lab: "Microbiology", examples: ["BAL culture", "Cytology"], handling: "Send within 1 hour.", method: "Bronchoalveolar lavage" },
  { key: "breath", name: "Urea breath test kit", short: "UBT", capLabel: "Blue label", cap: "blue", shape: "bag", fill: "fill-blue-300", kind: "breath", additive: "None", order: 74, defaultQty: 2, minQty: 2, units: ["bags"], lab: "Gastroenterology", examples: ["H. pylori breath test"], handling: "Fasting 6 hours. Collect the baseline and 30-minute bags." },
  // Swabs & genital
  { key: "swab", name: "Culture swab", short: "SWB", capLabel: "Blue cap", cap: "sky", shape: "swab", fill: "fill-sky-500", kind: "swab", additive: "Amies gel", order: 80, defaultQty: 1, minQty: 1, units: ["swab"], lab: "Microbiology", examples: ["Throat culture", "Wound culture"], handling: "Rotate the swab firmly. Put it straight into the gel." },
  { key: "semen", name: "Semen container", short: "SEM", capLabel: "White cap", cap: "neutral", shape: "cup", fill: "fill-stone-300", kind: "self", additive: "None", order: 81, defaultQty: 2, minQty: 1.5, units: ["mL"], lab: "Clinical pathology", examples: ["Semen analysis"], takeHome: true, handling: "3 to 5 days of abstinence. Bring it within 1 hour, kept warm." },
  { key: "eswab", name: "Flocked swab, liquid Amies", short: "ESW", capLabel: "Yellow cap", cap: "amber", shape: "swab", fill: "fill-yellow-500", kind: "swab", additive: "Liquid Amies", order: 82, defaultQty: 1, minQty: 1, units: ["swab"], lab: "Microbiology", examples: ["Wound culture", "MRSA screen"], handling: "Break the shaft at the line. Close tightly.", method: "Flocked swab" },
  { key: "charcoal", name: "Charcoal swab", short: "CHS", capLabel: "Black cap", cap: "neutral", shape: "swab", fill: "fill-neutral-700", kind: "swab", additive: "Amies with charcoal", order: 83, defaultQty: 1, minQty: 1, units: ["swab"], lab: "Microbiology", examples: ["Gonococcal culture"], handling: "Push the swab to the bottom of the gel." },
  { key: "dry_swab", name: "Dry sterile swab", short: "DSW", capLabel: "White cap", cap: "neutral", shape: "swab", fill: "fill-stone-100", kind: "swab", additive: "None", order: 84, defaultQty: 1, minQty: 1, units: ["swab"], lab: "Microbiology", examples: ["Rapid antigen tests"], handling: "Test within 1 hour, or put it in transport medium." },
  { key: "ct_ng", name: "CT/NG NAAT kit", short: "CTNG", capLabel: "Indigo cap", cap: "indigo", shape: "vtm", fill: "fill-indigo-500", kind: "swab", additive: "NAAT transport medium", order: 85, defaultQty: 1, minQty: 1, units: ["swab"], lab: "Molecular lab", examples: ["Chlamydia / gonorrhoea NAAT"], handling: "Break the swab at the score line. Keep the liquid in the tube." },
  // Fluids & aspirates
  { key: "csf", name: "CSF tubes (set of 3)", short: "CSF", capLabel: "White cap", cap: "neutral", shape: "tube", fill: "fill-stone-100", kind: "fluid", additive: "None", order: 90, defaultQty: 3, minQty: 1, units: ["mL"], lab: "Microbiology", examples: ["CSF culture", "Cell count", "Protein"], handling: "Number the tubes 1 to 3 in order. Send at once; do not refrigerate.", method: "Lumbar puncture", site: "Lumbar spine, L3–L4" },
  { key: "fluid", name: "Body fluid container", short: "FLD", capLabel: "Yellow cap", cap: "yellow", shape: "jar", fill: "fill-amber-200", kind: "fluid", additive: "None", order: 91, defaultQty: 20, minQty: 10, units: ["mL"], lab: "Clinical pathology", examples: ["Pleural fluid", "Ascitic fluid"], handling: "Write the fluid type and site on the request." },
  { key: "fluid_hep", name: "Fluid heparin tube", short: "FHEP", capLabel: "Green cap", cap: "green", shape: "tube", fill: "fill-green-600", kind: "fluid", additive: "Lithium heparin", order: 92, defaultQty: 5, minQty: 3, units: ["mL"], lab: "Clinical pathology", examples: ["Cell count", "Fluid chemistry"], handling: "Invert 8 times." },
  { key: "fluid_bc", name: "Fluid in culture bottle", short: "FBC", capLabel: "Blue cap", cap: "blue", shape: "culture", fill: "fill-blue-500", kind: "fluid", additive: "Aerobic broth", order: 93, defaultQty: 10, minQty: 5, units: ["mL"], lab: "Microbiology", examples: ["Fluid culture"], handling: "Inoculate at the bedside. Wipe the septum with alcohol first." },
  { key: "pus", name: "Pus aspirate syringe", short: "PUS", capLabel: "Yellow cap", cap: "amber", shape: "syringe", fill: "fill-amber-300", kind: "fluid", additive: "None", order: 94, defaultQty: 2, minQty: 1, units: ["mL"], lab: "Microbiology", examples: ["Pus culture"], handling: "Expel air and cap the syringe. Never send it with the needle.", site: "Abscess" },
  { key: "gastric", name: "Gastric aspirate container", short: "GAS", capLabel: "Khaki cap", cap: "amber", shape: "jar", fill: "fill-yellow-600", kind: "fluid", additive: "None", order: 95, defaultQty: 5, minQty: 2, units: ["mL"], lab: "Microbiology", examples: ["AFB in children"], handling: "Early morning, before feeds. Neutralise within 1 hour.", method: "Gastric aspiration", site: "Stomach" },
  { key: "pd_bag", name: "Dialysate bag sample", short: "PD", capLabel: "Green label", cap: "lime", shape: "bag", fill: "fill-lime-200", kind: "fluid", additive: "None", order: 96, defaultQty: 50, minQty: 20, units: ["mL"], lab: "Microbiology", examples: ["PD fluid culture", "Cell count"], handling: "Use the first cloudy bag. Mix the bag before sampling.", method: "From PD bag", site: "Peritoneal cavity" },
  // Tissue & cytology
  { key: "formalin", name: "Biopsy jar", short: "BX", capLabel: "White cap", cap: "neutral", shape: "jar", fill: "fill-slate-300", kind: "tissue", additive: "10% neutral buffered formalin", order: 100, defaultQty: 1, minQty: 1, units: ["piece"], lab: "Histopathology", examples: ["Biopsy"], handling: "Formalin 10 times the tissue volume. Close the lid tightly." },
  { key: "lbc", name: "LBC vial", short: "LBC", capLabel: "Teal cap", cap: "teal", shape: "tube", fill: "fill-teal-400", kind: "tissue", additive: "Preservative fluid", order: 101, defaultQty: 1, minQty: 1, units: ["sample"], lab: "Cytology", examples: ["Pap smear (LBC)"], handling: "Rinse the brush in the vial 10 times, then discard it.", method: "Brush cytology", site: "Cervix" },
  { key: "saline_tissue", name: "Tissue in saline", short: "TSL", capLabel: "Light blue cap", cap: "sky", shape: "jar", fill: "fill-sky-200", kind: "tissue", additive: "Sterile saline", order: 102, defaultQty: 1, minQty: 1, units: ["piece"], lab: "Microbiology", examples: ["Tissue culture", "TB culture"], handling: "No formalin. Send within 1 hour." },
  { key: "rpmi", name: "RPMI transport tube", short: "RPMI", capLabel: "Pink cap", cap: "pink", shape: "tube", fill: "fill-rose-300", kind: "tissue", additive: "RPMI medium", order: 103, defaultQty: 1, minQty: 1, units: ["piece"], lab: "Haematology", examples: ["Flow cytometry"], handling: "Keep at 2 to 8 °C. Do not freeze.", site: "Lymph node" },
  { key: "glutaraldehyde", name: "Glutaraldehyde vial", short: "GLU", capLabel: "Olive cap", cap: "lime", shape: "micro", fill: "fill-lime-800", kind: "tissue", additive: "2.5% glutaraldehyde", order: 104, defaultQty: 1, minQty: 1, units: ["piece"], lab: "Histopathology", examples: ["Renal biopsy for EM"], handling: "Cut into 1 mm cubes. Keep cold.", site: "Kidney" },
  { key: "bm_set", name: "Bone marrow set", short: "BM", capLabel: "Brown cap", cap: "orange", shape: "jar", fill: "fill-orange-700", kind: "tissue", additive: "EDTA, heparin and formalin", order: 105, defaultQty: 1, minQty: 1, units: ["set"], lab: "Haematology", examples: ["Aspirate", "Trephine biopsy"], handling: "Make the slides at the bedside. Fill the EDTA tube first.", method: "Bone marrow aspiration", site: "Posterior iliac crest" },
  { key: "cytolyt", name: "Cytology fixative vial", short: "CYT", capLabel: "Blue cap", cap: "blue", shape: "tube", fill: "fill-sky-600", kind: "tissue", additive: "Methanol-based fixative", order: 106, defaultQty: 1, minQty: 1, units: ["sample"], lab: "Cytology", examples: ["FNAC", "Fluid cytology"], handling: "Rinse the needle in the fixative.", method: "Fine needle aspiration", site: "Lymph node" },
  // Slides, cards & envelopes
  { key: "dbs", name: "Dried blood spot card", short: "DBS", capLabel: "Red circles", cap: "red", shape: "card", fill: "fill-red-500", kind: "card", additive: "Filter paper", order: 110, defaultQty: 5, minQty: 4, units: ["spots"], lab: "Newborn screening", examples: ["Newborn screening"], handling: "Fill each circle from one side. Dry flat for 3 hours, out of sunlight." },
  { key: "slide", name: "Glass slides", short: "SLD", capLabel: "Frosted end", cap: "sky", shape: "slide", fill: "fill-blue-200", kind: "slide", additive: "None", order: 111, defaultQty: 2, minQty: 1, units: ["slides"], lab: "Haematology", examples: ["Malaria smear", "Peripheral smear"], handling: "One thick and one thin smear. Air dry; do not heat." },
  { key: "envelope", name: "Paper envelope", short: "ENV", capLabel: "Brown paper", cap: "amber", shape: "envelope", fill: "fill-amber-200", kind: "dry", additive: "None", order: 113, defaultQty: 1, minQty: 1, units: ["sample"], lab: "Microbiology", examples: ["Nail clippings", "Skin scrapings"], handling: "Fold the paper. No plastic bag; it holds moisture." },
  { key: "fta", name: "FTA card", short: "FTA", capLabel: "Blue circles", cap: "blue", shape: "card", fill: "fill-blue-400", kind: "card", additive: "FTA matrix", order: 112, defaultQty: 2, minQty: 1, units: ["spots"], lab: "Molecular lab", examples: ["DNA testing"], handling: "Air dry for 1 hour. Store in the pouch with desiccant." },
  // Aliquot & transport
  { key: "cryovial", name: "Cryovial", short: "CRY", capLabel: "Blue cap", cap: "blue", shape: "micro", fill: "fill-blue-400", kind: "aliquot", additive: "None", order: 120, defaultQty: 1, minQty: 0.5, units: ["mL", "µL"], lab: "Biorepository", examples: ["Frozen serum"], handling: "Fill to 80% at most. Freeze upright." },
  { key: "eppendorf", name: "Microcentrifuge tube", short: "MCT", capLabel: "Clear cap", cap: "neutral", shape: "micro", fill: "fill-neutral-100", kind: "aliquot", additive: "None", order: 121, defaultQty: 1, minQty: 0.2, units: ["mL", "µL"], lab: "Molecular lab", examples: ["PCR aliquot"], handling: "Snap the lid fully shut." },
  { key: "aliquot", name: "Aliquot / transfer tube", short: "ALQ", capLabel: "Clear cap", cap: "neutral", shape: "tube", fill: "fill-slate-200", kind: "aliquot", additive: "None", order: 122, defaultQty: 2, minQty: 0.5, units: ["mL"], lab: "Send-out lab", examples: ["Send-out tests"], handling: "Label before you pour. Write the sample type." },
  { key: "transport_bag", name: "Biohazard transport bag", short: "BIO", capLabel: "Red print", cap: "red", shape: "bag", fill: "fill-red-400", kind: "aliquot", additive: "None", order: 123, defaultQty: 1, minQty: 1, units: ["bag"], lab: "Transport", examples: ["Outside lab"], handling: "Request form in the outer pocket, never in with the samples." },
] as const satisfies readonly ContainerType[];

type ContainerKey = (typeof CONTAINER_TYPES)[number]["key"];

const CONTAINER_BY_KEY: Record<ContainerKey, ContainerType> =
  Object.fromEntries(CONTAINER_TYPES.map((type) => [type.key, type])) as Record<
    string,
    ContainerType
  >;

interface CollectionDefaults {
  method: string;
  methods: readonly string[];
  /** `null` when the specimen has no body site (urine, stool…). */
  site: string | null;
  sites: readonly string[];
}

const VENOUS_DEFAULTS: CollectionDefaults = {
  method: "Venepuncture",
  methods: [
    "Venepuncture",
    "Butterfly set",
    "From peripheral cannula",
    "From central line",
  ],
  site: "Antecubital fossa, left",
  sites: [
    "Antecubital fossa, left",
    "Antecubital fossa, right",
    "Dorsum of hand, left",
    "Dorsum of hand, right",
    "Femoral vein",
  ],
};

const CAPILLARY_SITES = [
  "Heel, lateral",
  "Heel, medial",
  "Finger, ring, left",
  "Finger, ring, right",
];

const COLLECTION_DEFAULTS: Record<CollectionKind, CollectionDefaults> = {
  culture: VENOUS_DEFAULTS,
  venous: VENOUS_DEFAULTS,
  capillary: {
    method: "Capillary puncture",
    methods: ["Capillary puncture"],
    site: "Heel, lateral",
    sites: CAPILLARY_SITES,
  },
  arterial: {
    method: "Arterial puncture",
    methods: ["Arterial puncture", "From arterial line"],
    site: "Radial artery, left",
    sites: [
      "Radial artery, left",
      "Radial artery, right",
      "Brachial artery",
      "Femoral artery",
    ],
  },
  urine: {
    method: "Midstream clean catch",
    methods: [
      "Midstream clean catch",
      "First morning void",
      "Catheter sample",
      "Suprapubic aspirate",
      "Paediatric bag",
      "24-hour collection",
    ],
    site: null,
    sites: [],
  },
  stool: {
    method: "Passed stool",
    methods: ["Passed stool", "Rectal swab"],
    site: null,
    sites: [],
  },
  sputum: {
    method: "Expectorated, early morning",
    methods: [
      "Expectorated, early morning",
      "Induced sputum",
      "Endotracheal aspirate",
      "Bronchoalveolar lavage",
    ],
    site: null,
    sites: [],
  },
  resp: {
    method: "Nasopharyngeal swab",
    methods: ["Nasopharyngeal swab", "Oropharyngeal swab", "Nasal swab"],
    site: "Nasopharynx",
    sites: ["Nasopharynx", "Oropharynx", "Anterior nares"],
  },
  swab: {
    method: "Swab",
    methods: ["Swab", "Flocked swab"],
    site: "Throat",
    sites: [
      "Throat",
      "Wound",
      "Nose",
      "Ear",
      "Eye",
      "Endocervix",
      "Urethra",
      "Rectum",
    ],
  },
  fluid: {
    method: "Aspiration",
    methods: [
      "Aspiration",
      "Lumbar puncture",
      "Pleural tap",
      "Ascitic tap",
      "Joint aspiration",
      "From drain",
      "From PD bag",
      "Gastric aspiration",
    ],
    site: "Pleural cavity",
    sites: [
      "Pleural cavity",
      "Peritoneal cavity",
      "Lumbar spine, L3–L4",
      "Knee joint",
      "Abscess",
      "Stomach",
    ],
  },
  tissue: {
    method: "Biopsy",
    methods: [
      "Biopsy",
      "Excision",
      "Fine needle aspiration",
      "Brush cytology",
      "Bone marrow aspiration",
    ],
    site: "Skin",
    sites: [
      "Skin",
      "Lymph node",
      "Cervix",
      "Kidney",
      "Liver",
      "Posterior iliac crest",
    ],
  },
  card: {
    method: "Capillary puncture",
    methods: ["Capillary puncture", "From EDTA blood"],
    site: "Heel, lateral",
    sites: CAPILLARY_SITES,
  },
  slide: {
    method: "Thick and thin smear",
    methods: ["Thick and thin smear", "Smear from EDTA blood"],
    site: "Finger, ring, left",
    sites: CAPILLARY_SITES,
  },
  dry: {
    method: "Clipping",
    methods: ["Clipping", "Scraping", "Hair pluck"],
    site: "Toenail",
    sites: ["Toenail", "Fingernail", "Skin", "Scalp"],
  },
  aliquot: {
    method: "Aliquot from primary tube",
    methods: ["Aliquot from primary tube", "Pour-off"],
    site: null,
    sites: [],
  },
  breath: {
    method: "Exhaled breath",
    methods: ["Exhaled breath"],
    site: null,
    sites: [],
  },
  saliva: {
    method: "Passive drool",
    methods: ["Passive drool", "Chewed swab"],
    site: null,
    sites: [],
  },
  self: {
    method: "Self-collected",
    methods: ["Self-collected", "Collected at the counter"],
    site: null,
    sites: [],
  },
};

const UNIT_FACTOR: Record<string, number> = { L: 1000, mL: 1, µL: 0.001 };

// ─── Service definitions ──────────────────────────────────────────────────────

type ServiceCategory = "Laboratory" | "Imaging" | "Procedure" | "Therapy";

interface ServiceDef {
  name: string;
  /** Used in notices and on labels: CBC, FBS… */
  short?: string;
  /** From the activity definition. */
  description: string;
  category: ServiceCategory;
  /** Missing when the service needs no specimen. */
  container?: ContainerKey;
  /**
   * `required`: the test can't run without fasting (FBS).
   * `preferred`: it runs, but is reported as non-fasting (lipid profile).
   */
  fasting?: "required" | "preferred";
  /** Label shows an ICTC code instead of the patient's name. */
  confidential?: boolean;
  /** Overrides the container's default body site or method. */
  site?: string;
  method?: string;
  /** Send on ice: ammonia, lactate. */
  onIce?: boolean;
}

const SERVICES = {
  ptinr: {
    name: "PT/INR",
    description: "Prothrombin time with international normalised ratio",
    category: "Laboratory",
    container: "lightblue",
  },
  lft: {
    name: "LFT",
    description: "Bilirubin, liver enzymes, total protein and albumin",
    category: "Laboratory",
    container: "gold",
  },
  kft: {
    name: "KFT",
    description: "Urea, creatinine, uric acid and electrolytes",
    category: "Laboratory",
    container: "gold",
  },
  lipid: {
    name: "Lipid profile",
    short: "lipid",
    description: "Total cholesterol, HDL, LDL and triglycerides",
    category: "Laboratory",
    container: "gold",
    fasting: "preferred",
  },
  cbc: {
    name: "Blood work full CBC",
    short: "CBC",
    description: "Haemoglobin, total and differential count, platelets",
    category: "Laboratory",
    container: "lavender",
  },
  hba1c: {
    name: "HbA1c",
    description: "Glycated haemoglobin, 3-month average glucose",
    category: "Laboratory",
    container: "lavender",
  },
  fbs: {
    name: "Fasting blood glucose",
    short: "FBS",
    description: "Plasma glucose after an 8 to 12 hour fast",
    category: "Laboratory",
    container: "grey",
    fasting: "required",
  },
  urine_re: {
    name: "Urine routine",
    description: "Physical, chemical and microscopic examination",
    category: "Laboratory",
    container: "urine",
  },
  xray: {
    name: "X-ray imaging",
    description: "Chest PA view",
    category: "Imaging",
  },
  mepolizumab: {
    name: "Mepolizumab therapy",
    description: "100 mg subcutaneous injection, every 4 weeks",
    category: "Therapy",
  },
  catheter: {
    name: "Change of urethral catheter",
    description: "Foley catheter change, 14 Fr, under aseptic precautions",
    category: "Procedure",
  },
  troponin: {
    name: "Troponin I",
    description: "High-sensitivity cardiac troponin I",
    category: "Laboratory",
    container: "gold",
  },
  electrolytes: {
    name: "Serum electrolytes",
    description: "Sodium, potassium, chloride and bicarbonate",
    category: "Laboratory",
    container: "gold",
  },
  ecg: {
    name: "ECG",
    description: "12-lead resting electrocardiogram",
    category: "Procedure",
  },
  tsh: {
    name: "Thyroid profile",
    description: "TSH, free T4 and free T3",
    category: "Laboratory",
    container: "gold",
  },
  vitd: {
    name: "Vitamin D",
    description: "25-hydroxy vitamin D, total",
    category: "Laboratory",
    container: "gold",
  },
  b12: {
    name: "Vitamin B12",
    description: "Serum cobalamin",
    category: "Laboratory",
    container: "gold",
  },
  psa: {
    name: "PSA",
    description: "Total prostate-specific antigen",
    category: "Laboratory",
    container: "gold",
  },
  occult: {
    name: "Stool occult blood",
    description: "Immunochemical faecal occult blood test",
    category: "Laboratory",
    container: "stool",
  },
  urine_culture: {
    name: "Urine culture",
    description: "Culture and antibiotic sensitivity",
    category: "Laboratory",
    container: "urine_boric",
  },
  stool_culture: {
    name: "Stool culture",
    description: "Salmonella, Shigella and Vibrio culture",
    category: "Laboratory",
    container: "cary_blair",
  },
  stool_op: {
    name: "Stool O&P",
    description: "Ova, cysts and parasites, concentrated wet mount",
    category: "Laboratory",
    container: "stool_formalin",
  },
  wound_culture: {
    name: "Wound culture",
    description: "Aerobic culture and sensitivity from the ulcer bed",
    category: "Laboratory",
    container: "eswab",
    site: "Wound",
  },
  pus_culture: {
    name: "Pus culture",
    description: "Aerobic and anaerobic culture with sensitivity",
    category: "Laboratory",
    container: "pus",
  },
  nail_koh: {
    name: "Nail clipping for fungus",
    description: "KOH mount and fungal culture",
    category: "Laboratory",
    container: "envelope",
  },
  bc_aerobic: {
    name: "Blood culture, aerobic",
    description: "Automated culture with sensitivity, set 1",
    category: "Laboratory",
    container: "bc_aer",
  },
  bc_anaerobic: {
    name: "Blood culture, anaerobic",
    description: "Automated anaerobic culture, set 1",
    category: "Laboratory",
    container: "bc_ana",
  },
  ddimer: {
    name: "D-dimer",
    description: "Quantitative D-dimer",
    category: "Laboratory",
    container: "lightblue",
  },
  hiv: {
    name: "HIV 1 & 2 (ICTC)",
    description: "Antibody screen with pre-test counselling",
    category: "Laboratory",
    container: "red",
    confidential: true,
  },
  crp: {
    name: "C-reactive protein",
    short: "CRP",
    description: "Quantitative CRP",
    category: "Laboratory",
    container: "gold",
  },
  dengue: {
    name: "Dengue NS1 and IgM",
    description: "NS1 antigen and IgM antibody",
    category: "Laboratory",
    container: "gold",
  },
  ammonia: {
    name: "Ammonia",
    description: "Plasma ammonia. Send on ice within 30 minutes",
    category: "Laboratory",
    container: "green",
    onIce: true,
  },
  lactate: {
    name: "Lactate",
    description: "Plasma lactate. Send on ice",
    category: "Laboratory",
    container: "grey",
    onIce: true,
  },
  esr: {
    name: "ESR",
    description: "Erythrocyte sedimentation rate, Westergren",
    category: "Laboratory",
    container: "black",
  },
  abg: {
    name: "Arterial blood gas",
    short: "ABG",
    description: "pH, pO2, pCO2, bicarbonate and lactate",
    category: "Laboratory",
    container: "abg",
  },
  mp_smear: {
    name: "Malaria parasite smear",
    description: "Thick and thin smear, Giemsa stain",
    category: "Laboratory",
    container: "slide",
  },
  urine24_protein: {
    name: "24-hour urine protein",
    description: "Total protein excretion over 24 hours",
    category: "Laboratory",
    container: "urine24",
  },
  sputum_cbnaat: {
    name: "Sputum CBNAAT",
    description: "TB detection and rifampicin resistance",
    category: "Laboratory",
    container: "sputum",
  },
  throat_swab: {
    name: "Throat swab culture",
    description: "Group A streptococcus culture",
    category: "Laboratory",
    container: "swab",
    site: "Throat",
  },
  flu_pcr: {
    name: "Influenza A/B and SARS-CoV-2 PCR",
    description: "Multiplex RT-PCR",
    category: "Laboratory",
    container: "vtm",
  },
  procalcitonin: {
    name: "Procalcitonin",
    description: "Quantitative procalcitonin",
    category: "Laboratory",
    container: "gold",
  },
  widal: {
    name: "Widal test",
    description: "Slide agglutination, O and H antigens",
    category: "Laboratory",
    container: "gold",
  },
  neo_bc: {
    name: "Blood culture, paediatric",
    description: "Automated culture with sensitivity, neonatal bottle",
    category: "Laboratory",
    container: "bc_paed",
  },
  neo_cbc: {
    name: "Blood work full CBC (neonatal)",
    short: "CBC",
    description: "Haemoglobin, counts and platelets from a heel prick",
    category: "Laboratory",
    container: "micro_edta",
  },
  neo_bilirubin: {
    name: "Serum bilirubin",
    description: "Total and direct bilirubin",
    category: "Laboratory",
    container: "micro_sst",
  },
  newborn_screen: {
    name: "Newborn screening",
    description: "TSH, G6PD, 17-OHP and galactosaemia on dried blood spot",
    category: "Laboratory",
    container: "dbs",
  },
} satisfies Record<string, ServiceDef>;

type ServiceId = keyof typeof SERVICES;

function serviceDef(id: ServiceId): ServiceDef {
  return SERVICES[id];
}

// ─── Patients and service requests ────────────────────────────────────────────

interface PatientFlag {
  label: string;
  variant: BadgeVariant;
}

type Bill =
  | { status: "paid"; number: string }
  | { status: "pending"; amount: number };

interface Patient {
  id: string;
  /** Queue token on the counter display. */
  token: string;
  name: string;
  /** As written on the label: "34", "3 d". */
  age: string;
  sex: "F" | "M";
  op: string;
  phone: string;
  bill: Bill;
  flags: PatientFlag[];
  ward: string;
  bed: string;
  child?: boolean;
  /** Printed instead of the name for confidential tests. */
  ictcCode: string;
}

const PATIENTS: Patient[] = [
  {
    id: "7c1e4a52-3f0b-4d8e-9a61-2b5c8e0d4f17",
    token: "A-12",
    name: "Juhi Jahana Jafar Binti Abdul Nasar",
    age: "34",
    sex: "F",
    op: "2611-04420",
    phone: "98470 11873",
    bill: { status: "paid", number: "1187" },
    flags: [{ label: "Latex allergy", variant: "destructive" }],
    ward: "test 81",
    bed: "bed no 1",
    ictcCode: "ICTC-2611-0187",
  },
  {
    id: "a40d9b1e-6c27-4f53-8e0a-91f3d2c7b845",
    token: "A-13",
    name: "Ravi Shankar Menon",
    age: "58",
    sex: "M",
    op: "2611-04421",
    phone: "94460 52219",
    bill: { status: "paid", number: "1188" },
    flags: [{ label: "Urgent", variant: "warning" }],
    ward: "test 81",
    bed: "bed no 2",
    ictcCode: "ICTC-2611-0188",
  },
  {
    id: "0f6b2c8d-91a4-4e7b-b3d5-5c2e8a7f1d36",
    token: "A-14",
    name: "Fathima Beevi K.",
    age: "71",
    sex: "F",
    op: "2611-04422",
    phone: "97452 30064",
    bill: { status: "pending", amount: 640 },
    flags: [],
    ward: "test 81",
    bed: "bed no 3",
    ictcCode: "ICTC-2611-0189",
  },
  {
    id: "5d83e0f4-2b9c-4a1d-8f6e-c7a91b3e2d58",
    token: "A-15",
    name: "Suresh Kumar P.",
    age: "45",
    sex: "M",
    op: "2611-04423",
    phone: "98953 77410",
    bill: { status: "paid", number: "1190" },
    flags: [],
    ward: "test 81",
    bed: "bed no 4",
    ictcCode: "ICTC-2611-0190",
  },
  {
    id: "c29a7e13-48d6-4b0f-a5c2-6e1f9d8b3a70",
    token: "A-16",
    name: "Mohammed Rafeeq K.",
    age: "39",
    sex: "M",
    op: "2611-04425",
    phone: "90377 18245",
    bill: { status: "paid", number: "1191" },
    flags: [{ label: "Diabetic foot ulcer", variant: "warning" }],
    ward: "test 81",
    bed: "bed no 6",
    ictcCode: "ICTC-2611-0191",
  },
  {
    id: "e7b41c06-5a3f-4d92-8c1b-2f0d6a9e4b13",
    token: "W-04",
    name: "Lakshmi Amma R.",
    age: "67",
    sex: "F",
    op: "2611-03981",
    phone: "94951 60327",
    bill: { status: "paid", number: "1102" },
    flags: [
      { label: "Fever 5 days", variant: "warning" },
      { label: "Difficult veins", variant: "warning" },
    ],
    ward: "Ward 4",
    bed: "bed 12",
    ictcCode: "ICTC-2611-0193",
  },
  {
    id: "3b9f5d27-c104-4e8a-9d63-a8e2b7c50f91",
    token: "N-02",
    name: "Baby of Priya S.",
    age: "3 d",
    sex: "M",
    op: "2611-04398",
    phone: "81292 44906",
    bill: { status: "paid", number: "1176" },
    flags: [],
    ward: "NICU",
    bed: "cot 3",
    child: true,
    ictcCode: "ICTC-2611-0176",
  },
];

const PATIENT_BY_ID = Object.fromEntries(
  PATIENTS.map((patient) => [patient.id, patient])
) as Record<string, Patient>;

type RequestStatus = "active" | "on-hold" | "completed" | "draft";

interface ServiceRequest {
  id: string;
  patientId: string;
  service: ServiceId;
  status: RequestStatus;
  priority: "routine" | "urgent";
  /** 0 is today. */
  daysAgo: number;
}

function requestsFor(
  patientId: string,
  services: ServiceId[],
  overrides: Partial<Omit<ServiceRequest, "id" | "patientId" | "service">> = {}
): ServiceRequest[] {
  const token = PATIENT_BY_ID[patientId].token;
  return services.map((service, index) => ({
    id: `${token}-${overrides.status ?? "active"}-${index + 1}`,
    patientId,
    service,
    status: "active",
    priority: "routine",
    daysAgo: 0,
    ...overrides,
  }));
}

const [JUHI, RAVI, FATHIMA, SURESH, RAFEEQ, LAKSHMI, BABY] = PATIENTS.map(
  (patient) => patient.id
);

const SERVICE_REQUESTS: ServiceRequest[] = [
  ...requestsFor(JUHI, [
    "ptinr",
    "lft",
    "kft",
    "lipid",
    "cbc",
    "cbc",
    "hba1c",
    "fbs",
    "urine_re",
    "xray",
    "mepolizumab",
    "catheter",
  ]),
  ...requestsFor(RAVI, ["troponin", "electrolytes", "cbc", "ecg"], {
    priority: "urgent",
  }),
  ...requestsFor(FATHIMA, ["hba1c", "cbc"], { daysAgo: 1 }),
  ...requestsFor(SURESH, [
    "cbc",
    "lft",
    "kft",
    "lipid",
    "tsh",
    "hba1c",
    "fbs",
    "urine_re",
    "vitd",
    "b12",
    "ecg",
    "xray",
  ]),
  ...requestsFor(SURESH, ["psa"], { status: "on-hold" }),
  ...requestsFor(SURESH, ["occult"], { status: "draft" }),
  ...requestsFor(RAFEEQ, [
    "urine_culture",
    "stool_culture",
    "stool_op",
    "wound_culture",
    "pus_culture",
    "nail_koh",
  ]),
  ...requestsFor(
    LAKSHMI,
    [
      "bc_aerobic",
      "bc_anaerobic",
      "ddimer",
      "hiv",
      "lft",
      "crp",
      "dengue",
      "ammonia",
      "cbc",
      "lactate",
      "esr",
      "abg",
      "mp_smear",
      "urine24_protein",
      "urine_re",
      "sputum_cbnaat",
      "throat_swab",
      "flu_pcr",
      "xray",
    ],
    { daysAgo: 1 }
  ),
  ...requestsFor(LAKSHMI, ["widal"], { status: "completed", daysAgo: 3 }),
  ...requestsFor(LAKSHMI, ["procalcitonin"], { status: "draft" }),
  ...requestsFor(
    BABY,
    ["neo_bc", "neo_cbc", "neo_bilirubin", "newborn_screen"],
    { priority: "urgent" }
  ),
];

const REQUEST_BY_ID = Object.fromEntries(
  SERVICE_REQUESTS.map((request) => [request.id, request])
) as Record<string, ServiceRequest>;

const TAG_OPTIONS = [
  { value: "fasting", label: "Fasting sample" },
  { value: "home", label: "Home collection" },
  { value: "repeat", label: "Repeat sample" },
  { value: "insurance", label: "Insurance" },
  { value: "staff", label: "Staff" },
];

const INITIAL_TAGS: Record<string, string[]> = {
  "A-12-active-4": ["fasting"],
  "A-12-active-8": ["fasting"],
  "A-13-active-1": ["repeat"],
  "W-04-active-1": ["insurance"],
};

/** Labels already on containers before this counter session. */
interface LabelOwner {
  patientId: string;
  container: ContainerKey;
}

const INITIAL_LABELS: Record<string, LabelOwner> = {
  // Printed at triage in casualty; Ravi brings the vial to the counter.
  "SP-2611-04790": { patientId: RAVI, container: "gold" },
  // A pre-printed sticker already stuck on Fathima's vial.
  KL0042690: { patientId: FATHIMA, container: "lavender" },
};

const SIGNED_IN_USER = "Anitha K. · Lab technician";

// ─── Counter state kept across sheets ─────────────────────────────────────────
//
// Print settings belong to the counter, not to one patient, so they live at
// module level and survive the sheet closing.

const PRINTERS = [
  {
    value: "lab1",
    label: "Lab printer 1 · Zebra · 50×25 mm",
    short: "Lab printer 1",
  },
  {
    value: "lab2",
    label: "Lab printer 2 · TSC · 38×25 mm",
    short: "Lab printer 2",
  },
  {
    value: "ward",
    label: "Ward printer · A4 label sheet",
    short: "Ward printer",
  },
];

interface PrintOptions {
  printer: string;
  copies: number;
  showPatient: boolean;
}

let counterPrintOptions: PrintOptions = {
  printer: "lab1",
  copies: 1,
  showPatient: true,
};

function savePrintOptions(options: PrintOptions) {
  counterPrintOptions = options;
}

function readPrintOptions() {
  return counterPrintOptions;
}

let nextSampleSerial = 4823;

/** Short sample number printed on new labels. */
function nextSampleNumber() {
  const code = `SP-2611-${String(nextSampleSerial).padStart(5, "0")}`;
  nextSampleSerial += 1;
  return code;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function plural(count: number, one: string, many = `${one}s`) {
  return `${count} ${count === 1 ? one : many}`;
}

function clockTime(date: Date) {
  return format(date, "H:mm");
}

function toDateTimeLocal(date: Date) {
  return format(date, "yyyy-MM-dd'T'HH:mm");
}

function timeOfDateTimeLocal(value: string) {
  const [hours = "0", minutes = "00"] = value.split("T")[1]?.split(":") ?? [];
  return `${Number(hours)}:${minutes}`;
}

function lastFour(phone: string) {
  return phone.replace(/\D/g, "").slice(-4);
}

function normalizeCode(raw: string) {
  return raw.trim().toUpperCase();
}

/** Anything that looks like a sticker: KL0042722, SP-2611-04823. */
function isLabelCode(code: string) {
  return /^[A-Z0-9][A-Z0-9-]{3,}$/.test(code);
}

/** A patient QR (the patient's id) or an OP number, with or without "OP". */
function findPatientByCode(code: string) {
  const compact = code.replace(/^OP\s*/, "").replace(/\s+/g, "");
  return PATIENTS.find(
    (patient) =>
      patient.op === compact || patient.id.toUpperCase() === code.trim()
  );
}

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)
  );
}

/** Runs focus after the sheet's focus trap has settled. */
function focusSoon(id: string) {
  window.setTimeout(() => {
    const element = document.getElementById(id);
    element?.focus();
    if (element instanceof HTMLInputElement) element.select();
  }, 60);
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function patientLine(patient: Patient) {
  return `${patient.token} ${patient.name}`;
}

/**
 * Keyboard-wedge scanners type fast and end with Enter. Listen on the window
 * so a scan lands even when the scan box isn't focused, but leave keystrokes
 * typed into inputs alone.
 */
function useScannerWedge({
  enabled,
  onScan,
  onShortcut,
}: {
  enabled: boolean;
  onScan: (code: string) => void;
  /** A single key with no scan behind it, e.g. `S` to open the scan box. */
  onShortcut?: (key: string) => void;
}) {
  const handlers = React.useRef({ onScan, onShortcut });
  React.useEffect(() => {
    handlers.current = { onScan, onShortcut };
  });

  React.useEffect(() => {
    if (!enabled) return;
    const MAX_GAP_MS = 60;
    let buffer = "";
    let lastKeyAt = 0;
    let shortcutTimer: number | undefined;

    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey) return;
      if (event.altKey || isTypingTarget(event.target)) return;
      const now = event.timeStamp;
      if (event.key === "Enter") {
        const code = buffer;
        const fast = now - lastKeyAt < MAX_GAP_MS * 2;
        buffer = "";
        if (code.length >= 4 && fast) {
          event.preventDefault();
          window.clearTimeout(shortcutTimer);
          handlers.current.onScan(code);
        }
        return;
      }
      if (event.key.length !== 1) return;
      if (now - lastKeyAt > MAX_GAP_MS) buffer = "";
      buffer += event.key;
      lastKeyAt = now;
      window.clearTimeout(shortcutTimer);
      if (buffer.length === 1 && handlers.current.onShortcut) {
        const key = event.key;
        // Wait a beat: a scanner sends the next character within ~20 ms.
        shortcutTimer = window.setTimeout(() => {
          if (buffer !== key) return;
          buffer = "";
          handlers.current.onShortcut?.(key);
        }, MAX_GAP_MS + 20);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.clearTimeout(shortcutTimer);
    };
  }, [enabled]);
}

// ─── Collection state ─────────────────────────────────────────────────────────

interface SpecimenLabel {
  code: string;
  /** `printed` at the counter or earlier; `scanned` from a pre-printed roll. */
  source: "printed" | "scanned";
  /** Scanned again to confirm it's on the right container. */
  scannedBack: boolean;
}

interface Handoff {
  state: "given" | "received";
  at: string;
}

interface ContainerState {
  key: ContainerKey;
  requestIds: string[];
  label: SpecimenLabel | null;
  quantity: string;
  unit: string;
  /** `null` means the visit's collection time. */
  collectedAt: string | null;
  site: string | null;
  method: string;
  notes: string;
  notCollected: string | null;
  /** Set by the fasting answer, so it can be undone by changing it. */
  autoNotCollected: boolean;
  handoff: Handoff | null;
}

function containerServices(container: ContainerState) {
  return container.requestIds.map((id) =>
    serviceDef(REQUEST_BY_ID[id].service)
  );
}

function collectionDefaults(key: ContainerKey, requestIds: string[]) {
  const type = CONTAINER_BY_KEY[key];
  const base = COLLECTION_DEFAULTS[type.kind];
  const first = serviceDef(REQUEST_BY_ID[requestIds[0]].service);
  const method = first.method ?? type.method ?? base.method;
  const site = first.site ?? type.site ?? base.site;
  return {
    method,
    site,
    methods: base.methods.includes(method)
      ? base.methods
      : [method, ...base.methods],
    sites:
      site === null || base.sites.includes(site)
        ? base.sites
        : [site, ...base.sites],
  };
}

function buildContainers(
  patient: Patient,
  requestIds: string[],
  labels: Record<string, LabelOwner>
): ContainerState[] {
  const byKey = new Map<ContainerKey, string[]>();
  for (const id of requestIds) {
    const container = serviceDef(REQUEST_BY_ID[id].service).container;
    if (!container) continue;
    byKey.set(container, [...(byKey.get(container) ?? []), id]);
  }
  return [...byKey.entries()]
    .sort(([a], [b]) => CONTAINER_BY_KEY[a].order - CONTAINER_BY_KEY[b].order)
    .map(([key, ids]) => {
      const type = CONTAINER_BY_KEY[key];
      const defaults = collectionDefaults(key, ids);
      const existing = Object.entries(labels).find(
        ([, owner]) => owner.patientId === patient.id && owner.container === key
      );
      return {
        key,
        requestIds: ids,
        label: existing
          ? { code: existing[0], source: "printed", scannedBack: false }
          : null,
        quantity: String(type.defaultQty),
        unit: type.units[0],
        collectedAt: null,
        site: defaults.site,
        method: defaults.method,
        notes: "",
        notCollected: null,
        autoNotCollected: false,
        handoff: null,
      };
    });
}

/** "Blood work full CBC ×2, HbA1c" */
function testSummary(container: ContainerState, useShort = false) {
  const counts = new Map<string, number>();
  for (const service of containerServices(container)) {
    const name = useShort ? (service.short ?? service.name) : service.name;
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([name, count]) => (count > 1 ? `${name} ×${count}` : name))
    .join(", ");
}

function isConfidential(container: ContainerState) {
  return containerServices(container).some((service) => service.confidential);
}

function detailsChanged(container: ContainerState) {
  const defaults = collectionDefaults(container.key, container.requestIds);
  return (
    container.collectedAt !== null ||
    container.site !== defaults.site ||
    container.method !== defaults.method ||
    container.notes.trim() !== ""
  );
}

/** In the container's first unit, so it compares against `minQty`. */
function quantityInBaseUnit(container: ContainerState) {
  const value = Number.parseFloat(container.quantity);
  if (Number.isNaN(value)) return null;
  const type = CONTAINER_BY_KEY[container.key];
  const from = UNIT_FACTOR[container.unit] ?? 1;
  const to = UNIT_FACTOR[type.units[0]] ?? 1;
  return (value * from) / to;
}

function isShort(container: ContainerState) {
  const value = quantityInBaseUnit(container);
  return value !== null && value < CONTAINER_BY_KEY[container.key].minQty;
}

function convertQuantity(container: ContainerState, unit: string) {
  const value = Number.parseFloat(container.quantity);
  if (Number.isNaN(value)) return container.quantity;
  const from = UNIT_FACTOR[container.unit] ?? 1;
  const to = UNIT_FACTOR[unit] ?? 1;
  return String(Number(((value * from) / to).toPrecision(4)));
}

/** Containers the collector still has to deal with. */
function isActive(container: ContainerState) {
  return container.notCollected === null;
}

const VENOUS_KINDS: CollectionKind[] = ["venous", "culture"];
const CAPILLARY_KINDS: CollectionKind[] = ["capillary", "card", "slide"];
const SWAB_KINDS: CollectionKind[] = ["swab", "resp"];

/** What else to pick up from the tray, worked out from the containers. */
function alsoTake(patient: Patient, containers: ContainerState[]) {
  const kinds = new Set(containers.map((c) => CONTAINER_BY_KEY[c.key].kind));
  const keys = new Set(containers.map((c) => c.key));
  const items: string[] = [];
  const has = (list: CollectionKind[]) => list.some((kind) => kinds.has(kind));
  const difficultVeins = patient.flags.some(
    (flag) => flag.label === "Difficult veins"
  );

  if (has(VENOUS_KINDS)) {
    items.push(
      patient.child || difficultVeins
        ? "23G butterfly set"
        : "Holder + 21G needle"
    );
  }
  if (kinds.has("culture")) items.push("Chlorhexidine prep for cultures");
  if (has(CAPILLARY_KINDS)) items.push("Heel / finger lancet, warm compress");
  const needsIce =
    keys.has("abg") ||
    containers.some((c) => containerServices(c).some((s) => s.onIce));
  if (needsIce) items.push("Ice pack");
  if (has(SWAB_KINDS)) items.push("Sterile swab, saline");
  if (kinds.has("stool")) items.push("Stool kit with spoon, instruction card");
  if (patient.flags.some((flag) => flag.label === "Latex allergy")) {
    items.push("Latex-free gloves and tourniquet");
  }
  return items;
}

function billBadge(patient: Patient) {
  return patient.bill.status === "paid" ? (
    <Badge variant="success" size="sm">
      Paid · Bill {patient.bill.number}
    </Badge>
  ) : (
    <Badge variant="destructive" size="sm">
      Bill pending ₹{patient.bill.amount}
    </Badge>
  );
}

// ─── Container drawings ───────────────────────────────────────────────────────
//
// Outlines use currentColor so they follow the theme; caps and contents use a
// Tailwind palette fill picked to match the real cap colour.

const OUTLINE = {
  fill: "currentColor",
  fillOpacity: 0.06,
  stroke: "currentColor",
  strokeOpacity: 0.45,
} as const;
const CAP_EDGE = { stroke: "currentColor", strokeOpacity: 0.35 } as const;
const BLOOD = "fill-red-600";
const SWAB_TIP = "fill-stone-100";

function ContainerShapeArt({
  shape,
  fill,
}: {
  shape: ContainerShape;
  fill: string;
}) {
  switch (shape) {
    case "culture":
      return (
        <>
          <rect
            x="8.5"
            y="1"
            width="7"
            height="4.5"
            rx="1"
            className={fill}
            {...CAP_EDGE}
          />
          <path
            d="M9.5 5.5h5v3c4 1.5 5 3.5 5 6.5v12.5a2.5 2.5 0 0 1-2.5 2.5H7a2.5 2.5 0 0 1-2.5-2.5V15c0-3 1-5 5-6.5Z"
            {...OUTLINE}
          />
          <rect
            x="6.5"
            y="17"
            width="11"
            height="7"
            rx="1"
            className={fill}
            fillOpacity={0.45}
          />
        </>
      );
    case "tube":
      return (
        <>
          <rect
            x="6"
            y="1"
            width="12"
            height="8"
            rx="2"
            className={fill}
            {...CAP_EDGE}
          />
          <path d="M7.5 9h9v17.5a4.5 4.5 0 0 1-9 0Z" {...OUTLINE} />
          <rect
            x="9"
            y="12"
            width="6"
            height="9"
            rx=".8"
            fill="currentColor"
            fillOpacity={0.14}
          />
        </>
      );
    case "micro":
      return (
        <>
          <rect
            x="7.5"
            y="8"
            width="9"
            height="6"
            rx="1.5"
            className={fill}
            {...CAP_EDGE}
          />
          <path d="M8.5 14h7v9a3.5 3.5 0 0 1-7 0Z" {...OUTLINE} />
          <rect
            x="10"
            y="17"
            width="4"
            height="4"
            rx=".6"
            className={fill}
            fillOpacity={0.5}
          />
        </>
      );
    case "syringe":
      return (
        <>
          <rect
            x="10.5"
            y="1"
            width="3"
            height="5"
            rx=".6"
            fill="currentColor"
            fillOpacity={0.3}
          />
          <rect
            x="7"
            y="6"
            width="10"
            height="1.6"
            rx=".5"
            fill="currentColor"
            fillOpacity={0.4}
          />
          <rect x="8.5" y="7.6" width="7" height="16" rx="1" {...OUTLINE} />
          <rect
            x="9.3"
            y="15"
            width="5.4"
            height="8"
            className={BLOOD}
            fillOpacity={0.55}
          />
          <rect
            x="10.2"
            y="23.6"
            width="3.6"
            height="7"
            rx="1"
            className={fill}
            {...CAP_EDGE}
          />
        </>
      );
    case "bag":
      return (
        <>
          <path
            d="M5 4h14l1.5 3v19a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3V7Z"
            {...OUTLINE}
          />
          <rect
            x="9"
            y="1"
            width="6"
            height="3.2"
            rx="1"
            fill="currentColor"
            fillOpacity={0.3}
          />
          <path
            d="M5.5 16h13v10a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2Z"
            className={fill}
            fillOpacity={0.5}
          />
          <line
            x1="7"
            y1="10"
            x2="17"
            y2="10"
            stroke="currentColor"
            strokeOpacity={0.3}
          />
        </>
      );
    case "capillary":
      return (
        <>
          <rect x="10.5" y="1.5" width="3" height="29" rx="1.5" {...OUTLINE} />
          <rect x="10.5" y="1.5" width="3" height="3" className={fill} />
          <rect
            x="11.1"
            y="12"
            width="1.8"
            height="15"
            className={BLOOD}
            fillOpacity={0.55}
          />
        </>
      );
    case "cup":
      return (
        <>
          <rect
            x="3"
            y="2"
            width="18"
            height="6"
            rx="1.5"
            className={fill}
            {...CAP_EDGE}
          />
          <path
            d="M4.5 8h15l-1.2 20.5a2 2 0 0 1-2 1.9H7.7a2 2 0 0 1-2-1.9Z"
            {...OUTLINE}
          />
          <path
            d="M5.6 18h12.8l-.6 10.4a1.5 1.5 0 0 1-1.5 1.4H7.7a1.5 1.5 0 0 1-1.5-1.4Z"
            className={fill}
            fillOpacity={0.35}
          />
        </>
      );
    case "can":
      return (
        <>
          <path
            d="M8 4.5a4 4 0 0 1 8 0"
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.5}
            strokeWidth={1.2}
          />
          <rect
            x="9"
            y="4.5"
            width="6"
            height="3"
            rx=".8"
            className={fill}
            {...CAP_EDGE}
          />
          <rect x="3.5" y="7.5" width="17" height="23" rx="2.5" {...OUTLINE} />
          <rect
            x="4.5"
            y="17"
            width="15"
            height="12.5"
            rx="1.5"
            className={fill}
            fillOpacity={0.4}
          />
        </>
      );
    case "vtm":
      return (
        <>
          <line
            x1="12"
            y1="0.5"
            x2="12"
            y2="6"
            stroke="currentColor"
            strokeOpacity={0.5}
          />
          <rect
            x="7"
            y="5"
            width="10"
            height="5"
            rx="1.5"
            className={fill}
            {...CAP_EDGE}
          />
          <path d="M8 10h8v15a4 4 0 0 1-8 0Z" {...OUTLINE} />
          <rect
            x="8.8"
            y="17"
            width="6.4"
            height="10"
            rx="2"
            className="fill-orange-200"
            fillOpacity={0.6}
          />
        </>
      );
    case "trap":
      return (
        <>
          <rect
            x="6"
            y="3"
            width="12"
            height="5"
            rx="1.2"
            className={fill}
            {...CAP_EDGE}
          />
          <path
            d="M8 3V0.8M16 3V0.8"
            stroke="currentColor"
            strokeOpacity={0.5}
            strokeWidth={1.2}
          />
          <path d="M7 8h10v16a5 5 0 0 1-10 0Z" {...OUTLINE} />
          <rect
            x="8"
            y="18"
            width="8"
            height="8"
            rx="3"
            className={fill}
            fillOpacity={0.4}
          />
        </>
      );
    case "jar":
      return (
        <>
          <rect
            x="3"
            y="7"
            width="18"
            height="5"
            rx="1.2"
            className={fill}
            {...CAP_EDGE}
          />
          <rect x="3.5" y="12" width="17" height="17" rx="2" {...OUTLINE} />
          <rect
            x="4.5"
            y="18"
            width="15"
            height="10"
            rx="1.2"
            className={fill}
            fillOpacity={0.35}
          />
        </>
      );
    case "swab":
      return (
        <>
          <rect
            x="8.5"
            y="1"
            width="7"
            height="6"
            rx="1.2"
            className={fill}
            {...CAP_EDGE}
          />
          <path d="M9.5 7h5v22a2.5 2.5 0 0 1-5 0Z" {...OUTLINE} />
          <line
            x1="12"
            y1="7"
            x2="12"
            y2="23"
            stroke="currentColor"
            strokeOpacity={0.5}
          />
          <ellipse
            cx="12"
            cy="25"
            rx="1.6"
            ry="2.4"
            className={SWAB_TIP}
            stroke="currentColor"
            strokeOpacity={0.4}
          />
        </>
      );
    case "card":
      return (
        <>
          <rect
            x="2.5"
            y="5"
            width="19"
            height="22"
            rx="1.5"
            className="fill-stone-100"
            {...CAP_EDGE}
          />
          {[
            [6.5, 11],
            [12, 11],
            [17.5, 11],
            [6.5, 17.5],
            [12, 17.5],
          ].map(([cx, cy]) => (
            <circle
              key={`${cx}-${cy}`}
              cx={cx}
              cy={cy}
              r="2"
              className={fill}
              fillOpacity={0.8}
            />
          ))}
          <rect
            x="5"
            y="22"
            width="14"
            height="2"
            rx=".5"
            fill="currentColor"
            fillOpacity={0.25}
          />
        </>
      );
    case "slide":
      return (
        <>
          <rect x="7" y="1.5" width="10" height="29" rx="1" {...OUTLINE} />
          <rect
            x="7.6"
            y="2.1"
            width="8.8"
            height="7"
            className={fill}
            fillOpacity={0.55}
          />
          <ellipse
            cx="12"
            cy="20"
            rx="2.6"
            ry="5"
            className={BLOOD}
            fillOpacity={0.35}
          />
        </>
      );
    case "envelope":
      return (
        <>
          <rect
            x="2.5"
            y="8"
            width="19"
            height="15"
            rx="1.5"
            className={fill}
            fillOpacity={0.55}
            {...CAP_EDGE}
          />
          <path
            d="M2.8 8.5 12 16l9.2-7.5"
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.45}
          />
        </>
      );
  }
}

/** The container as collectors see it on the tray, drawn at 3:4. */
function ContainerIcon({
  type,
  className,
}: {
  type: ContainerType;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 32"
      aria-hidden="true"
      focusable="false"
      className={cn("text-foreground h-8 w-6 shrink-0", className)}
    >
      <ContainerShapeArt shape={type.shape} fill={type.fill} />
    </svg>
  );
}

// ─── Label preview ────────────────────────────────────────────────────────────

/**
 * A 50×25 mm label drawn at 2:1. The `QrCode` icon stands in for the code;
 * the print service does the real encoding.
 */
function LabelPreview({
  patient,
  container,
  code,
  time,
  showPatient,
  className,
}: {
  patient: Patient;
  container: ContainerState;
  /** `null` when a new number will be printed. */
  code: string | null;
  time: string;
  showPatient: boolean;
  className?: string;
}) {
  const type = CONTAINER_BY_KEY[container.key];
  const confidential = isConfidential(container);
  const heading = confidential
    ? patient.ictcCode
    : showPatient
      ? patient.name
      : `OP ${patient.op}`;
  const tests = confidential ? "ICTC" : testSummary(container, true);

  return (
    <div className={cn("w-56 shrink-0", className)}>
      <AspectRatio
        ratio={2}
        role="img"
        aria-label={`Label preview: ${heading}, ${tests}, ${code ?? "new number"}`}
        className="bg-card text-card-foreground border-strong-border overflow-hidden rounded-md border shadow-xs"
      >
        <div className="absolute inset-0 flex flex-col gap-1 p-2">
          <div className="flex items-baseline justify-between gap-2 text-xs">
            <span className="truncate font-semibold">{heading}</span>
            {showPatient && !confidential && (
              <span className="text-muted-foreground shrink-0">
                {patient.age} {patient.sex}
              </span>
            )}
          </div>
          <div className="flex min-h-0 flex-1 items-center gap-2">
            <QrCode className="size-12 shrink-0" aria-hidden="true" />
            <div className="min-w-0 flex-1 text-xs leading-tight">
              <p className="line-clamp-2">{tests}</p>
              <p className="truncate font-mono font-semibold">
                {code ?? "New number"}
              </p>
              <p className="text-muted-foreground">
                {type.short} · {time}
              </p>
            </div>
          </div>
        </div>
      </AspectRatio>
    </div>
  );
}

// ─── Collect specimens sheet ──────────────────────────────────────────────────

interface QueueItem {
  patientId: string;
  requestIds: string[];
}

interface CollectionRun {
  items: QueueItem[];
  index: number;
  /** Changes for every patient so the sheet's state starts fresh. */
  serial: number;
  openedAt: Date;
}

interface CollectionResult {
  patientId: string;
  /** Every container key the session handled. */
  containers: ContainerKey[];
  labels: Record<string, LabelOwner>;
  updated: number;
  sampleDue: boolean;
  finishedAt: Date;
}

interface LastScan {
  code: string;
  ok: boolean;
  text: string;
}

type FastingAnswer = "yes" | "no" | null;

const NOT_COLLECTED_REASONS = [
  "Patient refused",
  "Difficult draw, retry later",
  "Not fasting",
  "Insufficient sample",
];

const NOT_FASTING_REASON = "Not fasting, come tomorrow before 9 am";

const VESSEL_WORDS = [
  "vial",
  "bottle",
  "tube",
  "syringe",
  "container",
  "swab",
  "card",
  "bag",
  "jar",
  "can",
  "slides",
];

/** "vial", "bottle"… for "Don't use this vial." */
function vesselWord(key: ContainerKey) {
  const name = CONTAINER_BY_KEY[key].name.toLowerCase();
  return VESSEL_WORDS.find((word) => name.includes(word)) ?? "container";
}

/** One word for a set of containers: "vial" when they're all vials. */
function vesselNoun(keys: ContainerKey[]) {
  const words = new Set(keys.map(vesselWord));
  return words.size === 1 ? [...words][0] : "container";
}

function vesselsPhrase(keys: ContainerKey[]) {
  const word = vesselNoun(keys);
  if (keys.length === 1) return `1 ${word}`;
  return `${keys.length} ${word.endsWith("s") ? word : `${word}s`}`;
}

function DetailField({
  id,
  label,
  changed,
  className,
  children,
}: {
  id?: string;
  label: string;
  changed?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("min-w-0 space-y-1", className)}>
      <div className="flex items-center gap-2">
        {id ? (
          <Label htmlFor={id} className="text-xs">
            {label}
          </Label>
        ) : (
          <p className="text-xs font-medium">{label}</p>
        )}
        {changed && (
          <span className="text-muted-foreground flex items-center gap-1 text-xs">
            <span
              className="size-1.5 rounded-full bg-orange-500"
              aria-hidden="true"
            />
            changed
          </span>
        )}
      </div>
      {children}
    </div>
  );
}

function StatusCell({
  container,
  onHandoff,
}: {
  container: ContainerState;
  onHandoff: (state: Handoff["state"]) => void;
}) {
  const type = CONTAINER_BY_KEY[container.key];
  if (container.notCollected) {
    return (
      <Badge variant="warning" size="sm" className="max-w-full">
        <span className="truncate">{container.notCollected}</span>
      </Badge>
    );
  }
  if (type.takeHome) {
    if (container.handoff?.state === "received") {
      return (
        <Badge variant="success" size="sm">
          Received {container.handoff.at}
        </Badge>
      );
    }
    return (
      <div className="flex flex-wrap items-center gap-1">
        {container.handoff?.state === "given" ? (
          <Badge variant="sky" size="sm">
            With patient {container.handoff.at}
          </Badge>
        ) : (
          <Button
            size="xs"
            variant="outline"
            onClick={() => onHandoff("given")}
          >
            Give
          </Button>
        )}
        <Button
          size="xs"
          variant="outline"
          onClick={() => onHandoff("received")}
        >
          Received
        </Button>
      </div>
    );
  }
  return (
    <span className="text-muted-foreground text-sm">
      {container.label ? "Ready" : "Needs label"}
    </span>
  );
}

function QuantityField({
  id,
  container,
  scanId,
  onChange,
  onUnitChange,
}: {
  id: string;
  container: ContainerState;
  scanId: string;
  onChange: (quantity: string) => void;
  onUnitChange: (unit: string) => void;
}) {
  const type = CONTAINER_BY_KEY[container.key];
  const short = isShort(container);
  return (
    <div className="flex items-center gap-1.5">
      <InputGroup className="h-8 w-24 md:h-8">
        <InputGroupInput
          id={id}
          inputMode="decimal"
          value={container.quantity}
          aria-label={`Quantity, ${type.name}`}
          className="px-2 tabular-nums"
          onChange={(event) =>
            onChange(event.target.value.replace(/[^0-9.]/g, ""))
          }
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            focusSoon(scanId);
          }}
        />
        <InputGroupAddon align="inline-end" className="pr-1">
          {type.units.length > 1 ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <InputGroupButton
                    size="xs"
                    variant="ghost"
                    aria-label={`Unit: ${container.unit}. Change unit`}
                    className="h-7 gap-0.5 px-1! no-underline md:h-7"
                  />
                }
              >
                {container.unit}
                <ChevronDown className="size-3" aria-hidden="true" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-auto min-w-24">
                {type.units.map((unit) => (
                  <DropdownMenuItem
                    key={unit}
                    onClick={() => onUnitChange(unit)}
                  >
                    {unit}
                    {unit === container.unit && (
                      <Check className="ml-auto" aria-hidden="true" />
                    )}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <span className="pr-1 text-xs">{container.unit}</span>
          )}
        </InputGroupAddon>
      </InputGroup>
      {short && (
        <Tooltip>
          <TooltipTrigger
            render={<Badge variant="orange" size="xs" tabIndex={0} />}
          >
            Short
          </TooltipTrigger>
          <TooltipContent>
            Minimum {type.minQty} {type.units[0]}
          </TooltipContent>
        </Tooltip>
      )}
    </div>
  );
}

interface ContainerRowProps {
  container: ContainerState;
  index: number;
  patient: Patient;
  open: boolean;
  printMode: boolean;
  printSelected: boolean;
  target: "none" | "target" | "dimmed";
  ids: { qty: string; panel: string; rowScan: string; scan: string };
  visitAt: string;
  fastingText: string;
  nonFastingNote: string | null;
  showPatient: boolean;
  rowScanValue: string;
  onRowScanValueChange: (value: string) => void;
  onRowScan: () => void;
  onActivate: () => void;
  onUpdate: (patch: Partial<ContainerState>) => void;
  onUnitChange: (unit: string) => void;
  onReprint: () => void;
  onNewNumber: () => void;
  onRemoveLabel: () => void;
  onNotCollected: (reason: string | null) => void;
  onResetDetails: () => void;
  onDone: () => void;
  onHandoff: (state: Handoff["state"]) => void;
}

function ContainerRow({
  container,
  index,
  patient,
  open,
  printMode,
  printSelected,
  target,
  ids,
  visitAt,
  fastingText,
  nonFastingNote,
  showPatient,
  rowScanValue,
  onRowScanValueChange,
  onRowScan,
  onActivate,
  onUpdate,
  onUnitChange,
  onReprint,
  onNewNumber,
  onRemoveLabel,
  onNotCollected,
  onResetDetails,
  onDone,
  onHandoff,
}: ContainerRowProps) {
  const type = CONTAINER_BY_KEY[container.key];
  const defaults = collectionDefaults(container.key, container.requestIds);
  const changed = detailsChanged(container);
  const confidential = isConfidential(container);
  const active = isActive(container);
  const detailsLine = [container.method, container.site]
    .filter(Boolean)
    .join(" · ");

  return (
    <li
      className={cn(
        "border-b last:border-b-0",
        target === "dimmed" && "opacity-50"
      )}
    >
      <div
        className={cn(
          "flex cursor-pointer flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-1.5 transition-colors motion-reduce:transition-none md:flex-nowrap",
          open ? "bg-muted-background" : "hover:bg-soft-background",
          target === "target" && "bg-primary/5 ring-primary ring-2 ring-inset",
          printMode && printSelected && "bg-primary/5"
        )}
        onClick={(event) => {
          // Clicks inside portalled menus bubble here through React; skip them.
          if (!event.currentTarget.contains(event.target as Node)) return;
          const hit = (event.target as HTMLElement).closest(
            "button, input, select, textarea, a, [role='menuitem']"
          );
          if (hit && !hit.hasAttribute("data-row-toggle")) return;
          onActivate();
        }}
      >
        {printMode && (
          <Checkbox
            checked={printSelected}
            disabled={!active}
            tabIndex={-1}
            aria-hidden="true"
            className="pointer-events-none"
          />
        )}
        <button
          type="button"
          data-row-toggle=""
          aria-expanded={printMode ? undefined : open}
          aria-controls={printMode || !open ? undefined : ids.panel}
          aria-pressed={printMode ? printSelected : undefined}
          disabled={printMode && !active}
          className="focus-visible:ring-ring/50 flex min-w-0 flex-1 items-center gap-2 rounded-sm text-left outline-none focus-visible:ring-3 md:flex-none md:shrink-0 md:basis-44"
        >
          <span className="text-muted-foreground w-4 shrink-0 text-right text-xs tabular-nums">
            {index + 1}
          </span>
          <ContainerIcon type={type} />
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium">
              {type.name}
            </span>
            <span className="text-muted-foreground flex min-w-0 items-center gap-1 text-xs">
              <Badge variant={type.cap} size="xs">
                {type.capLabel}
              </Badge>
              <span className="truncate">{type.lab}</span>
            </span>
          </span>
        </button>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "text-muted-foreground order-1 size-4 shrink-0 transition-transform motion-reduce:transition-none md:order-last",
            open && "text-primary rotate-180"
          )}
        />
        <div className="order-2 min-w-0 basis-full pl-6 md:order-none md:flex-1 md:basis-0 md:pl-0">
          <p className="line-clamp-2 text-sm">{testSummary(container)}</p>
          {detailsLine && (
            <p className="text-muted-foreground flex min-w-0 items-center gap-1.5 text-xs">
              {changed && (
                <span
                  className="size-1.5 shrink-0 rounded-full bg-orange-500"
                  aria-hidden="true"
                />
              )}
              <span className="truncate">{detailsLine}</span>
              {changed && <span className="sr-only">(changed)</span>}
            </p>
          )}
          {confidential && (
            <p className="text-muted-foreground text-xs">
              Confidential: label shows ICTC code
            </p>
          )}
          {nonFastingNote && (
            <p className="text-muted-foreground flex items-center gap-1 text-xs">
              <TriangleAlert
                className="size-3 shrink-0 text-orange-500"
                aria-hidden="true"
              />
              {nonFastingNote}
            </p>
          )}
        </div>
        <div className="order-3 min-w-0 pl-6 md:order-none md:shrink-0 md:basis-32 md:pl-0">
          {container.label ? (
            <span className="flex items-center gap-1.5 text-xs">
              {container.label.source === "printed" ? (
                <QrCode
                  className="text-muted-foreground size-3.5 shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <ScanLine
                  className="text-muted-foreground size-3.5 shrink-0"
                  aria-hidden="true"
                />
              )}
              <span className="sr-only">
                {container.label.source === "printed" ? "Printed" : "Scanned"}{" "}
                label
              </span>
              <span className="truncate font-mono">{container.label.code}</span>
              {container.label.scannedBack && (
                <>
                  <BadgeCheck
                    className="text-primary size-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span className="sr-only">, scanned back</span>
                </>
              )}
            </span>
          ) : open ? (
            <span className="text-primary text-xs font-medium">Scan below</span>
          ) : (
            <span className="text-muted-foreground text-xs">No label</span>
          )}
        </div>
        <div className="order-4 md:order-none md:shrink-0 md:basis-36">
          {active ? (
            <QuantityField
              id={ids.qty}
              container={container}
              scanId={ids.scan}
              onChange={(quantity) => onUpdate({ quantity })}
              onUnitChange={onUnitChange}
            />
          ) : (
            <span className="text-muted-foreground text-xs">Not taken</span>
          )}
        </div>
        <div className="order-5 min-w-0 flex-1 md:order-none md:flex-none md:shrink-0 md:basis-32">
          <StatusCell container={container} onHandoff={onHandoff} />
        </div>
      </div>

      <Collapsible open={open && !printMode}>
        <CollapsibleContent id={ids.panel}>
          <div className="bg-soft-background space-y-4 border-t px-3 py-3 md:pl-9">
            <div className="flex flex-col gap-3 md:flex-row md:items-start">
              {container.label && (
                <LabelPreview
                  patient={patient}
                  container={container}
                  code={container.label.code}
                  time={timeOfDateTimeLocal(container.collectedAt ?? visitAt)}
                  showPatient={showPatient}
                />
              )}
              <div className="min-w-0 flex-1 space-y-2">
                <Label htmlFor={ids.rowScan} className="text-xs">
                  {container.label ? "Replace label" : "Label"}
                </Label>
                <InputGroup className="h-10 md:h-10">
                  <InputGroupAddon>
                    <ScanLine aria-hidden="true" />
                  </InputGroupAddon>
                  <InputGroupInput
                    id={ids.rowScan}
                    value={rowScanValue}
                    placeholder={
                      container.label ? "Scan new label" : "Scan or type label"
                    }
                    onChange={(event) =>
                      onRowScanValueChange(event.target.value)
                    }
                    onKeyDown={(event) => {
                      if (event.key !== "Enter") return;
                      event.preventDefault();
                      onRowScan();
                    }}
                  />
                </InputGroup>
                {container.label && (
                  <div className="flex flex-wrap gap-2">
                    <Button size="xs" variant="outline" onClick={onReprint}>
                      <Printer data-icon="inline-start" aria-hidden="true" />
                      Reprint
                    </Button>
                    <Button size="xs" variant="outline" onClick={onNewNumber}>
                      <QrCode data-icon="inline-start" aria-hidden="true" />
                      New number
                    </Button>
                    <Button size="xs" variant="outline" onClick={onRemoveLabel}>
                      <X data-icon="inline-start" aria-hidden="true" />
                      Remove
                    </Button>
                  </div>
                )}
              </div>
            </div>

            <fieldset className="space-y-2">
              <legend className="pb-2 text-xs font-medium">
                Collection details{" "}
                <span className="text-muted-foreground font-normal">
                  · filled in from the test definition
                </span>
              </legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <DetailField
                  id={`${ids.panel}-at`}
                  label="Collected at"
                  changed={container.collectedAt !== null}
                >
                  <Input
                    id={`${ids.panel}-at`}
                    type="datetime-local"
                    className="h-9 md:h-9"
                    value={container.collectedAt ?? visitAt}
                    onChange={(event) =>
                      onUpdate({
                        collectedAt:
                          event.target.value === visitAt
                            ? null
                            : event.target.value,
                      })
                    }
                  />
                  {container.collectedAt === null && (
                    <p className="text-muted-foreground text-xs">
                      Same as visit
                    </p>
                  )}
                </DetailField>
                <DetailField
                  id={`${ids.panel}-site`}
                  label="Body site"
                  changed={container.site !== defaults.site}
                >
                  <NativeSelect
                    id={`${ids.panel}-site`}
                    className="w-full"
                    value={container.site ?? ""}
                    disabled={defaults.sites.length === 0}
                    onChange={(event) => onUpdate({ site: event.target.value })}
                  >
                    {defaults.sites.length === 0 ? (
                      <NativeSelectOption value="">
                        Not applicable
                      </NativeSelectOption>
                    ) : (
                      defaults.sites.map((site) => (
                        <NativeSelectOption key={site} value={site}>
                          {site}
                        </NativeSelectOption>
                      ))
                    )}
                  </NativeSelect>
                </DetailField>
                <DetailField
                  id={`${ids.panel}-method`}
                  label="Collection method"
                  changed={container.method !== defaults.method}
                >
                  <NativeSelect
                    id={`${ids.panel}-method`}
                    className="w-full"
                    value={container.method}
                    onChange={(event) =>
                      onUpdate({ method: event.target.value })
                    }
                  >
                    {defaults.methods.map((method) => (
                      <NativeSelectOption key={method} value={method}>
                        {method}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                </DetailField>
                <DetailField label="Fasting status">
                  <p className="flex h-9 items-center gap-1 text-sm">
                    {fastingText}
                    <span className="text-muted-foreground text-xs">
                      · set once for the visit
                    </span>
                  </p>
                </DetailField>
                <DetailField
                  id={`${ids.panel}-notes`}
                  label="Notes"
                  changed={container.notes.trim() !== ""}
                  className="sm:col-span-2"
                >
                  <Input
                    id={`${ids.panel}-notes`}
                    className="h-9 md:h-9"
                    value={container.notes}
                    placeholder={type.handling}
                    onChange={(event) =>
                      onUpdate({ notes: event.target.value })
                    }
                  />
                </DetailField>
              </div>
            </fieldset>

            <div className="flex flex-wrap items-center gap-2 border-t pt-3">
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={<Button size="xs" variant="outline" />}
                >
                  Not collected
                  <ChevronDown data-icon="inline-end" aria-hidden="true" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-auto min-w-56">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel>Reason</DropdownMenuLabel>
                    {NOT_COLLECTED_REASONS.map((reason) => (
                      <DropdownMenuItem
                        key={reason}
                        onClick={() => onNotCollected(reason)}
                      >
                        {reason}
                        {container.notCollected === reason && (
                          <Check className="ml-auto" aria-hidden="true" />
                        )}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuGroup>
                  {container.notCollected && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => onNotCollected(null)}>
                        Mark as collected
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
              {changed && (
                <Button size="xs" variant="outline" onClick={onResetDetails}>
                  Reset details
                </Button>
              )}
              <Button size="xs" className="ml-auto" onClick={onDone}>
                Done
                <Kbd variant="primary">Esc</Kbd>
              </Button>
            </div>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </li>
  );
}

function PrintBar({
  patient,
  containers,
  selection,
  options,
  visitTime,
  onSelectionChange,
  onOptionsChange,
  onCancel,
  onPrint,
  uid,
}: {
  patient: Patient;
  containers: ContainerState[];
  selection: ContainerKey[];
  options: PrintOptions;
  visitTime: string;
  onSelectionChange: (keys: ContainerKey[]) => void;
  onOptionsChange: (patch: Partial<PrintOptions>) => void;
  onCancel: () => void;
  onPrint: () => void;
  uid: string;
}) {
  const active = containers.filter(isActive);
  const withoutLabel = active.filter((container) => !container.label);
  const chosen = active.filter((container) =>
    selection.includes(container.key)
  );
  const total = chosen.length * options.copies;

  return (
    <section
      aria-label="Print QR labels"
      className="bg-card mb-3 space-y-3 rounded-lg border p-3"
    >
      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-auto text-sm font-medium">
          Print QR labels · {chosen.length} of {active.length} selected
        </p>
        <ButtonGroup aria-label="Quick select">
          <Button
            size="xs"
            variant="outline"
            onClick={() => onSelectionChange(active.map((c) => c.key))}
          >
            All {active.length}
          </Button>
          <Button
            size="xs"
            variant="outline"
            onClick={() => onSelectionChange(withoutLabel.map((c) => c.key))}
          >
            Without label {withoutLabel.length}
          </Button>
          <Button
            size="xs"
            variant="outline"
            onClick={() => onSelectionChange([])}
          >
            None
          </Button>
        </ButtonGroup>
        <Popover>
          <PopoverTrigger render={<Button size="xs" variant="outline" />}>
            <Settings2 data-icon="inline-start" aria-hidden="true" />
            Options
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80">
            <PopoverHeader>
              <PopoverTitle>Print options</PopoverTitle>
              <PopoverDescription>Saved for this counter.</PopoverDescription>
            </PopoverHeader>
            <div className="space-y-1.5">
              <Label htmlFor={`${uid}-printer`}>Printer</Label>
              <NativeSelect
                id={`${uid}-printer`}
                className="w-full"
                value={options.printer}
                onChange={(event) =>
                  onOptionsChange({ printer: event.target.value })
                }
              >
                {PRINTERS.map((printer) => (
                  <NativeSelectOption key={printer.value} value={printer.value}>
                    {printer.label}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-1.5">
              <p id={`${uid}-copies`} className="text-sm font-medium">
                Copies per container
              </p>
              <ToggleGroup
                variant="outline"
                size="sm"
                aria-labelledby={`${uid}-copies`}
                value={[String(options.copies)]}
                onValueChange={(value) => {
                  if (value[0]) onOptionsChange({ copies: Number(value[0]) });
                }}
              >
                {[1, 2, 3].map((copies) => (
                  <ToggleGroupItem
                    key={copies}
                    value={String(copies)}
                    className="px-3"
                  >
                    {copies}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor={`${uid}-show-patient`}>
                Patient name and age on label
              </Label>
              <Switch
                id={`${uid}-show-patient`}
                aria-label="Patient name and age on label"
                checked={options.showPatient}
                onCheckedChange={(checked) =>
                  onOptionsChange({ showPatient: checked })
                }
              />
            </div>
          </PopoverContent>
        </Popover>
        <Button size="xs" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button size="xs" disabled={total === 0} onClick={onPrint}>
          <Printer data-icon="inline-start" aria-hidden="true" />
          Print {plural(total, "label")}
        </Button>
      </div>
      {chosen.length > 0 ? (
        <ul
          aria-label="Labels to print"
          className="flex gap-3 overflow-x-auto pb-1"
        >
          {chosen.map((container) => (
            <li key={container.key} className="space-y-1">
              <LabelPreview
                patient={patient}
                container={container}
                code={container.label?.code ?? null}
                time={visitTime}
                showPatient={options.showPatient}
              />
              <p className="text-muted-foreground text-xs">
                {container.label ? "Reprint, same number" : "New number"}
                {options.copies > 1 && ` ×${options.copies}`}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground text-sm">
          Tick the containers you want labels for.
        </p>
      )}
    </section>
  );
}

function CollectSession({
  run,
  item,
  labels,
  scanInputRef,
  escapeRef,
  onFinish,
  onSwitchPatient,
  onClose,
}: {
  run: CollectionRun;
  item: QueueItem;
  labels: Record<string, LabelOwner>;
  scanInputRef: React.RefObject<HTMLInputElement | null>;
  escapeRef: React.RefObject<() => boolean>;
  onFinish: (result: CollectionResult) => void;
  onSwitchPatient: (patientId: string) => void;
  onClose: () => void;
}) {
  const patient = PATIENT_BY_ID[item.patientId];
  const uid = React.useId();
  const scanId = `${uid}-scan`;
  const lastScanId = `${uid}-last-scan`;
  const fastingId = `${uid}-fasting`;
  const rowScanId = `${uid}-row-scan`;
  const visitAtId = `${uid}-visit-at`;
  const qtyId = (key: ContainerKey) => `${uid}-qty-${key}`;
  const panelId = (key: ContainerKey) => `${uid}-panel-${key}`;
  const billPending = patient.bill.status === "pending";
  const nextItem = run.items[run.index + 1];
  const nextPatient = nextItem ? PATIENT_BY_ID[nextItem.patientId] : null;

  const specimenRequestIds = item.requestIds.filter(
    (id) => serviceDef(REQUEST_BY_ID[id].service).container
  );
  const noSpecimen = item.requestIds
    .map((id) => REQUEST_BY_ID[id])
    .filter((request) => !serviceDef(request.service).container);

  const [containers, setContainers] = React.useState(() =>
    buildContainers(patient, item.requestIds, labels)
  );
  const [openKey, setOpenKey] = React.useState<ContainerKey | null>(null);
  const [pendingCode, setPendingCode] = React.useState<string | null>(null);
  const [lastScan, setLastScan] = React.useState<LastScan | null>(null);
  const [scanValue, setScanValue] = React.useState("");
  const [rowScanValue, setRowScanValue] = React.useState("");
  const [visitAt, setVisitAt] = React.useState(() =>
    toDateTimeLocal(run.openedAt)
  );
  const [fasting, setFasting] = React.useState<FastingAnswer>(null);
  const [fastingHours, setFastingHours] = React.useState("");
  const [printMode, setPrintMode] = React.useState(false);
  const [printSelection, setPrintSelection] = React.useState<ContainerKey[]>(
    []
  );
  const [printOptions, setPrintOptions] = React.useState(readPrintOptions);

  const active = containers.filter(isActive);
  const labelled = active.filter((container) => container.label);
  const unlabelled = active.filter((container) => !container.label);
  const notCollectedCount = containers.length - active.length;
  const openContainer = containers.find((c) => c.key === openKey) ?? null;
  const visitTime = timeOfDateTimeLocal(visitAt);
  const printer =
    PRINTERS.find((option) => option.value === printOptions.printer) ??
    PRINTERS[0];
  const allServices = containers.flatMap(containerServices);
  const fastingServices = allServices
    .filter((service) => service.fasting)
    .sort(
      (a, b) =>
        (a.fasting === "required" ? 0 : 1) - (b.fasting === "required" ? 0 : 1)
    );
  const fastingNeeded = fastingServices.length > 0;
  const fastingFor = [
    ...new Set(fastingServices.map((s) => s.short ?? s.name)),
  ].join(" / ");
  const fastingText =
    fasting === "yes"
      ? `Fasting${fastingHours ? `, ${fastingHours} h` : ""}`
      : fasting === "no"
        ? "Not fasting"
        : "Not asked yet";
  const extras = alsoTake(patient, containers);

  const duplicateNotices = containers.flatMap((container) => {
    const counts = new Map<ServiceId, number>();
    for (const id of container.requestIds) {
      const service = REQUEST_BY_ID[id].service;
      counts.set(service, (counts.get(service) ?? 0) + 1);
    }
    return [...counts.entries()]
      .filter(([, count]) => count > 1)
      .map(([service, count]) => {
        const def = serviceDef(service);
        const covers = count === 2 ? "both" : `all ${count}`;
        return `Duplicate ${def.short ?? def.name} request: one ${CONTAINER_BY_KEY[container.key].name} covers ${covers}.`;
      });
  });

  const chip: { text: string; variant: BadgeVariant } = billPending
    ? { text: "Bill pending", variant: "destructive" }
    : pendingCode
      ? {
          text: `Tap the ${vesselNoun(unlabelled.map((c) => c.key))} ${pendingCode} is on`,
          variant: "warning",
        }
      : openContainer?.label
        ? {
            text: `Replace ${openContainer.label.code} on ${CONTAINER_BY_KEY[openContainer.key].name}`,
            variant: "warning",
          }
        : openContainer
          ? {
              text: `Label for ${CONTAINER_BY_KEY[openContainer.key].name}`,
              variant: "info",
            }
          : { text: "Any label", variant: "neutral" };

  // ── State changes ──

  function update(key: ContainerKey, patch: Partial<ContainerState>) {
    setContainers((current) =>
      current.map((c) => (c.key === key ? { ...c, ...patch } : c))
    );
  }

  function undoable(message: string, snapshot: ContainerState[]) {
    toast(message, {
      action: { label: "Undo", onClick: () => setContainers(snapshot) },
    });
  }

  function reject(code: string, reason: string) {
    setLastScan({ code, ok: false, text: reason });
  }

  function assign(code: string, key: ContainerKey) {
    const type = CONTAINER_BY_KEY[key];
    const replaced = containers.find((c) => c.key === key)?.label?.code;
    const snapshot = containers;
    update(key, {
      label: { code, source: "scanned", scannedBack: false },
      notCollected: null,
      autoNotCollected: false,
    });
    setPendingCode(null);
    setOpenKey(null);
    setRowScanValue("");
    setLastScan({ code, ok: true, text: type.name });
    undoable(
      replaced
        ? `${code} → ${type.name} · replaces ${replaced}`
        : `${code} → ${type.name}`,
      snapshot
    );
    focusSoon(qtyId(key));
  }

  /** The same rules for a hardware scan, the scan box and a row's scan box. */
  function handleScan(raw: string, rowKey: ContainerKey | null = null) {
    const code = normalizeCode(raw);
    if (!code) return;
    if (billPending) return reject(code, "Bill pending");

    const target = rowKey ?? openKey;
    const own = containers.find((c) => c.label?.code === code);
    if (own) {
      const ownName = CONTAINER_BY_KEY[own.key].name;
      if (target !== null && target !== own.key) {
        return reject(code, `Already on the ${ownName}`);
      }
      update(own.key, {
        label: own.label && { ...own.label, scannedBack: true },
      });
      setLastScan({ code, ok: true, text: `${ownName}, scanned back` });
      return;
    }

    const owner = labels[code];
    if (owner && owner.patientId !== patient.id) {
      const other = PATIENT_BY_ID[owner.patientId];
      const message = `${code} belongs to ${patientLine(other)}. Don't use this ${vesselWord(owner.container)}.`;
      toast(message);
      return reject(code, message);
    }
    if (owner) return reject(code, `${code} was used in an earlier collection`);

    const scannedPatient = findPatientByCode(code);
    if (scannedPatient) {
      if (scannedPatient.id === patient.id) {
        setLastScan({ code, ok: true, text: "This patient" });
        return;
      }
      onSwitchPatient(scannedPatient.id);
      return;
    }

    if (!isLabelCode(code))
      return reject(code, "Not a label or a patient code");
    if (target) return assign(code, target);
    if (unlabelled.length === 1) return assign(code, unlabelled[0].key);
    if (unlabelled.length === 0) {
      return reject(
        code,
        "Every container has a label. Open a row to replace one."
      );
    }
    setPendingCode(code);
    setLastScan({ code, ok: true, text: "Tap the container it's on" });
  }

  useScannerWedge({ enabled: true, onScan: (code) => handleScan(code) });

  function activateRow(key: ContainerKey) {
    const container = containers.find((c) => c.key === key);
    if (!container) return;
    if (printMode) {
      if (!isActive(container)) return;
      setPrintSelection((current) =>
        current.includes(key)
          ? current.filter((k) => k !== key)
          : [...current, key]
      );
      return;
    }
    if (pendingCode) {
      if (isActive(container) && !container.label) assign(pendingCode, key);
      return;
    }
    if (openKey === key) {
      setOpenKey(null);
      focusSoon(scanId);
      return;
    }
    setOpenKey(key);
    setRowScanValue("");
    focusSoon(rowScanId);
  }

  function answerFasting(answer: FastingAnswer) {
    setFasting(answer);
    setContainers((current) =>
      current.map((c) => {
        const services = containerServices(c);
        const needsFasting = services.every((s) => s.fasting === "required");
        if (answer === "no" && needsFasting && c.notCollected === null) {
          return {
            ...c,
            notCollected: NOT_FASTING_REASON,
            autoNotCollected: true,
          };
        }
        if (answer !== "no" && c.autoNotCollected) {
          return { ...c, notCollected: null, autoNotCollected: false };
        }
        return c;
      })
    );
  }

  function nonFastingNote(container: ContainerState) {
    if (fasting !== "no" || !isActive(container)) return null;
    const preferred = containerServices(container).filter(
      (s) => s.fasting === "preferred"
    );
    if (!preferred.length) return null;
    return `${preferred.map((s) => s.name).join(", ")} will be reported as non-fasting`;
  }

  function startPrint() {
    const withoutLabel = active.filter((c) => !c.label).map((c) => c.key);
    setPrintSelection(
      withoutLabel.length ? withoutLabel : active.map((c) => c.key)
    );
    setPrintMode(true);
    setOpenKey(null);
    setPendingCode(null);
  }

  function cancelPrint() {
    setPrintMode(false);
    focusSoon(scanId);
  }

  function changePrintOptions(patch: Partial<PrintOptions>) {
    const next = { ...printOptions, ...patch };
    savePrintOptions(next);
    setPrintOptions(next);
  }

  function print() {
    const chosen = active.filter((c) => printSelection.includes(c.key));
    if (!chosen.length) return;
    const fresh = new Map<ContainerKey, string>();
    for (const container of chosen) {
      if (!container.label) fresh.set(container.key, nextSampleNumber());
    }
    const reprinted = chosen.length - fresh.size;
    setContainers((current) =>
      current.map((c) => {
        const code = fresh.get(c.key);
        return code
          ? { ...c, label: { code, source: "printed", scannedBack: false } }
          : c;
      })
    );
    const parts = [
      fresh.size ? `${fresh.size} new` : null,
      reprinted ? `${reprinted} reprinted` : null,
    ].filter(Boolean);
    toast(
      `${plural(chosen.length * printOptions.copies, "label")} sent to ${printer.short} · ${parts.join(" · ")}`
    );
    setPrintMode(false);
    focusSoon(scanId);
  }

  function reprint(container: ContainerState) {
    if (!container.label) return;
    toast(`${container.label.code} sent to ${printer.short} again`);
  }

  function newNumber(container: ContainerState) {
    if (!container.label) return;
    const old = container.label.code;
    const code = nextSampleNumber();
    const snapshot = containers;
    update(container.key, {
      label: { code, source: "printed", scannedBack: false },
    });
    undoable(`${old} voided · ${code} sent to ${printer.short}`, snapshot);
  }

  function removeLabel(container: ContainerState) {
    if (!container.label) return;
    const snapshot = containers;
    update(container.key, { label: null });
    undoable(
      `${container.label.code} removed from ${CONTAINER_BY_KEY[container.key].name}`,
      snapshot
    );
    focusSoon(rowScanId);
  }

  function markNotCollected(container: ContainerState, reason: string | null) {
    const snapshot = containers;
    update(container.key, { notCollected: reason, autoNotCollected: false });
    if (reason) {
      setOpenKey(null);
      undoable(
        `${CONTAINER_BY_KEY[container.key].name}: not collected, ${reason.toLowerCase()}`,
        snapshot
      );
      focusSoon(scanId);
    }
  }

  function resetDetails(container: ContainerState) {
    const defaults = collectionDefaults(container.key, container.requestIds);
    update(container.key, {
      collectedAt: null,
      site: defaults.site,
      method: defaults.method,
      notes: "",
    });
  }

  function finish() {
    if (fastingNeeded && fasting === null) {
      toast(
        `Ask whether the patient is fasting. It's needed for ${fastingFor}.`
      );
      focusSoon(fastingId);
      return;
    }
    const missing = labelled.find((c) => {
      const exempt =
        CONTAINER_BY_KEY[c.key].takeHome && c.handoff?.state !== "received";
      return !exempt && c.quantity.trim() === "";
    });
    if (missing) {
      toast(
        `Enter the quantity for the ${CONTAINER_BY_KEY[missing.key].name}.`
      );
      focusSoon(qtyId(missing.key));
      return;
    }
    const now = new Date();
    const final = containers.map((c) =>
      CONTAINER_BY_KEY[c.key].takeHome && c.label && isActive(c) && !c.handoff
        ? { ...c, handoff: { state: "given" as const, at: clockTime(now) } }
        : c
    );
    const finalLabels: Record<string, LabelOwner> = {};
    for (const c of final) {
      if (c.label && isActive(c)) {
        finalLabels[c.label.code] = { patientId: patient.id, container: c.key };
      }
    }
    onFinish({
      patientId: patient.id,
      containers: final.map((c) => c.key),
      labels: finalLabels,
      updated: specimenRequestIds.length,
      sampleDue: final.some(
        (c) => isActive(c) && (!c.label || c.handoff?.state === "given")
      ),
      finishedAt: now,
    });
  }

  // Esc closes the open row (or the pending scan, or print mode) before the sheet.
  React.useEffect(() => {
    escapeRef.current = () => {
      if (pendingCode) {
        setPendingCode(null);
      } else if (openKey) {
        setOpenKey(null);
      } else if (printMode) {
        setPrintMode(false);
      } else {
        return false;
      }
      focusSoon(scanId);
      return true;
    };
  });

  // A new patient mounts a new session; put the cursor back in the scan box.
  React.useEffect(() => {
    const timer = window.setTimeout(() => scanInputRef.current?.focus(), 60);
    return () => window.clearTimeout(timer);
  }, [scanInputRef]);

  // ── Derived copy ──

  const description = [
    `${plural(specimenRequestIds.length, "service request")} in ${plural(containers.length, "container")}`,
    run.items.length > 1
      ? `patient ${run.index + 1} of ${run.items.length}`
      : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const destination = nextPatient ? `Next: ${nextPatient.token}` : "Finish";
  const finishLabel =
    containers.length === 0
      ? `Done · ${destination}`
      : unlabelled.length > 0
        ? `Save ${labelled.length}, ${unlabelled.length} pending · ${destination}`
        : `Collected · ${destination}`;
  const finishDisabled = active.length > 0 && labelled.length === 0;
  const progress = [
    `${labelled.length} of ${active.length} labelled`,
    unlabelled.length
      ? `${unlabelled.length} still ${unlabelled.length === 1 ? "needs" : "need"} a label`
      : null,
    notCollectedCount ? `${notCollectedCount} not collected` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const targetKeys = pendingCode ? unlabelled.map((c) => c.key) : [];

  return (
    <>
      <SheetHeader>
        <SheetTitle>Collect specimens</SheetTitle>
        <SheetDescription>{description}</SheetDescription>
      </SheetHeader>

      <SheetBody>
        <div className="space-y-2">
          {(noSpecimen.length > 0 || duplicateNotices.length > 0) && (
            <div className="grid items-start gap-2 md:grid-cols-2">
              {noSpecimen.length > 0 && (
                <Collapsible className="bg-card rounded-lg border">
                  <CollapsibleTrigger
                    render={
                      <button
                        type="button"
                        className="group/nospec hover:bg-soft-background focus-visible:ring-ring/50 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm outline-none focus-visible:ring-3"
                      />
                    }
                  >
                    <Layers
                      className="text-muted-foreground size-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span className="flex-1">
                      {plural(noSpecimen.length, "selected request")}{" "}
                      {noSpecimen.length === 1 ? "doesn't" : "don't"} need a
                      specimen
                    </span>
                    <ChevronDown
                      className="text-muted-foreground size-4 shrink-0 transition-transform group-data-panel-open/nospec:rotate-180 motion-reduce:transition-none"
                      aria-hidden="true"
                    />
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <ul className="space-y-2 border-t px-3 py-2">
                      {noSpecimen.map((request) => {
                        const def = serviceDef(request.service);
                        return (
                          <li key={request.id}>
                            <p className="text-sm font-medium">{def.name}</p>
                            <p className="text-muted-foreground text-xs">
                              {def.category} · {def.description}
                            </p>
                          </li>
                        );
                      })}
                    </ul>
                  </CollapsibleContent>
                </Collapsible>
              )}

              {duplicateNotices.map((notice) => (
                <Alert
                  key={notice}
                  variant="warning"
                  layout="horizontal"
                  role="status"
                  className="py-2"
                >
                  <TriangleAlert aria-hidden="true" />
                  <AlertTitle>{notice}</AlertTitle>
                </Alert>
              ))}
            </div>
          )}

          <section
            aria-label="Patient"
            className="bg-card flex flex-wrap items-center gap-3 rounded-lg border px-3 py-1.5"
          >
            <div className="bg-primary text-primary-foreground flex h-9 min-w-12 shrink-0 items-center justify-center rounded-md px-2 font-semibold tabular-nums">
              {patient.token}
            </div>
            <div className="min-w-0 flex-1">
              <p className="leading-snug font-semibold">
                {patient.name}{" "}
                <span className="text-muted-foreground font-normal">
                  · {patient.age} {patient.sex}
                </span>
              </p>
              <p className="text-muted-foreground text-xs">
                OP {patient.op} · Phone ending {lastFour(patient.phone)}
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {billBadge(patient)}
              {patient.flags.map((flag) => (
                <Badge key={flag.label} variant={flag.variant} size="sm">
                  {flag.label}
                </Badge>
              ))}
            </div>
          </section>

          {billPending && (
            <Alert variant="destructive" layout="horizontal" className="py-2">
              <Receipt aria-hidden="true" />
              <AlertTitle>
                Send the patient to billing. Labels can be added once the bill
                is paid.
              </AlertTitle>
            </Alert>
          )}

          <div className="bg-background sticky top-0 z-10 -mx-4 space-y-1.5 border-b px-4 pt-1 pb-1.5">
            <div className="flex flex-col gap-2 md:flex-row md:items-center">
              <InputGroup className="h-11 flex-1 md:h-10">
                <InputGroupAddon>
                  <ScanLine aria-hidden="true" />
                </InputGroupAddon>
                <InputGroupInput
                  id={scanId}
                  ref={scanInputRef}
                  value={scanValue}
                  placeholder="Scan the QR on a container, or type its number"
                  aria-label="Scan a label"
                  aria-describedby={lastScanId}
                  className="md:text-base"
                  onChange={(event) => setScanValue(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter") return;
                    event.preventDefault();
                    handleScan(scanValue);
                    setScanValue("");
                  }}
                />
                <InputGroupAddon align="inline-end">
                  <Badge
                    variant={chip.variant}
                    size="sm"
                    className="max-w-32 sm:max-w-64"
                  >
                    <span className="truncate">{chip.text}</span>
                  </Badge>
                </InputGroupAddon>
              </InputGroup>
              <Button
                variant="outline"
                onClick={startPrint}
                disabled={billPending || printMode || active.length === 0}
              >
                <Printer data-icon="inline-start" aria-hidden="true" />
                Print QR labels
                {unlabelled.length > 0 && (
                  <Badge variant="neutral" size="xs" counter>
                    {unlabelled.length}
                  </Badge>
                )}
              </Button>
            </div>
            <p
              id={lastScanId}
              aria-live="polite"
              className="text-muted-foreground flex min-h-4 flex-wrap items-center gap-x-1.5 text-xs"
            >
              {lastScan ? (
                <>
                  <span>Last scan</span>
                  <span className="text-foreground font-mono">
                    {lastScan.code}
                  </span>
                  {lastScan.ok ? (
                    <Check
                      className="text-primary size-3.5"
                      aria-hidden="true"
                    />
                  ) : (
                    <X
                      className="text-destructive size-3.5"
                      aria-hidden="true"
                    />
                  )}
                  <span className="sr-only">
                    {lastScan.ok ? "accepted" : "rejected"}
                  </span>
                  <span className={cn(!lastScan.ok && "text-destructive")}>
                    {lastScan.ok ? `→ ${lastScan.text}` : lastScan.text}
                  </span>
                </>
              ) : (
                "Last scan: none yet"
              )}
            </p>
            {pendingCode && (
              <Alert variant="warning" layout="horizontal" className="py-2">
                <TriangleAlert aria-hidden="true" />
                <AlertTitle>
                  {pendingCode} scanned. {vesselsPhrase(targetKeys)}{" "}
                  {targetKeys.length === 1 ? "has" : "have"} no label, so tap
                  the one it&apos;s stuck on.
                </AlertTitle>
                <AlertAction>
                  <Button
                    size="xs"
                    variant="outline"
                    onClick={() => setPendingCode(null)}
                  >
                    Cancel
                    <Kbd>Esc</Kbd>
                  </Button>
                </AlertAction>
              </Alert>
            )}
          </div>

          <section aria-label="Visit details">
            <div className="flex flex-wrap items-end gap-x-5 gap-y-2">
              <div className="space-y-1">
                <Label htmlFor={visitAtId} className="text-xs">
                  Collected at
                </Label>
                <Input
                  id={visitAtId}
                  type="datetime-local"
                  className="h-9 w-auto md:h-9"
                  value={visitAt}
                  onChange={(event) => setVisitAt(event.target.value)}
                />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-medium">Collected by</p>
                <p className="flex h-9 items-center text-sm">
                  {SIGNED_IN_USER}
                </p>
              </div>
              <div className="space-y-1">
                <p id={`${fastingId}-label`} className="text-xs font-medium">
                  Fasting
                  {fastingNeeded && (
                    <span className="text-muted-foreground font-normal">
                      {" "}
                      · needed for {fastingFor}
                    </span>
                  )}
                </p>
                <div className="flex items-center gap-2">
                  <ToggleGroup
                    variant="outline"
                    size="sm"
                    aria-labelledby={`${fastingId}-label`}
                    value={fasting ? [fasting] : []}
                    onValueChange={(value) =>
                      answerFasting(
                        (value[0] as FastingAnswer | undefined) ?? null
                      )
                    }
                  >
                    <ToggleGroupItem
                      id={fastingId}
                      value="yes"
                      className="px-3"
                    >
                      Yes
                    </ToggleGroupItem>
                    <ToggleGroupItem value="no" className="px-3">
                      No
                    </ToggleGroupItem>
                  </ToggleGroup>
                  {fasting === "yes" && (
                    <InputGroup className="h-8 w-20 md:h-8">
                      <InputGroupInput
                        inputMode="numeric"
                        aria-label="Hours since the last meal"
                        placeholder="10"
                        value={fastingHours}
                        className="px-2"
                        onChange={(event) =>
                          setFastingHours(event.target.value.replace(/\D/g, ""))
                        }
                      />
                      <InputGroupAddon align="inline-end">h</InputGroupAddon>
                    </InputGroup>
                  )}
                </div>
              </div>
              <p className="text-muted-foreground basis-full text-xs md:flex-1 md:basis-0 md:self-center">
                Body site, method and time come from each test&apos;s
                definition. Open a row only to change them.
              </p>
            </div>
          </section>

          {extras.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-muted-foreground text-xs font-medium">
                Also take
              </span>
              {extras.map((extra) => (
                <Badge key={extra} variant="neutral" size="sm">
                  {extra}
                </Badge>
              ))}
            </div>
          )}

          <section aria-labelledby={`${uid}-containers`}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 pb-2">
              <h3 id={`${uid}-containers`} className="text-sm font-semibold">
                {plural(containers.length, "container")} from the tray · in
                order of draw
              </h3>
              <p className="text-muted-foreground text-xs">
                Tap a row to open it: label, quantity and details
              </p>
            </div>

            {printMode && (
              <PrintBar
                uid={uid}
                patient={patient}
                containers={containers}
                selection={printSelection}
                options={printOptions}
                visitTime={visitTime}
                onSelectionChange={setPrintSelection}
                onOptionsChange={changePrintOptions}
                onCancel={cancelPrint}
                onPrint={print}
              />
            )}

            {containers.length === 0 ? (
              <Empty className="rounded-lg border p-6">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <TestTube aria-hidden="true" />
                  </EmptyMedia>
                  <EmptyTitle>Nothing to collect</EmptyTitle>
                  <EmptyDescription>
                    None of the selected requests need a specimen.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <div className="overflow-hidden rounded-lg border">
                <div
                  aria-hidden="true"
                  className="bg-soft-background text-muted-foreground hidden items-center gap-x-3 border-b px-3 py-1.5 text-xs font-medium md:flex"
                >
                  {printMode && <span className="w-5 shrink-0" />}
                  <span className="shrink-0 basis-44">Container</span>
                  <span className="flex-1">Tests</span>
                  <span className="shrink-0 basis-32">Label</span>
                  <span className="shrink-0 basis-36">Quantity</span>
                  <span className="shrink-0 basis-32">Status</span>
                  <span className="w-4 shrink-0" />
                </div>
                <ul aria-label="Containers">
                  {containers.map((container, index) => (
                    <ContainerRow
                      key={container.key}
                      container={container}
                      index={index}
                      patient={patient}
                      open={openKey === container.key}
                      printMode={printMode}
                      printSelected={printSelection.includes(container.key)}
                      target={
                        !pendingCode
                          ? "none"
                          : targetKeys.includes(container.key)
                            ? "target"
                            : "dimmed"
                      }
                      ids={{
                        qty: qtyId(container.key),
                        panel: panelId(container.key),
                        rowScan: rowScanId,
                        scan: scanId,
                      }}
                      visitAt={visitAt}
                      fastingText={fastingText}
                      nonFastingNote={nonFastingNote(container)}
                      showPatient={printOptions.showPatient}
                      rowScanValue={rowScanValue}
                      onRowScanValueChange={setRowScanValue}
                      onRowScan={() => {
                        handleScan(rowScanValue, container.key);
                        setRowScanValue("");
                      }}
                      onActivate={() => activateRow(container.key)}
                      onUpdate={(patch) => update(container.key, patch)}
                      onUnitChange={(unit) =>
                        update(container.key, {
                          unit,
                          quantity: convertQuantity(container, unit),
                        })
                      }
                      onReprint={() => reprint(container)}
                      onNewNumber={() => newNumber(container)}
                      onRemoveLabel={() => removeLabel(container)}
                      onNotCollected={(reason) =>
                        markNotCollected(container, reason)
                      }
                      onResetDetails={() => resetDetails(container)}
                      onDone={() => {
                        setOpenKey(null);
                        focusSoon(scanId);
                      }}
                      onHandoff={(state) =>
                        update(container.key, {
                          handoff: { state, at: clockTime(new Date()) },
                        })
                      }
                    />
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>
      </SheetBody>

      <SheetFooter>
        <div className="flex w-full flex-col gap-3 md:flex-row md:items-center">
          {printMode ? (
            <>
              <p className="text-muted-foreground flex-1 text-sm">
                {printSelection.length} of {active.length} selected ·{" "}
                {printer.short}
              </p>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={cancelPrint}>
                  Cancel
                </Button>
                <Button onClick={print} disabled={printSelection.length === 0}>
                  <Printer data-icon="inline-start" aria-hidden="true" />
                  Print{" "}
                  {plural(
                    printSelection.length * printOptions.copies,
                    "QR label"
                  )}
                </Button>
              </div>
            </>
          ) : (
            <>
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="text-sm">{progress}</p>
                <Progress
                  aria-label="Containers labelled"
                  value={
                    active.length
                      ? (labelled.length / active.length) * 100
                      : 100
                  }
                  className="max-w-md"
                />
              </div>
              <div className="flex flex-wrap justify-end gap-2">
                <Button variant="outline" onClick={onClose}>
                  Close
                </Button>
                <Button onClick={finish} disabled={finishDisabled}>
                  {finishLabel}
                  <ArrowRight data-icon="inline-end" aria-hidden="true" />
                </Button>
              </div>
            </>
          )}
        </div>
      </SheetFooter>
    </>
  );
}

function CollectSheet({
  open,
  run,
  labels,
  onClose,
  onFinish,
  onSwitchPatient,
}: {
  open: boolean;
  run: CollectionRun | null;
  labels: Record<string, LabelOwner>;
  onClose: () => void;
  onFinish: (result: CollectionResult) => void;
  onSwitchPatient: (patientId: string) => void;
}) {
  const scanInputRef = React.useRef<HTMLInputElement>(null);
  const escapeRef = React.useRef<() => boolean>(() => false);
  const item = run ? run.items[run.index] : null;

  return (
    <Sheet
      open={open}
      onOpenChange={(nextOpen, details) => {
        if (nextOpen) return;
        if (details.reason === "escape-key" && escapeRef.current()) {
          details.cancel();
          return;
        }
        onClose();
      }}
    >
      <SheetContent side="right" size="xl" initialFocus={scanInputRef}>
        {run && item && (
          <CollectSession
            key={run.serial}
            run={run}
            item={item}
            labels={labels}
            scanInputRef={scanInputRef}
            escapeRef={escapeRef}
            onFinish={onFinish}
            onSwitchPatient={onSwitchPatient}
            onClose={onClose}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}

// ─── Service Requests list ────────────────────────────────────────────────────

type RequestTab = RequestStatus | "more";

const TABS: { value: RequestTab; label: string }[] = [
  { value: "active", label: "Active" },
  { value: "on-hold", label: "On Hold" },
  { value: "completed", label: "Completed" },
  { value: "draft", label: "Draft" },
  { value: "more", label: "More" },
];

const STATUS_BADGE: Record<
  RequestStatus,
  { label: string; variant: BadgeVariant }
> = {
  active: { label: "Active", variant: "success" },
  "on-hold": { label: "On hold", variant: "warning" },
  completed: { label: "Completed", variant: "neutral" },
  draft: { label: "Draft", variant: "neutral" },
};

const FILTER_FIELDS: FilterFieldConfig<string>[] = [
  {
    key: "category",
    label: "Category",
    type: "multiselect",
    icon: <FlaskRound className="size-4" />,
    defaultOperator: "is_any_of",
    options: [
      { value: "Laboratory", label: "Laboratory" },
      { value: "Imaging", label: "Imaging" },
      { value: "Procedure", label: "Procedure" },
      { value: "Therapy", label: "Therapy" },
    ],
  },
  {
    key: "priority",
    label: "Priority",
    type: "select",
    icon: <TriangleAlert className="size-4" />,
    defaultOperator: "is",
    options: [
      { value: "routine", label: "Routine" },
      { value: "urgent", label: "Urgent" },
    ],
  },
  {
    key: "location",
    label: "Location",
    type: "multiselect",
    icon: <MapPin className="size-4" />,
    defaultOperator: "is_any_of",
    options: [...new Set(PATIENTS.map((patient) => patient.ward))].map(
      (ward) => ({ value: ward, label: ward })
    ),
  },
  {
    key: "date",
    label: "Date",
    type: "select",
    icon: <CalendarDays className="size-4" />,
    defaultOperator: "is",
    options: [
      { value: "today", label: "Today" },
      { value: "yesterday", label: "Yesterday" },
      { value: "week", label: "Last 7 days" },
    ],
  },
];

function summarizeFilter(
  filter: Filter<string>,
  field: FilterFieldConfig<string>
) {
  return filter.values
    .map(
      (value) => field.options?.find((o) => o.value === value)?.label ?? value
    )
    .join(", ");
}

function matchesFilter(filter: Filter<string>, request: ServiceRequest) {
  if (!filter.values.length) return true;
  let hit: boolean;
  switch (filter.field) {
    case "category":
      hit = filter.values.includes(serviceDef(request.service).category);
      break;
    case "priority":
      hit = filter.values.includes(request.priority);
      break;
    case "location":
      hit = filter.values.includes(PATIENT_BY_ID[request.patientId].ward);
      break;
    case "date":
      hit = filter.values.some((value) =>
        value === "today"
          ? request.daysAgo === 0
          : value === "yesterday"
            ? request.daysAgo === 1
            : request.daysAgo < 7
      );
      break;
    default:
      hit = true;
  }
  return filter.operator.includes("not") ? !hit : hit;
}

/** The second and later requests for the same service, per patient. */
const DUPLICATE_REQUEST_IDS = (() => {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const request of SERVICE_REQUESTS) {
    if (request.status !== "active") continue;
    const key = `${request.patientId}:${request.service}`;
    if (seen.has(key)) duplicates.add(request.id);
    seen.add(key);
  }
  return duplicates;
})();

function activeRequestIds(patientId: string) {
  return SERVICE_REQUESTS.filter(
    (r) => r.patientId === patientId && r.status === "active"
  ).map((r) => r.id);
}

interface Outcome {
  at: string;
  sampleDue: boolean;
}

function GroupHeaderRow({
  id,
  patient,
  requests,
  selected,
  collapsed,
  highlighted,
  outcome,
  onToggleSelect,
  onToggleCollapse,
  onCollect,
}: {
  id: string;
  patient: Patient;
  requests: ServiceRequest[];
  selected: Set<string>;
  collapsed: boolean;
  highlighted: boolean;
  outcome: Outcome | undefined;
  onToggleSelect: (checked: boolean) => void;
  onToggleCollapse: () => void;
  onCollect: () => void;
}) {
  const count = requests.filter((r) => selected.has(r.id)).length;
  return (
    <TableRow
      id={id}
      className={cn(
        "bg-soft-background hover:bg-soft-background transition-colors motion-reduce:transition-none",
        highlighted && "bg-primary/10 hover:bg-primary/10"
      )}
    >
      <TableCell className="w-10 align-top">
        <Checkbox
          checked={count > 0 && count === requests.length}
          indeterminate={count > 0 && count < requests.length}
          onCheckedChange={(checked) => onToggleSelect(checked)}
          aria-label={`Select all requests for ${patient.name}`}
          className="mt-2"
        />
      </TableCell>
      <TableCell colSpan={5} className="whitespace-normal">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <Button
            variant="ghost"
            size="icon-xs"
            aria-expanded={!collapsed}
            aria-label={`${collapsed ? "Show" : "Hide"} requests for ${patient.name}`}
            onClick={onToggleCollapse}
          >
            <ChevronDown
              className={cn(
                "transition-transform motion-reduce:transition-none",
                collapsed && "-rotate-90"
              )}
              aria-hidden="true"
            />
          </Button>
          <div className="min-w-0">
            <p className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-semibold">{patient.name}</span>
              <span className="text-muted-foreground text-sm">
                {patient.age} {patient.sex}
              </span>
            </p>
            <p className="text-muted-foreground font-mono text-xs break-all">
              {patient.id}
            </p>
          </div>
          <Badge variant="neutral" size="sm">
            {plural(requests.length, "request")}
          </Badge>
          {patient.bill.status === "pending" && (
            <Badge variant="destructive" size="sm">
              Bill pending
            </Badge>
          )}
          {outcome &&
            (outcome.sampleDue ? (
              <Badge variant="sky" size="sm">
                Sample due
              </Badge>
            ) : (
              <Badge variant="success" size="sm">
                Collected {outcome.at}
              </Badge>
            ))}
          <Button
            variant="outline"
            size="xs"
            className="ml-auto"
            onClick={onCollect}
          >
            Collect specimen
            <ArrowRight data-icon="inline-end" aria-hidden="true" />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}

function RequestRow({
  request,
  selected,
  tags,
  onSelect,
  onTagsChange,
}: {
  request: ServiceRequest;
  selected: boolean;
  tags: string[];
  onSelect: (checked: boolean) => void;
  onTagsChange: (tags: string[]) => void;
}) {
  const service = serviceDef(request.service);
  const patient = PATIENT_BY_ID[request.patientId];
  const status = STATUS_BADGE[request.status];
  return (
    <TableRow data-state={selected ? "selected" : undefined}>
      <TableCell className="w-10">
        <Checkbox
          checked={selected}
          onCheckedChange={(checked) => onSelect(checked)}
          aria-label={`Select ${service.name}`}
        />
      </TableCell>
      <TableCell className="min-w-64 whitespace-normal">
        <p className="flex flex-wrap items-center gap-2">
          <span className="font-medium">{service.name}</span>
          {DUPLICATE_REQUEST_IDS.has(request.id) && (
            <Badge variant="warning" size="sm">
              Duplicate
            </Badge>
          )}
        </p>
        <p className="text-muted-foreground line-clamp-2 text-xs">
          {service.description}
        </p>
      </TableCell>
      <TableCell>
        <div className="flex flex-col items-start gap-1">
          <Badge variant={status.variant} size="sm">
            {status.label}
          </Badge>
          {request.priority === "urgent" ? (
            <Badge variant="destructive" size="sm">
              Urgent
            </Badge>
          ) : (
            <Badge variant="neutral" size="sm">
              Routine
            </Badge>
          )}
        </div>
      </TableCell>
      <TableCell>
        <TagSelector
          options={TAG_OPTIONS}
          value={tags}
          onValueChange={onTagsChange}
          placeholder="Add tags"
        />
      </TableCell>
      <TableCell>
        <p className="text-sm">{patient.ward}</p>
        <p className="flex items-center gap-1 pt-1 pl-2">
          <CornerDownRight
            className="text-muted-foreground size-3.5"
            aria-hidden="true"
          />
          <Badge variant="sky" size="sm">
            {patient.bed}
          </Badge>
        </p>
      </TableCell>
      <TableCell className="text-right">
        <Button variant="ghost" size="xs">
          See details
          <ArrowRight data-icon="inline-end" aria-hidden="true" />
        </Button>
      </TableCell>
    </TableRow>
  );
}

// ─── Template ─────────────────────────────────────────────────────────────────

export function CollectSpecimenTemplate() {
  const uid = React.useId();
  const groupRowId = (patientId: string) => `${uid}-group-${patientId}`;
  const [tab, setTab] = React.useState<RequestTab>("active");
  const [search, setSearch] = React.useState("");
  const [filters, setFilters] = React.useState<Filter<string>[]>([]);
  const [selected, setSelected] = React.useState<Set<string>>(() => new Set());
  const [collapsed, setCollapsed] = React.useState<Set<string>>(
    () => new Set()
  );
  const [tags, setTags] = React.useState(INITIAL_TAGS);
  const [labels, setLabels] = React.useState(INITIAL_LABELS);
  const [outcomes, setOutcomes] = React.useState<Record<string, Outcome>>({});
  const [run, setRun] = React.useState<CollectionRun | null>(null);
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const [scanOpen, setScanOpen] = React.useState(false);
  const [scanDraft, setScanDraft] = React.useState("");
  const [highlight, setHighlight] = React.useState<string | null>(null);
  const scanFieldRef = React.useRef<HTMLInputElement>(null);

  const query = search.trim().toLowerCase();
  const visible = SERVICE_REQUESTS.filter((request) => {
    if (request.status !== tab) return false;
    const patient = PATIENT_BY_ID[request.patientId];
    const service = serviceDef(request.service);
    if (
      query &&
      ![patient.name, patient.token, patient.op, service.name].some((text) =>
        text.toLowerCase().includes(query)
      )
    ) {
      return false;
    }
    return filters.every((filter) => matchesFilter(filter, request));
  });
  const groups = PATIENTS.map((patient) => ({
    patient,
    requests: visible.filter((r) => r.patientId === patient.id),
  })).filter((group) => group.requests.length > 0);

  const selectedIds = SERVICE_REQUESTS.filter((r) => selected.has(r.id));
  const selectedPatients = new Set(selectedIds.map((r) => r.patientId));
  const visibleSelected = visible.filter((r) => selected.has(r.id)).length;
  const allSelected = visible.length > 0 && visibleSelected === visible.length;
  const bulkText = selectedIds.length
    ? `${selectedIds.length} selected across ${plural(selectedPatients.size, "patient")}`
    : `${plural(visible.length, "request")} · ${plural(groups.length, "patient")}`;

  function setSelection(ids: string[], checked: boolean) {
    setSelected((current) => {
      const next = new Set(current);
      for (const id of ids) {
        if (checked) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  }

  function expand(patientId: string) {
    setCollapsed((current) => {
      const next = new Set(current);
      next.delete(patientId);
      return next;
    });
  }

  function startRun(items: QueueItem[]) {
    const queue = items.filter((item) => item.requestIds.length > 0);
    if (!queue.length) return;
    const openedAt = new Date();
    setRun((previous) => ({
      items: queue,
      index: 0,
      serial: (previous?.serial ?? 0) + 1,
      openedAt,
    }));
    setSheetOpen(true);
  }

  function collectSelected() {
    startRun(
      PATIENTS.map((patient) => ({
        patientId: patient.id,
        requestIds: selectedIds
          .filter((r) => r.patientId === patient.id)
          .map((r) => r.id),
      }))
    );
  }

  function collectPatient(patientId: string) {
    startRun([{ patientId, requestIds: activeRequestIds(patientId) }]);
  }

  function handleFinish(result: CollectionResult) {
    const patient = PATIENT_BY_ID[result.patientId];
    setLabels((current) => {
      const kept = Object.entries(current).filter(
        ([, owner]) =>
          !(
            owner.patientId === result.patientId &&
            result.containers.includes(owner.container)
          )
      );
      return { ...Object.fromEntries(kept), ...result.labels };
    });
    setOutcomes((current) => ({
      ...current,
      [result.patientId]: {
        at: clockTime(result.finishedAt),
        sampleDue: result.sampleDue,
      },
    }));
    setSelection(
      SERVICE_REQUESTS.filter((r) => r.patientId === result.patientId).map(
        (r) => r.id
      ),
      false
    );
    toast(
      `${patient.token}: ${plural(result.updated, "service request")} updated`
    );
    if (run && run.index + 1 < run.items.length) {
      setRun({
        ...run,
        index: run.index + 1,
        serial: run.serial + 1,
        openedAt: new Date(),
      });
    } else {
      setSheetOpen(false);
    }
  }

  /** Scan rule 4 in the sheet: an OP number or patient QR switches patient. */
  function switchPatient(patientId: string) {
    if (!run) return;
    const current = run.items[run.index];
    const incoming = run.items.find((item) => item.patientId === patientId) ?? {
      patientId,
      requestIds: activeRequestIds(patientId),
    };
    const done = run.items.slice(0, run.index);
    const rest = run.items
      .slice(run.index + 1)
      .filter((item) => item.patientId !== patientId);
    setRun({
      items: [...done, incoming, current, ...rest],
      index: run.index,
      serial: run.serial + 1,
      openedAt: new Date(),
    });
    toast(
      `Switched to ${patientLine(PATIENT_BY_ID[patientId])}. ${PATIENT_BY_ID[current.patientId].token} is next.`
    );
  }

  function handleListScan(raw: string) {
    const code = normalizeCode(raw);
    if (!code) return;
    const patient = findPatientByCode(code);
    if (patient) {
      const ids = activeRequestIds(patient.id);
      setTab("active");
      setFilters([]);
      setSearch(patient.name);
      setSelected(new Set(ids));
      expand(patient.id);
      toast(
        `${patientLine(patient)}: ${plural(ids.length, "request")} selected`,
        {
          action: {
            label: "Collect",
            onClick: () =>
              startRun([{ patientId: patient.id, requestIds: ids }]),
          },
        }
      );
      return;
    }
    const owner = labels[code];
    if (owner) {
      const found = PATIENT_BY_ID[owner.patientId];
      setTab("active");
      setFilters([]);
      setSearch("");
      expand(found.id);
      setHighlight(found.id);
      toast(
        `${code} is on ${patientLine(found)}'s ${CONTAINER_BY_KEY[owner.container].name}`
      );
      return;
    }
    toast(`No patient or specimen found for ${code}`);
  }

  useScannerWedge({
    enabled: !sheetOpen && !scanOpen,
    onScan: handleListScan,
    onShortcut: (key) => {
      if (key.toLowerCase() === "s") setScanOpen(true);
    },
  });

  // Briefly highlight the group a specimen QR points to.
  React.useEffect(() => {
    if (!highlight) return;
    document.getElementById(groupRowId(highlight))?.scrollIntoView({
      block: "center",
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
    const timer = window.setTimeout(() => setHighlight(null), 2000);
    return () => window.clearTimeout(timer);
    // groupRowId only depends on `uid`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [highlight]);

  return (
    <section
      aria-labelledby={`${uid}-title`}
      className="bg-background space-y-4 rounded-xl border p-4 md:p-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-muted-foreground text-sm">test 81</p>
          <h2 id={`${uid}-title`} className="text-2xl font-semibold">
            Service Requests
          </h2>
        </div>
        <Popover
          open={scanOpen}
          onOpenChange={(open) => {
            setScanOpen(open);
            if (!open) setScanDraft("");
          }}
        >
          <PopoverTrigger render={<Button />}>
            <ScanLine data-icon="inline-start" aria-hidden="true" />
            Scan the QR code
            <Kbd variant="primary">S</Kbd>
          </PopoverTrigger>
          <PopoverContent
            align="end"
            className="w-80"
            initialFocus={scanFieldRef}
          >
            <PopoverHeader>
              <PopoverTitle>Scan the QR code</PopoverTitle>
              <PopoverDescription>
                Scan a patient QR, an OP number or a specimen label.
              </PopoverDescription>
            </PopoverHeader>
            <InputGroup>
              <InputGroupAddon>
                <ScanLine aria-hidden="true" />
              </InputGroupAddon>
              <InputGroupInput
                ref={scanFieldRef}
                value={scanDraft}
                aria-label="Code"
                placeholder="Scan or type a code"
                onChange={(event) => setScanDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key !== "Enter") return;
                  event.preventDefault();
                  handleListScan(scanDraft);
                  setScanDraft("");
                  setScanOpen(false);
                }}
              />
            </InputGroup>
          </PopoverContent>
        </Popover>
      </div>

      <Tabs
        value={tab}
        onValueChange={(value) => {
          setTab(value as RequestTab);
          setSelected(new Set());
        }}
      >
        <TabsList variant="line" className="max-w-full overflow-x-auto">
          {TABS.map((option) => (
            <TabsTrigger key={option.value} value={option.value}>
              {option.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="flex flex-col gap-2 md:flex-row md:items-start">
        <InputGroup className="md:max-w-sm">
          <InputGroupAddon>
            <Search aria-hidden="true" />
          </InputGroupAddon>
          <InputGroupInput
            value={search}
            placeholder="Search patient or service"
            aria-label="Search patient or service"
            onChange={(event) => setSearch(event.target.value)}
          />
          {search && (
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                size="icon-xs"
                aria-label="Clear search"
                onClick={() => setSearch("")}
              >
                <X aria-hidden="true" />
              </InputGroupButton>
            </InputGroupAddon>
          )}
        </InputGroup>
        <Filters
          filters={filters}
          fields={FILTER_FIELDS}
          onChange={setFilters}
          toolbarSummary={summarizeFilter}
        />
      </div>

      <div className="bg-soft-background flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border px-3 py-2">
        <label className="flex items-center gap-2 text-sm font-medium">
          <Checkbox
            checked={allSelected}
            indeterminate={visibleSelected > 0 && !allSelected}
            disabled={visible.length === 0}
            onCheckedChange={(checked) =>
              setSelection(
                visible.map((r) => r.id),
                checked
              )
            }
          />
          Select all
        </label>
        <span className="text-muted-foreground text-sm">{bulkText}</span>
        <div className="ml-auto flex gap-2">
          {selectedIds.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSelected(new Set())}
            >
              Clear
            </Button>
          )}
          <Button
            size="sm"
            disabled={!selectedIds.length}
            onClick={collectSelected}
          >
            Collect specimen
            {selectedPatients.size > 1 &&
              ` · ${selectedPatients.size} patients`}
            <ArrowRight data-icon="inline-end" aria-hidden="true" />
          </Button>
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-10">
              <span className="sr-only">Select</span>
            </TableHead>
            <TableHead>Service type</TableHead>
            <TableHead>Status / Priority</TableHead>
            <TableHead>Tags</TableHead>
            <TableHead>Location</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {groups.length === 0 && (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={6}>
                <Empty className="p-8">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <Search aria-hidden="true" />
                    </EmptyMedia>
                    <EmptyTitle>No service requests</EmptyTitle>
                    <EmptyDescription>
                      {query || filters.length
                        ? "Nothing matches this search. Check the spelling or clear the filters."
                        : "There are no requests in this tab."}
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              </TableCell>
            </TableRow>
          )}
          {groups.map(({ patient, requests }) => {
            const isCollapsed = collapsed.has(patient.id);
            return (
              <React.Fragment key={patient.id}>
                <GroupHeaderRow
                  id={groupRowId(patient.id)}
                  patient={patient}
                  requests={requests}
                  selected={selected}
                  collapsed={isCollapsed}
                  highlighted={highlight === patient.id}
                  outcome={outcomes[patient.id]}
                  onToggleSelect={(checked) =>
                    setSelection(
                      requests.map((r) => r.id),
                      checked
                    )
                  }
                  onToggleCollapse={() =>
                    setCollapsed((current) => {
                      const next = new Set(current);
                      if (next.has(patient.id)) next.delete(patient.id);
                      else next.add(patient.id);
                      return next;
                    })
                  }
                  onCollect={() => collectPatient(patient.id)}
                />
                {!isCollapsed &&
                  requests.map((request) => (
                    <RequestRow
                      key={request.id}
                      request={request}
                      selected={selected.has(request.id)}
                      tags={tags[request.id] ?? []}
                      onSelect={(checked) =>
                        setSelection([request.id], checked)
                      }
                      onTagsChange={(next) =>
                        setTags((current) => ({
                          ...current,
                          [request.id]: next,
                        }))
                      }
                    />
                  ))}
              </React.Fragment>
            );
          })}
        </TableBody>
      </Table>

      <CollectSheet
        open={sheetOpen}
        run={run}
        labels={labels}
        onClose={() => setSheetOpen(false)}
        onFinish={handleFinish}
        onSwitchPatient={switchPatient}
      />
    </section>
  );
}
