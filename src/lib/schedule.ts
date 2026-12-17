export function zonedDateTime(date: string, time: string, zone: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return null;
  const expected = date + "T" + time;
  const target = Date.parse(expected + ":00Z");
  if (!Number.isFinite(target)) return null;
  try {
    const format = new Intl.DateTimeFormat("sv-SE", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    let utc = target;
    for (let i = 0; i < 3; i++) {
      const shown = format.format(utc).replace(" ", "T");
      if (shown === expected) return new Date(utc).toISOString();
      utc += target - Date.parse(shown + ":00Z");
    }
  } catch {
    return null;
  }
  return null;
}
