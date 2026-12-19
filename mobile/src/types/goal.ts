/**
 * Meta semanal OPCIONAL criada pelo usuário.
 * Ex.: correr 3 vezes na semana, pelo menos 5 km em cada corrida.
 */
export type WeeklyGoal = {
  runsPerWeek: number;
  /** Distância mínima para a corrida "valer" para a meta, em metros. */
  minDistanceMeters: number;
  /** Lembretes no horário escolhido até a meta da semana ser batida. */
  remindersEnabled: boolean;
  /** Horário do lembrete: hora (0 a 23) e minuto (0 a 59). */
  reminderHour: number;
  reminderMinute: number;
  /** Pedaladas também contam para a meta (padrão: só corridas). */
  includesBike: boolean;
};
