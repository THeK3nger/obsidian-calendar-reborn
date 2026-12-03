import type { WeekSpec } from "moment";
import { getLanguage } from "obsidian";

declare global {
  interface Window {
    _bundledLocaleWeekSpec: WeekSpec;
  }
}

// A moment locale name (e.g. "en-gb"), or "system-default".
export type ILocaleOverride = string;
export type IWeekStartOption =
  | "sunday"
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday"
  | "locale";

const langToMomentLocale: Record<string, string> = {
  en: "en-gb",
  zh: "zh-cn",
  "zh-TW": "zh-tw",
  ru: "ru",
  ko: "ko",
  it: "it",
  id: "id",
  ro: "ro",
  "pt-BR": "pt-br",
  cz: "cs",
  da: "da",
  de: "de",
  es: "es",
  fr: "fr",
  no: "nn",
  pl: "pl",
  pt: "pt",
  tr: "tr",
  hi: "hi",
  nl: "nl",
  ar: "ar",
  ja: "ja",
};

const weekdays = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];

/**
 * Obsidian's "First day of week" setting (Settings → General, since 1.16)
 * as a moment `dow` (0 = Sunday). There is no API for it: Obsidian keeps an
 * ISO weekday (1 = Monday … 7 = Sunday) in app-wide localStorage. Returns
 * null when it is unset, on older versions, or for a value we don't know.
 */
export function getObsidianFirstDayOfWeek(): number | null {
  const isoWeekday = Number(window.localStorage.getItem("first-day-of-week"));
  return Number.isInteger(isoWeekday) && isoWeekday >= 1 && isoWeekday <= 7
    ? isoWeekday % 7
    : null;
}

function overrideGlobalMomentWeekStart(weekStart: IWeekStartOption): void {
  const { moment } = window;
  const currentLocale = moment.locale();

  // Save the initial locale weekspec so that we can restore
  // it when toggling between the different options in settings.
  if (!window._bundledLocaleWeekSpec) {
    const localeData = moment.localeData();
    window._bundledLocaleWeekSpec = {
      dow: localeData.firstDayOfWeek(),
      doy: localeData.firstDayOfYear(),
    };
  }

  if (weekStart === "locale") {
    moment.updateLocale(currentLocale, {
      week: {
        ...window._bundledLocaleWeekSpec,
        dow: getObsidianFirstDayOfWeek() ?? window._bundledLocaleWeekSpec.dow,
      },
    });
  } else {
    moment.updateLocale(currentLocale, {
      week: {
        dow: weekdays.indexOf(weekStart) || 0,
      },
    });
  }
}

/**
 * Sets the locale used by the calendar. This allows the calendar to
 * default to the user's locale (e.g. Start Week on Sunday/Monday/Friday)
 *
 * @param localeOverride locale string (e.g. "en-US")
 */
export function configureGlobalMomentLocale(
  localeOverride: ILocaleOverride = "system-default",
  weekStart: IWeekStartOption = "locale"
): string {
  const obsidianLang = getLanguage();
  const systemLang = navigator.language?.toLowerCase();

  let momentLocale = langToMomentLocale[obsidianLang];

  if (localeOverride !== "system-default") {
    momentLocale = localeOverride;
  } else if (systemLang.startsWith(obsidianLang)) {
    // If the system locale is more specific (en-gb vs en), use the system locale.
    momentLocale = systemLang;
  }

  const currentLocale = window.moment.locale(momentLocale);
  console.debug(
    `[Calendar] Trying to switch Moment.js global locale to ${momentLocale}, got ${currentLocale}`
  );

  overrideGlobalMomentWeekStart(weekStart);

  return currentLocale;
}
