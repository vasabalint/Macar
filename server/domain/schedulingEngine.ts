import { Shift } from '../domainTypes';

export interface ShiftTimeSlot {
  employeeId: string;
  employeeName?: string;
  date: string;
  startTime: string;
  endTime: string;
}

export interface OverlapCheckResult {
  hasOverlap: boolean;
  conflictingShift?: Shift;
  conflictReason?: string;
}

export function timeStringToMinutes(timeStr: string): number {
  if (!timeStr || !timeStr.includes(':')) return 0;
  const [hours, minutes] = timeStr.split(':').map(Number);
  return (hours || 0) * 60 + (minutes || 0);
}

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
      conflictReason: `Invalid shift hours: end time (${proposed.endTime}) must be later than start time (${proposed.startTime}).`,
    };
  }

  const candidateShifts = existingShifts.filter(
    (s) =>
      s.employeeId === proposed.employeeId &&
      s.date === proposed.date &&
      s.id !== excludeShiftId
  );

  for (const existing of candidateShifts) {
    const existStart = timeStringToMinutes(existing.startTime);
    const existEnd = timeStringToMinutes(existing.endTime);

    if (newStart < existEnd && newEnd > existStart) {
      const empLabel = proposed.employeeName || existing.employeeName || 'Employee';
      return {
        hasOverlap: true,
        conflictingShift: existing,
        conflictReason: `Schedule conflict (FR-12): ${empLabel} is already scheduled on ${proposed.date} from ${existing.startTime} to ${existing.endTime} (${existing.role}).`,
      };
    }
  }

  return { hasOverlap: false };
}
