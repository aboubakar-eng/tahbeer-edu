import { useMemo } from 'react';
import { Circle } from '../types';
import { useSharedDB } from './useSharedDB';
import { getComplexId } from '../utils/complexManager';

export function useCircles() {
  const { data: circles, setData: setCircles } = useSharedDB<Circle>('circles', []);

  const activeCircles = useMemo(
    () => circles.filter((item: any) => !item.isDeleted),
    [circles]
  );

  const addCircle = (data: Omit<Circle, 'id' | 'createdAt'>) => {
    const timestamp = Date.now().toString(36).toUpperCase();
    const randomStr = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID().split("-")[0].toUpperCase() : Math.random().toString(36).substring(2, 10).toUpperCase();
    
    const activeComplexId = getComplexId() || undefined;
    const newCircle: Circle = {
      ...data,
      id: `CIR-${timestamp}-${randomStr}`,
      complexId: activeComplexId,
      createdAt: new Date().toISOString()
    };
    setCircles([{...newCircle, updatedAt: new Date().toISOString()}, ...circles]);
    return newCircle;
  };

  const updateCircle = (circle: Circle) => {
    setCircles(circles.map(c => c.id === circle.id ? { ...circle, updatedAt: new Date().toISOString() } : c));
  };

  const deleteCircle = (id: string) => {
    setCircles(circles.map(c => c.id === id ? { ...c, isDeleted: true, updatedAt: new Date().toISOString() } : c));
  };

  return {
    circles: activeCircles,
    rawCircles: circles,
    addCircle,
    updateCircle,
    deleteCircle,
    permanentDeleteCircle: (id: string) => setCircles(circles.filter(c => c.id !== id))
  };
}
