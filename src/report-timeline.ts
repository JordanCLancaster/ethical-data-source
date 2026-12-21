export const FOLLOW_UP_STATUS = [
  ["fine", "Fine, no problems noticed"],
  ["symptoms", "New or ongoing problems"],
  ["care", "Needed more veterinary care"],
  ["not_sure", "Not sure"],
] as const;
export const PET_DEATH_INTERVALS = [
  ["under_week", "Within a week"],
  ["week_to_month", "About a week to a month"],
  ["month_to_six_months", "About one to six months"],
  ["six_to_twelve_months", "About six months to a year"],
  ["within_year", "Within a year, not sure when"],
  ["over_year", "More than a year later"],
  ["unknown", "I don’t remember"],
] as const;
export const PET_TIMELINE_FIELDS = ["pet_follow_up", "pet_death_date", "pet_death_interval"] as const;

export function petTimeline(fields: FormData, now = new Date()) {
  const [follow, date, interval] = PET_TIMELINE_FIELDS.map(name => {
    const values = fields.getAll(name);
    return values.length === 1 && typeof values[0] === "string" ? values[0] : "";
  });
  const status = FOLLOW_UP_STATUS.find(([key]) => key === follow)?.[0];
  const deathInterval = PET_DEATH_INTERVALS.find(([key]) => key === interval)?.[0];
  const fullDate = /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= "1900-01-01" && date <= now.toISOString().slice(0,10)
    ? new Date(date + "T00:00:00Z") : null;
  const deathDate = fullDate && Number.isFinite(fullDate.valueOf()) && fullDate.toISOString().slice(0,10) === date ? date : undefined;
  return { status, deathInterval, deathDate, invalidDate: !!date && !deathDate };
}
