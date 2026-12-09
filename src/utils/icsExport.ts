import type { DaySchedule, ItineraryActivity, TravelPlan } from '../../shared/types';

export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

export function foldIcsLine(line: string): string {
  if (line.length <= 75) return line;
  const chunks: string[] = [];
  chunks.push(line.slice(0, 75));
  let idx = 75;
  while (idx < line.length) {
    chunks.push(' ' + line.slice(idx, idx + 74));
    idx += 74;
  }
  return chunks.join('\r\n');
}

export function formatUtcStamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getUTCFullYear()}` +
    `${pad(date.getUTCMonth() + 1)}` +
    `${pad(date.getUTCDate())}T` +
    `${pad(date.getUTCHours())}` +
    `${pad(date.getUTCMinutes())}` +
    `${pad(date.getUTCSeconds())}Z`
  );
}

function parseIsoDateParts(dateStr: string): { year: number; month: number; day: number } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) {
    return { year: 2026, month: 6, day: 1 };
  }
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
  };
}

function formatDateTimeFromMinutes(
  dateStr: string,
  totalMinutesFromMidnight: number
): string {
  const { year, month, day } = parseIsoDateParts(dateStr);
  const utc = new Date(Date.UTC(year, month - 1, day, 0, totalMinutesFromMidnight, 0));
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${utc.getUTCFullYear()}` +
    `${pad(utc.getUTCMonth() + 1)}` +
    `${pad(utc.getUTCDate())}T` +
    `${pad(utc.getUTCHours())}` +
    `${pad(utc.getUTCMinutes())}00`
  );
}

function formatCompactDate(dateStr: string, addDays = 0): string {
  const { year, month, day } = parseIsoDateParts(dateStr);
  const utc = new Date(Date.UTC(year, month - 1, day + addDays));
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${utc.getUTCFullYear()}` +
    `${pad(utc.getUTCMonth() + 1)}` +
    `${pad(utc.getUTCDate())}`
  );
}

function buildActivityEvents(params: {
  plan: TravelPlan;
  day: DaySchedule;
  activities: ItineraryActivity[];
  slotLabel: 'Morning' | 'Afternoon' | 'Evening';
  startMinuteOfDay: number;
  stamp: string;
}): string[] {
  const lines: string[] = [];
  let cursorMinutes = params.startMinuteOfDay;
  const destinationName = params.plan.destinationReport.destinationName;

  for (const act of params.activities) {
    const durationMinutes = Math.max(
      30,
      Math.round((Number.isFinite(act.durationHours) && act.durationHours > 0 ? act.durationHours : 1.5) * 60)
    );
    const startStr = formatDateTimeFromMinutes(params.day.date, cursorMinutes);
    const endStr = formatDateTimeFromMinutes(
      params.day.date,
      cursorMinutes + durationMinutes
    );

    const locationText = act.location
      ? `${act.location}, ${destinationName}`
      : destinationName;

    const costLabel =
      act.estimatedCost > 0 ? `Estimated cost: $${act.estimatedCost} USD` : 'Free entry';
    const descriptionParts = [
      `Day ${params.day.dayNumber}: ${params.day.theme}`,
      act.notes ? act.notes : '',
      costLabel,
      `Duration: ${act.durationHours}h`,
    ].filter(Boolean);

    const uid = `${params.plan.id}-d${params.day.dayNumber}-${act.id}@wayfarer.travel`
      .replace(/[^a-zA-Z0-9@._-]/g, '-');

    lines.push(
      'BEGIN:VEVENT',
      foldIcsLine(`UID:${uid}`),
      `DTSTAMP:${params.stamp}`,
      `DTSTART:${startStr}`,
      `DTEND:${endStr}`,
      foldIcsLine(`SUMMARY:${escapeIcsText(`${act.title} (Day ${params.day.dayNumber} · ${params.slotLabel})`)}`),
      foldIcsLine(`LOCATION:${escapeIcsText(locationText)}`),
      foldIcsLine(`DESCRIPTION:${escapeIcsText(descriptionParts.join('\n'))}`),
      'STATUS:CONFIRMED',
      'END:VEVENT'
    );

    cursorMinutes += durationMinutes + 15;
  }

  return lines;
}

export function generateTravelPlanIcs(
  plan: TravelPlan,
  now: Date = new Date()
): string {
  const stamp = formatUtcStamp(now);
  const destinationName = plan.destinationReport.destinationName;
  const country = plan.destinationReport.country;
  const calTitle = country
    ? `${destinationName}, ${country} — Wayfarer Itinerary`
    : `${destinationName} — Wayfarer Itinerary`;

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Wayfarer//Multi-Agent Travel Planner//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    foldIcsLine(`X-WR-CALNAME:${escapeIcsText(calTitle)}`),
  ];

  // Selected accommodation stay span event
  const selectedHotel = plan.hotels.find((h) => h.selected) ?? plan.hotels[0];
  if (selectedHotel && plan.request.departureDate && plan.request.returnDate) {
    const startDate = formatCompactDate(plan.request.departureDate, 0);
    // All-day DTEND in RFC 5545 is non-inclusive; add 1 day so checkout date is covered visually or end on returnDate
    const endDate = formatCompactDate(plan.request.returnDate, 0);
    const stayEnd = endDate > startDate ? endDate : formatCompactDate(plan.request.departureDate, 1);

    const stayDescription = [
      `Selected Stay (${selectedHotel.type})`,
      `Rate: $${selectedHotel.pricePerNight}/night ($${selectedHotel.totalStayCost} total)`,
      `Amenities: ${selectedHotel.amenities.join(', ')}`,
      selectedHotel.bookingLink ? `Link: ${selectedHotel.bookingLink}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    lines.push(
      'BEGIN:VEVENT',
      foldIcsLine(`UID:${plan.id}-stay@wayfarer.travel`.replace(/[^a-zA-Z0-9@._-]/g, '-')),
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${startDate}`,
      `DTEND;VALUE=DATE:${stayEnd}`,
      foldIcsLine(`SUMMARY:${escapeIcsText(`Stay: ${selectedHotel.name}`)}`),
      foldIcsLine(`LOCATION:${escapeIcsText(`${selectedHotel.location}, ${destinationName}`)}`),
      foldIcsLine(`DESCRIPTION:${escapeIcsText(stayDescription)}`),
      'STATUS:CONFIRMED',
      'END:VEVENT'
    );
  }

  for (const day of plan.itinerary) {
    lines.push(
      ...buildActivityEvents({
        plan,
        day,
        activities: day.morningActivities,
        slotLabel: 'Morning',
        startMinuteOfDay: 9 * 60,
        stamp,
      }),
      ...buildActivityEvents({
        plan,
        day,
        activities: day.afternoonActivities,
        slotLabel: 'Afternoon',
        startMinuteOfDay: 13 * 60 + 30,
        stamp,
      }),
      ...buildActivityEvents({
        plan,
        day,
        activities: day.eveningActivities,
        slotLabel: 'Evening',
        startMinuteOfDay: 18 * 60 + 30,
        stamp,
      })
    );
  }

  lines.push('END:VCALENDAR');
  return `${lines.join('\r\n')}\r\n`;
}

export function getIcsFilename(plan: TravelPlan): string {
  const slug = plan.destinationReport.destinationName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `wayfarer-${slug || 'trip'}-itinerary.ics`;
}

export function downloadTravelPlanIcs(plan: TravelPlan): void {
  const content = generateTravelPlanIcs(plan);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = getIcsFilename(plan);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
