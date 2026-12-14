/**
 * Macar Platform - Business Domain Layer
 * Module: Employee Scheduling & Conflict Detection Engine
 * 
 * Functional Requirements Satisfied:
 * - FR-08: Assign employee shifts and view schedules.
 * - FR-12: Detect and warn about overlapping employee shift assignments.
 */

import type { Shift } from '../types/index.ts';

export interface ShiftTimeSlot {
  employeeId: string;
  employeeName?: string;
  date: string;       // YYYY-MM-DD
  startTime: string;  // HH:mm (24-hour format)
  endTime: string;    // HH:mm (24-hour format)
}

export interface OverlapCheckResult {
  hasOverlap: boolean;
  conflictingShift?: Shift;
  conflictReason?: string;
}

export interface ShiftDurationAnalysis {
  isValid: boolean;
  durationMinutes: number;
  durationHours: number;
  validationError?: string;
}

/**
 * Converts a 24-hour time string ("HH:mm") into minutes from midnight.
 * e.g., "09:30" -> 570 minutes.
 */
export function timeStringToMinutes(timeStr: string): number {
  if (!timeStr || !timeStr.includes(':')) return 0;
  const [hours, minutes] = timeStr.split(':').map(Number);
  return (hours || 0) * 60 + (minutes || 0);
}

/**
 * Calculates duration between start and end time.
 * Handles overnight shifts (e.g. 22:00 to 02:00) cleanly.
 */
export function calculateShiftDuration(startTime: string, endTime: string): ShiftDurationAnalysis {
  const startMins = timeStringToMinutes(startTime);
  let endMins = timeStringToMinutes(endTime);

  // If end is before or equal to start, assume overnight shift spanning midnight
  if (endMins < startMins) {
    endMins += 24 * 60;
  }

  const durationMinutes = endMins - startMins;

  if (durationMinutes <= 0) {
    return {
      isValid: false,
      durationMinutes: 0,
      durationHours: 0,
      validationError: 'Shift end time must be after start time.'
    };
  }

  if (durationMinutes > 16 * 60) {
    return {
      isValid: false,
      durationMinutes,
      durationHours: Math.round((durationMinutes / 60) * 10) / 10,
      validationError: 'Shift exceeds maximum allowable work duration of 16 continuous hours.'
    };
  }

  return {
    isValid: true,
    durationMinutes,
    durationHours: Math.round((durationMinutes / 60) * 10) / 10
  };
}

/**
 * Detects whether a proposed shift overlaps with any existing shifts for the same employee on the same date.
 * 
 * Interval Overlap Condition:
 * (newStart < existingEnd) AND (newEnd > existingStart)
 * Note: Back-to-back shifts (Shift 1 ends 16:00, Shift 2 starts 16:00) are valid and NOT conflicts.
 */
export function detectShiftOverlap(
  existingShifts: Shift[],
  proposed: ShiftTimeSlot,
  excludeShiftId?: string
): OverlapCheckResult {
  const newStart = timeStringToMinutes(proposed.startTime);
  const newEnd = timeStringToMinutes(proposed.endTime);

  if (newEnd <= newStart) {
    return {
      hasOverlap: true,
      conflictReason: `Invalid shift hours: end time (${proposed.endTime}) must be later than start time (${proposed.startTime}).`
    };
  }

  // Filter shifts for the same employee and same date
  const candidateShifts = existingShifts.filter(s =>
    s.employeeId === proposed.employeeId &&
    s.date === proposed.date &&
    s.id !== excludeShiftId
  );

  for (const existing of candidateShifts) {
    const existStart = timeStringToMinutes(existing.startTime);
    const existEnd = timeStringToMinutes(existing.endTime);

    // Standard interval overlap condition
    if (newStart < existEnd && newEnd > existStart) {
      const empLabel = proposed.employeeName || existing.employeeName || 'Employee';
      return {
        hasOverlap: true,
        conflictingShift: existing,
        conflictReason: `Schedule conflict (FR-12): ${empLabel} is already scheduled on ${proposed.date} from ${existing.startTime} to ${existing.endTime} (${existing.role}).`
      };
    }
  }

  return {
    hasOverlap: false
  };
}
