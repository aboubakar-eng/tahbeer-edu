import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, Timestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { getComplexId } from '../utils/complexManager';

export interface QueueMessage {
  id: string;
  complexId: string;
  recipientPhone: string;
  recipientName: string;
  messageText: string;
  type: string;
  assignedSession: string;
  status: 'pending' | 'sent' | 'failed' | 'sending' | 'paused' | 'cancelled';
  batchId?: string;
  batchName?: string;
  createdAt: any;
  error?: string;
}

export interface BatchStats {
  batchId: string;
  batchName: string;
  total: number;
  pending: number;
  sent: number;
  failed: number;
  paused: number;
  cancelled: number;
  messages: QueueMessage[];
  createdAt: number;
}

export function useSendingTracker() {
  const [batches, setBatches] = useState<BatchStats[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const currentComplexId = getComplexId() || 'default_complex';
    // Only get messages from the last 24 hours to avoid massive loads
    const yesterday = new Date();
    yesterday.setHours(yesterday.getHours() - 24);

    const q = query(
      collection(db, 'whatsapp_messages_queue'),
      where('createdAt', '>=', Timestamp.fromDate(yesterday))
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const messages: QueueMessage[] = snapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() } as QueueMessage))
        .filter(msg => (msg.complexId || 'default_complex') === currentComplexId);
      
      const batchMap = new Map<string, BatchStats>();
      
      messages.forEach(msg => {
        const bId = msg.batchId || 'unbatched';
        const bName = msg.batchName || 'رسائل متفرقة';
        
        if (!batchMap.has(bId)) {
          batchMap.set(bId, {
            batchId: bId,
            batchName: bName,
            total: 0,
            pending: 0,
            sent: 0,
            failed: 0,
            paused: 0,
            cancelled: 0,
            messages: [],
            createdAt: msg.createdAt?.toMillis() || Date.now()
          });
        }
        
        const b = batchMap.get(bId)!;
        b.total += 1;
        if (msg.status === 'pending' || msg.status === 'sending') b.pending += 1;
        else if (msg.status === 'sent') b.sent += 1;
        else if (msg.status === 'failed') b.failed += 1;
        else if (msg.status === 'paused') b.paused += 1;
        else if (msg.status === 'cancelled') b.cancelled += 1;
        
        b.messages.push(msg);
      });

      // Sort batches by createdAt desc
      const sortedBatches = Array.from(batchMap.values()).sort((a, b) => b.createdAt - a.createdAt);
      
      // Sort messages within each batch
      sortedBatches.forEach(b => {
        b.messages.sort((m1, m2) => (m2.createdAt?.toMillis() || 0) - (m1.createdAt?.toMillis() || 0));
      });

      setBatches(sortedBatches);
      setIsLoading(false);
    }, (error) => {
      console.error("Error listening to sending queue:", error);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Compute active batches (any batch that has pending > 0)
  const activeBatches = batches.filter(b => b.pending > 0);
  const totalPending = activeBatches.reduce((acc, b) => acc + b.pending, 0);

  return { batches, activeBatches, totalPending, isLoading };
}
