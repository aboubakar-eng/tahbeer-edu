import { useMemo } from 'react';
import { useSharedDB } from './useSharedDB';
import { Challenge } from '../types';

export function useChallenges() {
  const { data: challenges, setData: setChallenges, loading } = useSharedDB<Challenge>('challenges', []);

  const activeChallenges = useMemo(
    () => challenges.filter((item: any) => !item.isDeleted),
    [challenges]
  );

  const addChallenge = (challenge: Omit<Challenge, 'id' | 'createdAt'>) => {
    const timestamp = Date.now().toString(36).toUpperCase();
    const randomStr = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID().split("-")[0].toUpperCase() : Math.random().toString(36).substring(2, 10).toUpperCase();
    
    const newChallenge: Challenge = {
      ...challenge,
      id: `CHL-${timestamp}-${randomStr}`,
      createdAt: new Date().toISOString()
    };
    setChallenges([{...newChallenge, updatedAt: new Date().toISOString()}, ...challenges]);
  };

  const updateChallenge = (updated: Challenge) => {
    setChallenges(challenges.map(c => c.id === updated.id ? { ...updated, updatedAt: new Date().toISOString() } : c));
  };

  const deleteChallenge = (id: string) => {
    setChallenges(challenges.map(c => c.id === id ? { ...c, isDeleted: true, updatedAt: new Date().toISOString() } : c));
  };

  return {
    challenges: activeChallenges, addChallenge, updateChallenge, deleteChallenge, loading };
}
