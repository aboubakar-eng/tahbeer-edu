import { useMemo } from 'react';
import { MonthArchive } from '../types';
import { useSharedDB } from './useSharedDB';

export function useArchives() {
  const { data: archives, setData: setArchives } = useSharedDB<MonthArchive>('archives', []);

  const activeArchives = useMemo(
    () => archives.filter((item: any) => !item.isDeleted),
    [archives]
  );

  const addArchive = (archive: Omit<MonthArchive, 'id' | 'timestamp'> & { id?: string; timestamp?: string }): MonthArchive => {
    const timestamp = Date.now().toString(36).toUpperCase();
    const randomStr = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID().split("-")[0].toUpperCase() : Math.random().toString(36).substring(2, 10).toUpperCase();
    const nowIso = new Date().toISOString();
    const newArchive: MonthArchive = {
      ...archive,
      id: archive.id || `ARC-${timestamp}-${randomStr}`,
      timestamp: archive.timestamp || nowIso
    };
    setArchives((prev) => {
      const filtered = prev.filter((a) => a && a.id !== newArchive.id);
      return [{ ...newArchive, isDeleted: false, updatedAt: nowIso }, ...filtered];
    });
    return newArchive;
  };

  const updateArchiveName = (id: string, name: string) => {
    const nowIso = new Date().toISOString();
    setArchives((prev) => prev.map(a => a.id === id ? { ...a, name, updatedAt: nowIso } : a));
  };

  const updateArchive = (updatedArchive: MonthArchive) => {
    const nowIso = new Date().toISOString();
    setArchives((prev) => prev.map(a => a.id === updatedArchive.id ? { ...updatedArchive, updatedAt: nowIso } : a));
  };

  const deleteArchive = (id: string) => {
    const nowIso = new Date().toISOString();
    setArchives((prev) => prev.map(a => a.id === id ? { ...a, isDeleted: true, updatedAt: nowIso } : a));
  };

  return {
    archives: activeArchives, addArchive, updateArchiveName, updateArchive, deleteArchive, setArchives };
}
