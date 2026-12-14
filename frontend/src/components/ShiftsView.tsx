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
      
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-white/[0.06]">
        <div>
          <div className="text-xs font-mono text-[#D97043] tracking-widest uppercase mb-1">
            FR-08 &amp; FR-12 / Staffing &amp; Rostering
          </div>
          <h1 className="text-2xl font-serif font-normal text-[#FBF9F5] tracking-tight">
            Staff Shift Scheduling &amp; Automated Overlap Detection
          </h1>
          <p className="text-xs text-[#8C847A] mt-1">
            Assign floor and kitchen work shifts, inspect employee rotas, and prevent double-booking with client &amp; server collision detection.
          </p>
        </div>

        {!isStaff && (
          <button
            onClick={() => setShowAddModal(true)}
            className="px-3.5 py-2 bg-[#D97043] hover:bg-[#C25E34] text-white rounded-xl text-xs font-mono font-semibold transition flex items-center gap-1.5 shadow-glass"
          >
            <Plus className="w-4 h-4" strokeWidth={2} />
            <span>Assign Work Shift</span>
          </button>
        )}
      </div>

      <div className="space-y-7">
        {Object.entries(groupedShifts).sort().map(([dateStr, dayShifts]) => (
          <div key={dateStr} className="space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#D97043] shadow-[0_0_8px_#D97043]" />
              <h3 className="font-serif font-medium text-base text-[#FBF9F5]">
                {new Date(dateStr).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}
              </h3>
              <span className="text-xs font-mono text-[#8C847A]">({dayShifts.length} active shifts)</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {dayShifts.map(shift => (
                <div
                  key={shift.id}
                  className={`glass-card p-5 rounded-2xl border transition-all ${
                    shift.hasOverlapWarning
                      ? 'border-[#C85444]/50 bg-[#C85444]/10 shadow-[0_0_20px_rgba(200,84,68,0.15)]'
                      : 'border-white/[0.07] hover:border-white/[0.12]'
                  }`}
                >
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-white/[0.05] border border-white/[0.08] text-[#D97043] flex items-center justify-center font-serif font-bold text-sm shadow-xs">
                        {shift.employeeName.charAt(0)}
                      </div>
                      <div>
                        <h4 className="font-medium text-sm text-[#FBF9F5]">{shift.employeeName}</h4>
                        <span className="text-[11px] font-mono text-[#D49B45] font-semibold">{shift.role}</span>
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
                        className="text-[#8C847A] hover:text-[#C85444] p-1 rounded-lg hover:bg-white/[0.05] transition"
                        title="Delete shift"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2 text-xs font-mono text-[#C5BCB1] bg-white/[0.03] px-3 py-1.5 rounded-xl border border-white/[0.05]">
                    <Clock className="w-3.5 h-3.5 text-[#8C847A]" />
                    <span>{shift.startTime} – {shift.endTime}</span>
                  </div>

                  {shift.hasOverlapWarning && (
                    <div className="mt-3 p-2.5 bg-[#C85444]/20 border border-[#C85444]/40 rounded-xl text-xs text-[#E0796B] font-mono flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-[#C85444] shrink-0 mt-0.5" />
                      <span>{shift.overlapWarningMessage || 'Shift collision detected for this employee!'}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4">
          <form onSubmit={handleAddShift} className="glass-modal rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl border border-white/[0.1]">
            <div>
              <h3 className="text-base font-serif font-medium text-[#FBF9F5] flex items-center gap-2">
                <Calendar className="w-5 h-5 text-[#D97043]" strokeWidth={1.75} />
                <span>Assign Staff Member Shift</span>
              </h3>
              <p className="text-xs text-[#8C847A] mt-1">
                The scheduling engine validates conflicting and overlapping hours automatically (FR-12).
              </p>
            </div>

            <div>
              <label className="block text-xs font-mono uppercase text-[#8C847A] mb-1">Employee</label>
              <select
                value={employeeId}
                onChange={e => setEmployeeId(e.target.value)}
                className="w-full glass-input rounded-xl px-3 py-2 text-xs bg-[#1C1A18]"
              >
                {users.map(u => (
                  <option key={u.id} value={u.id}>{u.name} ({u.role.toUpperCase()})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono uppercase text-[#8C847A] mb-1">Shift Role / Station</label>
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
              <label className="block text-xs font-mono uppercase text-[#8C847A] mb-1">Date</label>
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
                <label className="block text-xs font-mono uppercase text-[#8C847A] mb-1">Start Time</label>
                <input
                  type="time"
                  required
                  value={startTime}
                  onChange={e => setStartTime(e.target.value)}
                  className="w-full glass-input rounded-xl px-3 py-2 text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-[#8C847A] mb-1">End Time</label>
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
              <div className="p-3 bg-[#C85444]/20 border border-[#C85444]/40 rounded-xl text-xs text-[#E0796B] font-mono flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-[#C85444] shrink-0 mt-0.5" />
                <div>
                  <b className="text-[#FBF9F5] block font-sans">Shift Overlap Detected:</b>
                  <span className="leading-relaxed">{overlapCheck.message}</span>
                </div>
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="w-1/3 py-2.5 glass-card hover:bg-white/[0.08] text-[#C5BCB1] rounded-xl text-xs font-mono"
              >
                Cancel
              </button>
              <button
                type="submit"
                className={`w-2/3 py-2.5 rounded-xl text-xs font-mono font-bold uppercase tracking-wider transition ${
                  overlapCheck.hasOverlap
                    ? 'bg-[#D49B45] hover:bg-[#B88032] text-white shadow-glass'
                    : 'bg-[#D97043] hover:bg-[#C25E34] text-white shadow-glass'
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
