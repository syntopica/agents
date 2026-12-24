import type { CalendarSchedule } from './CalendarSchedule'
import type { IntervalSchedule } from './IntervalSchedule'

/**
 * Either a calendar slot or a polling interval. The interval form exists
 * because a calendar slot the machine sleeps through is never caught up: a
 * weekly job can miss its run entirely, while a poll every few hours can decide
 * for itself whether the window is due.
 */
export type ServiceSchedule = CalendarSchedule | IntervalSchedule
