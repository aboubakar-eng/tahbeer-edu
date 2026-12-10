/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useMemo } from 'react';
import { useSharedDB } from './useSharedDB';
import { Program, ProgramCriterion, ProgramParticipant, ProgramRecord } from '../types';

export interface ProgramAdjustment {
  id: string;
  programId: string;
  studentId: string;
  amount: number; // positive or negative (+10, -5)
  reason: string;
  date: string; // YYYY-MM-DD
  addedBy?: string;
  createdAt: string;
  isDeleted?: boolean;
  updatedAt?: string;
  syncStatus?: 'pending' | 'synced';
}

export function usePrograms() {
  const { data: programs, setData: setPrograms, loading: pLoading } = useSharedDB<Program>('programs', []);
  const { data: criteria, setData: setCriteria, loading: cLoading } = useSharedDB<ProgramCriterion>('program_criteria', []);
  const { data: participants, setData: setParticipants, loading: paLoading } = useSharedDB<ProgramParticipant>('program_participants', []);
  const { data: records, setData: setRecords, loading: rLoading } = useSharedDB<ProgramRecord>('program_records', []);
  const { data: adjustments, setData: setAdjustments, loading: aLoading } = useSharedDB<ProgramAdjustment>('program_adjustments', []);

  const loading = pLoading || cLoading || paLoading || rLoading || aLoading;

  const activePrograms = useMemo(() => programs.filter(item => !item.isDeleted), [programs]);
  const activeCriteria = useMemo(() => criteria.filter(item => !item.isDeleted), [criteria]);
  const activeParticipants = useMemo(() => participants.filter(item => !item.isDeleted), [participants]);
  const activeRecords = useMemo(() => records.filter(item => !item.isDeleted), [records]);
  const activeAdjustments = useMemo(() => adjustments.filter(item => !item.isDeleted), [adjustments]);

  // --- Programs ---
  const addProgram = (program: Omit<Program, 'id'>) => {
    const id = `PRG-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    setPrograms([{ ...program, id, updatedAt: new Date().toISOString() }, ...programs]);
    return id;
  };
  const updateProgram = (updated: Program) => {
    setPrograms(programs.map(p => p.id === updated.id ? { ...updated, updatedAt: new Date().toISOString() } : p));
  };
  const deleteProgram = (id: string) => {
    setPrograms(programs.map(p => p.id === id ? { ...p, isDeleted: true, updatedAt: new Date().toISOString() } : p));
  };

  // --- Criteria ---
  const addCriterion = (criterion: Omit<ProgramCriterion, 'id'>) => {
    const id = `CRI-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    setCriteria([{ ...criterion, id, updatedAt: new Date().toISOString() }, ...criteria]);
  };
  const updateCriterion = (updated: ProgramCriterion) => {
    setCriteria(criteria.map(c => c.id === updated.id ? { ...updated, updatedAt: new Date().toISOString() } : c));
  };
  const deleteCriterion = (id: string) => {
    setCriteria(criteria.map(c => c.id === id ? { ...c, isDeleted: true, updatedAt: new Date().toISOString() } : c));
  };

  // --- Participants ---
  const addParticipants = (newParticipants: Omit<ProgramParticipant, 'id'>[]) => {
    const existingIds = new Set(activeParticipants.map(p => p.studentId));
    const toAdd = newParticipants.filter(p => !existingIds.has(p.studentId));
    if (toAdd.length === 0) return;

    const adds = toAdd.map(p => ({
      ...p,
      id: `PAR-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
      updatedAt: new Date().toISOString()
    }));
    setParticipants([...adds, ...participants]);
  };

  const removeParticipants = (ids: string[]) => {
    setParticipants(participants.map(p => ids.includes(p.id) ? { ...p, isDeleted: true, updatedAt: new Date().toISOString() } : p));
  };

  // --- Records ---
  const addOrUpdateRecord = (record: Omit<ProgramRecord, 'id'>) => {
    const existing = records.find(r => r.programId === record.programId && r.studentId === record.studentId && r.date === record.date && r.criteriaId === record.criteriaId && !r.isDeleted);
    
    if (existing) {
      setRecords(records.map(r => r.id === existing.id ? { ...existing, ...record, updatedAt: new Date().toISOString() } : r));
    } else {
      const id = `REC-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
      setRecords([{ ...record, id, updatedAt: new Date().toISOString() }, ...records]);
    }
  };

  // --- Manual Adjustments (Supervisor +/- points) ---
  const addAdjustment = (adjustment: Omit<ProgramAdjustment, 'id' | 'createdAt'>) => {
    const id = `ADJ-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    const newAdj: ProgramAdjustment = {
      ...adjustment,
      id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    setAdjustments([newAdj, ...adjustments]);
    return id;
  };

  const deleteAdjustment = (id: string) => {
    setAdjustments(adjustments.map(a => a.id === id ? { ...a, isDeleted: true, updatedAt: new Date().toISOString() } : a));
  };

  // Clear all records for entire program
  const clearAllRecordsForProgram = (programId: string) => {
    setRecords(records.map(r => r.programId === programId ? { ...r, isDeleted: true, updatedAt: new Date().toISOString() } : r));
    setAdjustments(adjustments.map(a => a.programId === programId ? { ...a, isDeleted: true, updatedAt: new Date().toISOString() } : a));
  };

  // Clear records for specific students (e.g., from specific circles)
  const clearRecordsForStudents = (programId: string, studentIds: string[]) => {
    const idSet = new Set(studentIds);
    setRecords(records.map(r => (r.programId === programId && idSet.has(r.studentId)) ? { ...r, isDeleted: true, updatedAt: new Date().toISOString() } : r));
    setAdjustments(adjustments.map(a => (a.programId === programId && idSet.has(a.studentId)) ? { ...a, isDeleted: true, updatedAt: new Date().toISOString() } : a));
  };

  return {
    programs: activePrograms,
    criteria: activeCriteria,
    participants: activeParticipants,
    records: activeRecords,
    adjustments: activeAdjustments,
    addProgram, updateProgram, deleteProgram,
    addCriterion, updateCriterion, deleteCriterion,
    addParticipants, removeParticipants,
    addOrUpdateRecord, 
    addAdjustment, deleteAdjustment,
    clearAllRecordsForProgram,
    clearRecordsForStudents,
    loading
  };
}
