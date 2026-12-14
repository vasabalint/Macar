import React, { useState } from 'react';
import {
  Calendar, Clock, AlertTriangle, Plus,
  Trash2, AlertCircle
} from 'lucide-react';
import { useStore, store } from '../services/store';
import { Shift } from '../types';

export const ShiftsView: React.FC = () => {
  const { shifts, users, currentUser } = useStore();
  const [showAddModal, setShowAddModal] = useState(false);

  const [employeeId, setEmployeeId] = useState(users[3]?.id || 'usr-4');
  const [role, setRole] = useState('Head Waiter');
  const [date, setDate] = useState('2026-10-20');
  const [startTime, setStartTime] = useState('14:00');
  const [endTime, setEndTime] = useState('20:00');

  const isStaff = currentUser.role === 'staff';
  const overlapCheck = store.checkShiftOverlap(employeeId, date, startTime, endTime);

  const handleAddShift = async (e: React.FormEvent) => {
    e.preventDefault();
    const emp = users.find(u => u.id === employeeId);
    try {
      await store.addShift({
        employeeId,
        employeeName: emp ? emp.name : 'Employee',
        role,
        date,
        startTime,
        endTime,
        status: 'scheduled',
        allowOverlap: overlapCheck.hasOverlap
      });
      setShowAddModal(false);
    } catch (err: any) {
      store.showToast(`Shift assignment failed: ${err.message}`, 'error');
    }
  };

  const groupedShifts: Record<string, Shift[]> = {};
  shifts.forEach(s => {
    if (!groupedShifts[s.date]) groupedShifts[s.date] = [];
    groupedShifts[s.date].push(s);
  });

  return (
    <div className="space-y-6">
      
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-ink/[0.06]">
        <div>
          <h1 className="text-xl font-semibold text-ink tracking-tight">
            Staff shifts
          </h1>
          <p className="text-xs text-ink-3 mt-1">
            Assign shifts and see each person's schedule. Overlapping shifts are flagged.
          </p>
        </div>

        {!isStaff && (
          <button
            onClick={() => setShowAddModal(true)}
            className="px-3.5 py-2 bg-accent hover:bg-accent-strong text-white rounded-xl text-xs font-mono font-semibold transition flex items-center gap-1.5 shadow-glass"
          >
            <Plus className="w-4 h-4" strokeWidth={2} />
            <span>Assign shift</span>
          </button>
        )}
      </div>

      <div className="space-y-7">
        {Object.entries(groupedShifts).sort().map(([dateStr, dayShifts]) => (
          <div key={dateStr} className="space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-accent" />
              <h3 className="font-serif font-medium text-base text-ink">
                {new Date(dateStr).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}
              </h3>
              <span className="text-xs font-mono text-ink-3">({dayShifts.length} active shifts)</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {dayShifts.map(shift => (
                <div
                  key={shift.id}
                  className={`glass-card p-5 rounded-2xl border transition-all ${
                    shift.hasOverlapWarning
                      ? 'border-danger/50 bg-danger/10'
                      : 'border-ink/[0.07] hover:border-ink/[0.12]'
                  }`}
                >
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-ink/[0.05] border border-ink/[0.08] text-accent-text flex items-center justify-center font-serif font-bold text-sm shadow-xs">
                        {shift.employeeName.charAt(0)}
                      </div>
                      <div>
                        <h4 className="font-medium text-sm text-ink">{shift.employeeName}</h4>
                        <span className="text-[11px] font-mono text-warn-text font-semibold">{shift.role}</span>
                      </div>
                    </div>

                    {!isStaff && (
                      <button
                        onClick={async () => {
                          try {
                            await store.deleteShift(shift.id);
                          } catch (err: any) {
                            store.showToast(`Delete shift failed: ${err.message}`, 'error');
                          }
                        }}
                        className="text-ink-3 hover:text-danger-text p-1 rounded-lg hover:bg-ink/[0.05] transition"
                        title="Delete shift"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2 text-xs font-mono text-ink-2 bg-ink/[0.03] px-3 py-1.5 rounded-xl border border-ink/[0.05]">
                    <Clock className="w-3.5 h-3.5 text-ink-3" />
                    <span>{shift.startTime} to {shift.endTime}</span>
                  </div>

                  {shift.hasOverlapWarning && (
                    <div className="mt-3 p-2.5 bg-danger/20 border border-danger/40 rounded-xl text-xs text-danger-text font-mono flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-danger-text shrink-0 mt-0.5" />
                      <span>{shift.overlapWarningMessage || 'This shift overlaps another one for this employee.'}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form onSubmit={handleAddShift} className="glass-modal rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl border border-ink/[0.1]">
            <div>
              <h3 className="text-base font-serif font-medium text-ink flex items-center gap-2">
                <Calendar className="w-5 h-5 text-accent-text" strokeWidth={1.75} />
                <span>Assign shift</span>
              </h3>
              <p className="text-xs text-ink-3 mt-1">
                Overlapping hours are flagged automatically.
              </p>
            </div>

            <div>
              <label className="block text-xs font-mono text-ink-3 mb-1">Employee</label>
              <select
                value={employeeId}
                onChange={e => setEmployeeId(e.target.value)}
                className="w-full glass-input rounded-xl px-3 py-2 text-xs bg-surface-2"
              >
                {users.map(u => (
                  <option key={u.id} value={u.id}>{u.name} ({u.role.toUpperCase()})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono text-ink-3 mb-1">Role or station</label>
              <input
                type="text"
                required
                value={role}
                onChange={e => setRole(e.target.value)}
                placeholder="e.g. Head Waiter, Line Chef, Sommelier"
                className="w-full glass-input rounded-xl px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-mono text-ink-3 mb-1">Date</label>
              <input
                type="date"
                required
                value={date}
                onChange={e => setDate(e.target.value)}
                className="w-full glass-input rounded-xl px-3 py-2 text-xs font-mono"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-mono text-ink-3 mb-1">Start Time</label>
                <input
                  type="time"
                  required
                  value={startTime}
                  onChange={e => setStartTime(e.target.value)}
                  className="w-full glass-input rounded-xl px-3 py-2 text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-ink-3 mb-1">End Time</label>
                <input
                  type="time"
                  required
                  value={endTime}
                  onChange={e => setEndTime(e.target.value)}
                  className="w-full glass-input rounded-xl px-3 py-2 text-xs font-mono"
                />
              </div>
            </div>

            {overlapCheck.hasOverlap && (
              <div className="p-3 bg-danger/20 border border-danger/40 rounded-xl text-xs text-danger-text font-mono flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-danger-text shrink-0 mt-0.5" />
                <div>
                  <b className="text-ink block font-sans">Overlap found:</b>
                  <span className="leading-relaxed">{overlapCheck.message}</span>
                </div>
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="w-1/3 py-2.5 glass-card hover:bg-ink/[0.08] text-ink-2 rounded-xl text-xs font-mono"
              >
                Cancel
              </button>
              <button
                type="submit"
                className={`w-2/3 py-2.5 rounded-xl text-xs font-mono font-bold transition ${
                  overlapCheck.hasOverlap
                    ? 'bg-warn hover:bg-warn-strong text-white shadow-glass'
                    : 'bg-accent hover:bg-accent-strong text-white shadow-glass'
                }`}
              >
                {overlapCheck.hasOverlap ? 'Assign Despite Overlap' : 'Confirm Shift'}
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
};
