export const locales = ["en", "so"] as const;
export type Locale = (typeof locales)[number];
export function isLocale(value: string): value is Locale {
  return value === "en" || value === "so";
}
const en = {
  events: "Your events",
  account: "Your account",
  language: "Af Soomaali",
  skip: "Skip to content",
  signout: "Sign out",
  login: "Welcome back.",
  register: "Create your account.",
  recovery: "Reset your password.",
  reset: "Choose a new password.",
  loginIntro: "Sign in to plan your next gathering.",
  registerIntro: "Create an account to start planning your first event.",
  previewEmail:
    "Only the project team can receive account emails during this preview. Guests can open their invitation without an account.",
  recoveryIntro: "We’ll send a password reset link to your email.",
  resetIntro: "Use at least ten characters.",
  email: "Email address",
  password: "Password",
  newPassword: "New password",
  name: "Your name",
  signin: "Sign in",
  signup: "Create account",
  recover: "Send reset link",
  update: "Save password",
  forgot: "Forgot your password?",
  newAccount: "New to Casuum?",
  hasAccount: "Already have an account?",
  back: "Back to sign in",
  invalid: "Check the details you entered and try again.",
  failed: "We couldn’t complete that request. Please try again.",
  badLogin: "Check your email and password, then try again.",
  checkMail: "Check your inbox for a link from Casuum.",
  updated: "Your changes have been saved.",
  workspace: "Casuum",
  emptyTitle: "Let’s plan your first event.",
  emptyText: "Start with a name and date. Then design your invitation and add guests.",
  newEvent: "Create an event",
  upcoming: "Your occasions",
  place: "Venue",
  capacity: "Guest limit",
  date: "Event date",
  time: "Local time",
  kind: "Occasion",
  title: "Event name",
  save: "Save changes",
  cancel: "Cancel",
  loading: "Loading…",
  tryAgain: "Try again",
  errorTitle: "We couldn’t open this page.",
  missing: "This page is unavailable.",
  openEvent: "Open event",
  details: "Event details",
  design: "Invitation",
  guests: "Guest list",
  team: "Your team",
  entry: "At the door",
  next: "Continue",
  previous: "Back",
  state: {
    draft: "Draft",
    published: "Published",
    completed: "Completed",
    canceled: "Canceled",
    archived: "Archived",
  },
  kinds: {
    wedding: "Wedding",
    engagement: "Engagement",
    birthday: "Birthday",
    graduation: "Graduation",
    dinner: "Dinner",
    corporate: "Business event",
    conference: "Conference",
    other: "Other",
  },
};
const so: typeof en = {
  events: "Munaasabadahaaga",
  account: "Akoonkaaga",
  language: "English",
  skip: "U gudub nuxurka",
  signout: "Ka bax",
  login: "Soo dhawoow.",
  register: "Samee akoon.",
  recovery: "Dib u deji erayga sirta ah.",
  reset: "Dooro eray sir ah oo cusub.",
  loginIntro: "Soo gal si aad u qorshayso kulankaaga xiga.",
  registerIntro: "Samee akoon si aad u qorshayso munaasabaddaada koowaad.",
  previewEmail:
    "Inta tijaabadani socoto, kooxda mashruuca oo keliya ayaa heli karta iimayllada akoonka. Martidu casuumaadda way furi karaan akoon la’aan.",
  recoveryIntro: "Waxaan iimayl kuu soo diri doonnaa xiriir aad erayga sirta ah ku beddesho.",
  resetIntro: "Adeegso ugu yaraan toban xaraf.",
  email: "Cinwaanka iimaylka",
  password: "Erayga sirta ah",
  newPassword: "Eray sir ah oo cusub",
  name: "Magacaaga",
  signin: "Soo gal",
  signup: "Samee akoon",
  recover: "Soo dir xiriirka",
  update: "Kaydi erayga sirta ah",
  forgot: "Ma illowday erayga sirta ah?",
  newAccount: "Ma ku cusub tahay Casuum?",
  hasAccount: "Akoon ma leedahay?",
  back: "Ku noqo gelitaanka",
  invalid: "Hubi xogta aad gelisay oo mar kale isku day.",
  failed: "Codsiga lama dhammaystirin. Mar kale isku day.",
  badLogin: "Hubi iimaylka iyo erayga sirta ah oo mar kale isku day.",
  checkMail: "Ka eeg iimaylkaaga xiriirka Casuum.",
  updated: "Isbeddelladaadu way kaydsan yihiin.",
  workspace: "Casuum",
  emptyTitle: "Halkan ka bilow munaasabaddaada.",
  emptyText: "Dooro magac iyo taariikh. Martida iyo casuumaadda mar dambe ayaad ku dari kartaa.",
  newEvent: "Abuur munaasabad",
  upcoming: "Munaasabadahaaga",
  place: "Goobta",
  capacity: "Tirada martida",
  date: "Taariikhda",
  time: "Waqtiga deegaanka",
  kind: "Nooca munaasabadda",
  title: "Magaca munaasabadda",
  save: "Kaydi isbeddellada",
  cancel: "Jooji",
  loading: "Waa la furayaa…",
  tryAgain: "Mar kale isku day",
  errorTitle: "Boggan ma furmi karo.",
  missing: "Boggan lama heli karo.",
  openEvent: "Fur munaasabadda",
  details: "Faahfaahinta",
  design: "Casuumaadda",
  guests: "Liiska martida",
  team: "Kooxdaada",
  entry: "Albaabka",
  next: "Sii wad",
  previous: "Dib u noqo",
  state: {
    draft: "Qabyo",
    published: "La daabacay",
    completed: "Dhammaaday",
    canceled: "La joojiyay",
    archived: "La kaydiyay",
  },
  kinds: {
    wedding: "Aroos",
    engagement: "Meher",
    birthday: "Dhalasho",
    graduation: "Qalin-jabin",
    dinner: "Casho",
    corporate: "Ganacsi",
    conference: "Shir",
    other: "Kale",
  },
};
export const copy = { en, so };

// Some Chrome builds lack Somali ICU data and silently format dates in English.
// Keep invitation text identical during server rendering, hydration and export.
const somaliMonths = [
  "Jannaayo",
  "Febraayo",
  "Maarso",
  "Abriil",
  "Maayo",
  "Juun",
  "Luulyo",
  "Ogosto",
  "Sebteembar",
  "Oktoobar",
  "Noofeembar",
  "Diseembar",
];

export function invitationStamp(
  value: string,
  locale: Locale,
  zone: string,
  field: "date" | "time",
) {
  const options: Intl.DateTimeFormatOptions =
    field === "date"
      ? { month: "numeric", day: "numeric", year: "numeric" }
      : { hour: "numeric", minute: "2-digit", hourCycle: "h12" };
  if (locale === "en") {
    return eventDate(
      value,
      locale,
      zone,
      field === "date" ? { ...options, month: "long" } : options,
    );
  }
  const parts = new Intl.DateTimeFormat("en-US", { ...options, timeZone: zone }).formatToParts(
    new Date(value),
  );
  const part = (key: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === key)?.value;
  return field === "date"
    ? `${somaliMonths[Number(part("month")) - 1]} ${part("day")}, ${part("year")}`
    : `${part("hour")}:${part("minute")} ${part("dayPeriod") === "AM" ? "GH" : "GD"}`;
}

export function eventDate(
  value: string,
  locale: Locale,
  zone: string,
  options: Intl.DateTimeFormatOptions,
) {
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: zone }).format(new Date(value));
}
