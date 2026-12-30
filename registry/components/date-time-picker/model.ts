import {
  type CalendarDateTime,
  type CalendarDate,
  type Time,
  toCalendarDateTime,
  toTime,
  isSameDay,
} from "@internationalized/date";
export function timeBounds(
  date: CalendarDate | null,
  min?: CalendarDateTime,
  max?: CalendarDateTime,
) {
  return {
    minValue: date && min && isSameDay(min, date) ? toTime(min) : undefined,
    maxValue: date && max && isSameDay(max, date) ? toTime(max) : undefined,
  };
}
export function combineDateTime(
  date: CalendarDate | null,
  time: Time | null,
  min?: CalendarDateTime,
  max?: CalendarDateTime,
) {
  if (!date || !time) return null;
  const value = toCalendarDateTime(date, time);
  return (min && value.compare(min) < 0) || (max && value.compare(max) > 0)
    ? null
    : value;
}
