<script lang="ts">
  import type { Moment } from "moment";
  import {
    Calendar as CalendarBase,
    configureGlobalMomentLocale,
    getObsidianFirstDayOfWeek,
  } from "src/lib/calendar-ui";
  import type { ICalendarSource } from "src/lib/calendar-ui";
  import { onDestroy } from "svelte";

  import type { ISettings } from "src/settings";
  import { activeFile, dailyNotes, settings, weeklyNotes } from "./stores";

  interface Props {
    sources: ICalendarSource[];
    onHoverDay: (date: Moment, targetEl: EventTarget, isMetaPressed?: boolean) => void;
    onHoverWeek: (date: Moment, targetEl: EventTarget, isMetaPressed?: boolean) => void;
    onClickDay: (date: Moment, isMetaPressed: boolean) => void | Promise<void>;
    onClickWeek: (date: Moment, isMetaPressed: boolean) => void | Promise<void>;
    onClickMonth: (date: Moment, isMetaPressed: boolean) => void | Promise<void>;
    onClickYear: (date: Moment, isMetaPressed: boolean) => void | Promise<void>;
    onContextMenuDay: (date: Moment, event: MouseEvent) => void;
    onContextMenuWeek: (date: Moment, event: MouseEvent) => void;
  }

  let {
    sources,
    onHoverDay,
    onHoverWeek,
    onClickDay,
    onClickWeek,
    onClickMonth,
    onClickYear,
    onContextMenuDay,
    onContextMenuWeek
  }: Props = $props();

  // Obsidian's "First day of week" setting has no change event: remember the
  // value last applied, and the heartbeat re-applies the locale if it changes.
  let obsidianFirstDay = getObsidianFirstDayOfWeek();

  function applyLocale(settings: ISettings) {
    obsidianFirstDay = getObsidianFirstDayOfWeek();
    configureGlobalMomentLocale(settings.localeOverride, settings.weekStart);
    dailyNotes.reindex();
    weeklyNotes.reindex();
  }

  function getToday(settings: ISettings) {
    applyLocale(settings);
    return window.moment();
  }

  // Re-derived whenever settings change; clock updates can override it in between.
  let today: Moment = $derived(getToday($settings));
  let displayedMonth: Moment = $state(window.moment());
  let metadataRevision = $state(0);

  export function refreshMetadata() {
    metadataRevision++;
  }

  export function setDisplayedMonth(date: Moment) {
    displayedMonth = date;
  }

  // One-minute heartbeat for current-day styling; metadata refreshes separately.
  let heartbeat = setInterval(() => {
    const wasViewingCurrentMonth = displayedMonth.isSame(today, "month");
    if (getObsidianFirstDayOfWeek() !== obsidianFirstDay) {
      applyLocale($settings);
    }
    // A fresh moment carries the updated locale data, which redraws the grid.
    today = window.moment();

    // Check against the old date so we can detect a month rollover.
    if (
      wasViewingCurrentMonth &&
      !displayedMonth.isSame(today, "month")
    ) {
      displayedMonth = today;
    }
  }, 1000 * 60);

  onDestroy(() => {
    clearInterval(heartbeat);
  });
</script>

<CalendarBase
  {sources}
  {metadataRevision}
  {today}
  {onHoverDay}
  {onHoverWeek}
  {onContextMenuDay}
  {onContextMenuWeek}
  {onClickDay}
  {onClickWeek}
  onClickMonth={$settings.monthly.enabled ? onClickMonth : undefined}
  onClickYear={$settings.yearly.enabled ? onClickYear : undefined}
  bind:displayedMonth
  localeData={today.localeData()}
  selectedId={$activeFile}
  showWeekNums={$settings.showWeeklyNote}
/>
