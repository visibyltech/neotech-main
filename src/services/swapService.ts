import { collection, doc, getDoc, getDocs, query, setDoc, updateDoc, where } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { SwapRequest, SwapRequestStatus } from '../types';

const SWAPS_COL = 'swapRequests';

export const swapService = {
  async createRequest(input: Omit<SwapRequest, 'id' | 'status' | 'createdAt' | 'updatedAt'>): Promise<SwapRequest> {
    const id = `swap_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();
    const request: SwapRequest = { ...input, id, status: 'pending', createdAt: now, updatedAt: now };
    try {
      await setDoc(doc(db, SWAPS_COL, id), request);
      return request;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `${SWAPS_COL}/${id}`);
    }
  },

  async getUserRequests(userId: string): Promise<SwapRequest[]> {
    try {
      const q = query(collection(db, SWAPS_COL), where('userId', '==', userId));
      const snap = await getDocs(q);
      return snap.docs
        .map(item => ({ ...item.data(), id: item.id } as SwapRequest))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } catch (error) {
      console.warn('Unable to load customer swap requests:', error);
      return [];
    }
  },

  async getAllRequests(): Promise<SwapRequest[]> {
    try {
      const snap = await getDocs(collection(db, SWAPS_COL));
      return snap.docs
        .map(item => ({ ...item.data(), id: item.id } as SwapRequest))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } catch (error) {
      console.warn('Unable to load admin swap requests:', error);
      return [];
    }
  },

  async reviewRequest(
    id: string,
    updates: {
      status: SwapRequestStatus;
      adminNotes?: string;
      customerMessage?: string;
      assessedTradeInValue?: number;
    },
    reviewedBy: string
  ): Promise<void> {
    const requestRef = doc(db, SWAPS_COL, id);
    const existing = await getDoc(requestRef);
    if (!existing.exists()) throw new Error('Swap request not found.');
    const requestData = existing.data() as SwapRequest;
    const update: Record<string, unknown> = {
      status: updates.status,
      adminNotes: updates.adminNotes || '',
      customerMessage: updates.customerMessage || '',
      reviewedBy,
      reviewedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    if (updates.assessedTradeInValue !== undefined) {
      update.assessedTradeInValue = updates.assessedTradeInValue;
      update.balanceDue = Math.max(0, requestData.targetProductPrice - updates.assessedTradeInValue);
    }
    try {
      await updateDoc(requestRef, update);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `${SWAPS_COL}/${id}`);
    }
  },
};
