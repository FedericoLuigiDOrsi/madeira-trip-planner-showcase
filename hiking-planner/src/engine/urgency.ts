import type { BookingUrgency, Trail } from '../types';

function addDays(dateStr: string, n: number): string {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

function daysBetween(from: string, to: string): number {
  return Math.round((new Date(to).getTime() - new Date(from).getTime()) / 86400000);
}

function italianDate(iso: string): string {
  return new Date(iso).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' });
}

export function calcUrgency(trail: Trail, hikeDate: string): BookingUrgency {
  const today = new Date().toISOString().slice(0, 10);

  if (!trail.permit.required) {
    return {
      trailId: trail.id,
      hikeDate,
      bookByDate: hikeDate,
      daysLeft: 0,
      urgencyLevel: 'ok',
      message: 'Nessun permesso richiesto. Presentati direttamente al trailhead.',
    };
  }

  const bookByDate = addDays(hikeDate, -trail.permit.typicalSelloutLeadDays);
  const daysLeft = daysBetween(today, bookByDate);

  let urgencyLevel: BookingUrgency['urgencyLevel'];
  let message: string;

  if (daysLeft < 0) {
    urgencyLevel = 'too-late';
    message = `⛔ Troppo tardi — ${trail.code} si esaurisce ${trail.permit.typicalSelloutLeadDays} giorni prima. Scegli un'altra data.`;
  } else if (daysLeft === 0) {
    urgencyLevel = 'urgent';
    message = `🚨 Prenota ${trail.code} OGGI — ultimo giorno utile (si esaurisce ${trail.permit.typicalSelloutLeadDays}gg prima). €${trail.permit.priceEur}/persona.`;
  } else if (daysLeft <= 2) {
    urgencyLevel = 'urgent';
    message = `🚨 Prenota ${trail.code} entro il ${italianDate(bookByDate)} (${daysLeft} giorn${daysLeft === 1 ? 'o' : 'i'}). €${trail.permit.priceEur}/persona.`;
  } else if (daysLeft <= 5) {
    urgencyLevel = 'soon';
    message = `⚠️ Prenota ${trail.code} entro il ${italianDate(bookByDate)} — mancano ${daysLeft} giorni. Tipicamente si esaurisce presto. €${trail.permit.priceEur}/persona.`;
  } else {
    urgencyLevel = 'ok';
    message = `✅ Hai tempo fino al ${italianDate(bookByDate)} per prenotare ${trail.code}. €${trail.permit.priceEur}/persona.`;
  }

  return { trailId: trail.id, hikeDate, bookByDate, daysLeft, urgencyLevel, message };
}
