import { jsPDF } from 'jspdf';
import type { TravelPlan } from '../../shared/types';

export function downloadTravelPlanPdf(plan: TravelPlan): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = 52;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 48) {
      doc.addPage();
      y = 52;
    }
  };

  const addHeading = (text: string, size = 14) => {
    ensureSpace(28);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(size);
    doc.setTextColor(15, 23, 42);
    doc.text(text, margin, y);
    y += size + 8;
  };

  const addBody = (text: string, indent = 0, muted = false) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(muted ? 100 : 30, muted ? 116 : 41, muted ? 139 : 59);
    const lines = doc.splitTextToSize(text, maxWidth - indent) as string[];
    ensureSpace(lines.length * 14 + 4);
    doc.text(lines, margin + indent, y);
    y += lines.length * 14 + 4;
  };

  // Title Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(16, 28, 44);
  doc.text(
    `${plan.destinationReport.destinationName}, ${plan.destinationReport.country}`,
    margin,
    y
  );
  y += 24;

  addBody(
    `Origin: ${plan.request.startingLocation}  |  Dates: ${plan.request.departureDate} to ${plan.request.returnDate}  |  Travelers: ${plan.request.travelers}  |  Style: ${plan.request.travelStyle}`,
    0,
    true
  );
  y += 6;

  // Coordinator Summary
  addHeading('Coordinator Overview');
  addBody(plan.coordinator.summary);
  if (plan.destinationReport.weatherSummary.summary) {
    addBody(`Weather: ${plan.destinationReport.weatherSummary.summary}`, 0, true);
  }
  y += 6;

  // Budget Ledger
  addHeading('Budget Breakdown (USD)');
  const b = plan.budget;
  addBody(
    `User Budget: $${b.totalUserBudget.toLocaleString()}  |  Estimated Total: $${b.totalEstimatedCost.toLocaleString()}  |  Remaining: $${b.remainingBudget.toLocaleString()}`
  );
  addBody(
    `Transport: $${b.transportationBudget.toLocaleString()}  ·  Accommodation: $${b.accommodationBudget.toLocaleString()}  ·  Food: $${b.foodBudget.toLocaleString()}  ·  Activities: $${b.activityBudget.toLocaleString()}  ·  Misc: $${b.miscellaneousExpenses.toLocaleString()}  ·  Emergency Reserve: $${b.emergencyReserve.toLocaleString()}`,
    8
  );
  y += 6;

  // Selected Stay
  const selectedHotel = plan.hotels.find((h) => h.selected) ?? plan.hotels[0];
  if (selectedHotel) {
    addHeading('Selected Accommodation');
    addBody(
      `${selectedHotel.name} (${selectedHotel.type}) — ${selectedHotel.location}`
    );
    addBody(
      `Estimated $${selectedHotel.pricePerNight}/night ($${selectedHotel.totalStayCost} total stay) · ${selectedHotel.distanceFromAttractionsKm} km from center`,
      8,
      true
    );
    y += 6;
  }

  // Day-wise Itinerary
  addHeading('Day-Wise Itinerary');
  for (const day of plan.itinerary) {
    ensureSpace(46);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(16, 28, 44);
    doc.text(
      `Day ${day.dayNumber} (${day.date}) — ${day.theme}  [$${day.estimatedDailyExpenses}]`,
      margin,
      y
    );
    y += 16;

    const slots = [
      ...day.morningActivities,
      ...day.afternoonActivities,
      ...day.eveningActivities,
    ];
    for (const act of slots) {
      addBody(
        `[${act.timeSlot}] ${act.title} (${act.location}, ${act.durationHours}h, $${act.estimatedCost}) — ${act.notes}`,
        10
      );
    }

    if (day.foodRecommendations.length > 0) {
      const mealsText = day.foodRecommendations
        .map((m) => `${m.meal}: ${m.venue} ($${m.estimatedCost})`)
        .join('  ·  ');
      addBody(`Dining: ${mealsText}`, 10, true);
    }
    addBody(`Transit: ${day.travelDuration}`, 10, true);
    y += 6;
  }

  const slug = plan.destinationReport.destinationName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');
  doc.save(`intellitrip-${slug}-itinerary.pdf`);
}
