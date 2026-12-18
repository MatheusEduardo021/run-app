/**
 * Funções de calendário usando apenas o objeto Date nativo.
 * A semana começa no domingo, como no calendário brasileiro.
 */

export const startOfDay = (timestamp: number) => {
  const date = new Date(timestamp);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
};

/** Soma dias respeitando o calendário (inclusive horário de verão). */
export const addDays = (timestamp: number, days: number) => {
  const date = new Date(timestamp);
  date.setDate(date.getDate() + days);
  return date.getTime();
};

export const startOfWeek = (timestamp: number) => {
  const dayStart = startOfDay(timestamp);
  return addDays(dayStart, -new Date(dayStart).getDay());
};

export const startOfMonth = (timestamp: number) => {
  const date = new Date(startOfDay(timestamp));
  date.setDate(1);
  return date.getTime();
};

export const addMonths = (timestamp: number, months: number) => {
  const date = new Date(startOfMonth(timestamp));
  date.setMonth(date.getMonth() + months);
  return date.getTime();
};

export const daysInMonth = (timestamp: number) => {
  const date = new Date(timestamp);
  return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
};

/** Chave textual do dia ("2026-12-17") usada para agrupar corridas. */
export const dayKey = (timestamp: number) => {
  const date = new Date(timestamp);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
};

export const isSameDay = (a: number, b: number) => dayKey(a) === dayKey(b);

/** Lista com o início de cada dia entre `start` (incluso) e `end` (excluso). */
export function eachDay(start: number, end: number): number[] {
  const days: number[] = [];
  for (let day = startOfDay(start); day < end; day = addDays(day, 1)) {
    days.push(day);
  }
  return days;
}

