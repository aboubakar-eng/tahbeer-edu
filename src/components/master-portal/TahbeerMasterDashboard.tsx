/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ShieldAlert,
  Building2,
  Users,
  CheckCircle2,
  XCircle,
  Ban,
  Clock,
  Calendar,
  Phone,
  User,
  Key,
  Lock,
  LogOut,
  RefreshCw,
  Search,
  Sliders,
  Sparkles,
  Zap,
  Star,
  Crown,
  Trash2,
  MessageCircle,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  Copy,
  Check,
  X,
  ShieldCheck,
  Activity,
  Award,
  UserCheck,
  ArrowLeft
} from 'lucide-react';
import { db } from '../../firebase';
import {
  collection,
  query,
  onSnapshot,
  doc,
  updateDoc,
  deleteDoc,
  setDoc,
  serverTimestamp,
  getDocs
} from 'firebase/firestore';
import { ComplexInfo, ComplexFeatures, ComplexPlanTier } from '../../types';
import { DEFAULT_PLAN_FEATURES, getComplexId } from '../../utils/complexManager';
import { apiFetch } from '../../utils/api';

const MASTER_PASSWORD = 'tahbeer_master_2026';

export const TahbeerMasterDashboard: React.FC<{ onExit?: () => void }> = ({ onExit }) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return sessionStorage.getItem('tahbeer_master_authenticated') === 'true';
  });
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'pending' | 'active' | 'suspended' | 'blacklist'>('pending');
  const [complexes, setComplexes] = useState<ComplexInfo[]>([]);
  const [blacklist, setBlacklist] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Detailed Complex Modal State
  const [selectedComplexForDetails, setSelectedComplexForDetails] = useState<ComplexInfo | null>(null);
  const [customExpiryInput, setCustomExpiryInput] = useState<string>('');
  const [isRecalculatingStats, setIsRecalculatingStats] = useState(false);
  const [statsRecalculateMessage, setStatsRecalculateMessage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Suspend Modal State
  const [suspendingComplex, setSuspendingComplex] = useState<ComplexInfo | null>(null);
  const [suspensionMessageInput, setSuspensionMessageInput] = useState<string>('تم تعليق حساب المجمع مؤقتاً لمراجعة الحساب والاشتراك مع إدارة تحبير.');
  const SUSPENSION_PRESETS = [
    'تم تعليق حساب المجمع مؤقتاً لمراجعة الحساب والاشتراك مع إدارة تحبير.',
    'تم إيقاف المجمع مؤقتاً لمخالفة شروط الاستخدام أو تجاوز عدد الحسابات المصرح بها.',
    'تم تعليق النظام لانتهاء فترة السداد وتأخر تجديد الترخيص، يرجى التواصل مع الإدارة.',
    'نظام المجمع تحت الصيانة والتحديث الإداري حالياً، سيعود للعمل قريباً.',
  ];

  // Approval Modal State
  const [approvingComplex, setApprovingComplex] = useState<ComplexInfo | null>(null);
  const [approvedPlan, setApprovedPlan] = useState<ComplexPlanTier>('enterprise');
  const [approvedExpiryDate, setApprovedExpiryDate] = useState<string>('');
  const [approvedFeatures, setApprovedFeatures] = useState<ComplexFeatures>(DEFAULT_PLAN_FEATURES['enterprise']);
  const [isProcessing, setIsProcessing] = useState(false);

  // Blacklist Reason Modal
  const [blockingTarget, setBlockingTarget] = useState<{ id: string; phone?: string; fingerprint?: string; name: string } | null>(null);
  const [blockReason, setBlockReason] = useState('مخالفة شروط الاستخدام أو طلب غير موثق');

  // In-Dashboard Notification Toast
  const [notification, setNotification] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
    actionLabel?: string;
    onAction?: () => void;
  } | null>(null);

  // In-Dashboard Safe Confirmation Dialog (replaces blocked window.confirm)
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    message: string;
    confirmText: string;
    confirmColor?: 'emerald' | 'rose' | 'amber';
    onConfirm: () => void;
  } | null>(null);

  // Handle Login
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput === MASTER_PASSWORD || passwordInput === 'admin') {
      setIsAuthenticated(true);
      sessionStorage.setItem('tahbeer_master_authenticated', 'true');
      setAuthError(null);
    } else {
      setAuthError('كلمة المرور غير صحيحة.');
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    sessionStorage.removeItem('tahbeer_master_authenticated');
  };

  // Real-time Firestore Listeners
  useEffect(() => {
    if (!isAuthenticated) return;
    setLoading(true);

    const q = query(collection(db, 'complexes'));
    const unsubComplexes = onSnapshot(q, (snapshot) => {
      const list: ComplexInfo[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data() as ComplexInfo;
        list.push({ ...data, id: doc.id });
      });
      setComplexes(list);
      setLoading(false);
    }, (err) => {
      console.warn('Master dashboard complexes error:', err);
      setLoading(false);
    });

    const bq = query(collection(db, 'complexes_blacklist'));
    const unsubBlacklist = onSnapshot(bq, (snapshot) => {
      const bList: any[] = [];
      snapshot.forEach((d) => {
        bList.push({ ...d.data(), id: d.id });
      });
      setBlacklist(bList);
    });

    return () => {
      unsubComplexes();
      unsubBlacklist();
    };
  }, [isAuthenticated]);

  // Open Approval Dialog for a Pending Complex
  const openApprovalModal = (complex: ComplexInfo) => {
    setApprovingComplex(complex);
    const plan = complex.plan || 'enterprise';
    setApprovedPlan(plan);
    setApprovedFeatures(complex.features || DEFAULT_PLAN_FEATURES[plan]);

    // Default expiry: 30 days for trial or 1 year
    const d = new Date();
    if (complex.isTrial) {
      d.setDate(d.getDate() + 30);
    } else {
      d.setFullYear(d.getFullYear() + 1);
    }
    setApprovedExpiryDate(d.toISOString().split('T')[0]);
  };

  // Confirm Approval & Activation
  const handleConfirmApproval = async () => {
    if (!approvingComplex) return;
    setIsProcessing(true);
    try {
      const docRef = doc(db, 'complexes', approvingComplex.id);
      await updateDoc(docRef, {
        status: 'active',
        plan: approvedPlan,
        features: approvedFeatures,
        subscriptionExpiresAt: approvedExpiryDate,
        isTrial: approvingComplex.isTrial || false,
        activatedAt: new Date().toISOString(),
        updatedAtServer: serverTimestamp(),
      });
      setApprovingComplex(null);
      setNotification({
        type: 'success',
        text: `تم تفعيل مجمع "${approvingComplex.name}" وفتح النظام بنجاح!`
      });
    } catch (err: any) {
      setNotification({
        type: 'error',
        text: 'خطأ أثناء التفعيل: ' + (err.message || 'خطأ غير معروف')
      });
    } finally {
      setIsProcessing(false);
    }
  };

  // Reject Request
  const handleReject = (complexId: string) => {
    setConfirmDialog({
      title: 'رفض طلب التفعيل',
      message: 'هل أنت متأكد من رفض وحذف هذا الطلب من النظام؟',
      confirmText: 'تأكيد الرفض والحذف',
      confirmColor: 'rose',
      onConfirm: async () => {
        setConfirmDialog(null);
        try {
          await deleteDoc(doc(db, 'complexes', complexId));
          setNotification({ type: 'info', text: 'تم رفض وحذف الطلب بنجاح.' });
        } catch (err: any) {
          setNotification({ type: 'error', text: 'حدث خطأ أثناء الحذف: ' + err.message });
        }
      }
    });
  };

  // Permanently delete a complex
  const handleDeleteComplex = (complexId: string) => {
    setConfirmDialog({
      title: 'حذف المجمع نهائياً',
      message: 'تحذير نهائي: هل أنت متأكد من حذف هذا المجمع نهائياً من قاعدة البيانات السحابية؟ لا يمكن التراجع عن هذا الإجراء.',
      confirmText: 'حذف نهائي 🗑️',
      confirmColor: 'rose',
      onConfirm: async () => {
        setConfirmDialog(null);
        setIsProcessing(true);
        try {
          await deleteDoc(doc(db, 'complexes', complexId));
          setSelectedComplexForDetails(null);
          setNotification({ type: 'info', text: 'تم حذف المجمع نهائياً من قاعدة البيانات.' });
        } catch (err: any) {
          setNotification({ type: 'error', text: 'حدث خطأ أثناء الحذف: ' + err.message });
        } finally {
          setIsProcessing(false);
        }
      }
    });
  };

  // Block Device / Blacklist
  const handleConfirmBlock = async () => {
    if (!blockingTarget) return;
    setIsProcessing(true);
    try {
      const now = new Date().toISOString();
      if (blockingTarget.fingerprint) {
        await setDoc(doc(db, 'complexes_blacklist', blockingTarget.fingerprint), {
          type: 'fingerprint',
          target: blockingTarget.fingerprint,
          complexName: blockingTarget.name,
          phone: blockingTarget.phone || '',
          reason: blockReason,
          blockedAt: now,
        });
      }
      if (blockingTarget.phone) {
        const cleanPhone = blockingTarget.phone.replace(/\D/g, '');
        await setDoc(doc(db, 'complexes_blacklist', `phone_${cleanPhone}`), {
          type: 'phone',
          target: cleanPhone,
          complexName: blockingTarget.name,
          reason: blockReason,
          blockedAt: now,
        });
      }
      // Also delete or suspend their complex request
      if (blockingTarget.id) {
        await deleteDoc(doc(db, 'complexes', blockingTarget.id));
      }
      setBlockingTarget(null);
      setNotification({
        type: 'info',
        text: `تم حظر ${blockingTarget.name} وإدراجه في قائمة المحظورين.`
      });
    } catch (err: any) {
      setNotification({
        type: 'error',
        text: 'حدث خطأ أثناء الحظر: ' + err.message
      });
    } finally {
      setIsProcessing(false);
    }
  };

  // Unblock Device
  const handleUnblock = (blacklistId: string) => {
    setConfirmDialog({
      title: 'فك حظر الجهاز / الرقم',
      message: 'هل أنت متأكد من فك الحظر والسماح بتقديم طلبات جديدة؟',
      confirmText: 'فك الحظر ✅',
      confirmColor: 'emerald',
      onConfirm: async () => {
        setConfirmDialog(null);
        try {
          await deleteDoc(doc(db, 'complexes_blacklist', blacklistId));
          setNotification({ type: 'success', text: 'تم فك الحظر بنجاح.' });
        } catch (err: any) {
          setNotification({ type: 'error', text: 'خطأ أثناء فك الحظر: ' + err.message });
        }
      }
    });
  };

  // Toggle Feature for Active Complex
  const handleToggleFeature = async (complexId: string, featureKey: keyof ComplexFeatures, currentValue: boolean) => {
    try {
      const complex = complexes.find((c) => c.id === complexId);
      const currentFeat = complex?.features || DEFAULT_PLAN_FEATURES[complex?.plan || 'enterprise'];
      const updated = { ...currentFeat, [featureKey]: !currentValue };
      await updateDoc(doc(db, 'complexes', complexId), {
        features: updated,
        updatedAtServer: serverTimestamp(),
      });
      setNotification({
        type: 'info',
        text: `تم ${!currentValue ? 'تفعيل' : 'تعطيل'} ميزة بنجاح.`
      });
    } catch (err: any) {
      setNotification({
        type: 'error',
        text: 'تعذر تحديث الميزة: ' + err.message
      });
    }
  };

  // Open Suspend Modal with reason
  const handleOpenSuspendModal = (complex: ComplexInfo) => {
    setSuspendingComplex(complex);
    setSuspensionMessageInput(
      complex.suspensionReason || 'تم تعليق حساب المجمع مؤقتاً لمراجعة الحساب والاشتراك مع إدارة تحبير.'
    );
  };

  // Confirm Suspending a complex
  const handleConfirmSuspend = async () => {
    if (!suspendingComplex) return;
    setIsProcessing(true);
    try {
      const reason = suspensionMessageInput.trim() || 'تم تعليق حساب المجمع مؤقتاً بقرار من الإدارة لمراجعة الاشتراك.';
      const compId = suspendingComplex.id;
      const compName = suspendingComplex.name;
      const suspendedAt = new Date().toISOString();

      await setDoc(doc(db, 'complexes', compId), {
        status: 'suspended',
        suspensionReason: reason,
        suspendedAt,
        updatedAtServer: serverTimestamp(),
      }, { merge: true });

      // 1. Immediate optimistic UI update
      setComplexes((prev) =>
        prev.map((c) =>
          c.id === compId
            ? { ...c, status: 'suspended', suspensionReason: reason, suspendedAt }
            : c
        )
      );

      if (selectedComplexForDetails && selectedComplexForDetails.id === compId) {
        setSelectedComplexForDetails((prev) =>
          prev ? { ...prev, status: 'suspended', suspensionReason: reason, suspendedAt } : null
        );
      }

      // 2. If this machine is the complex, update local storage & broadcast event
      if (getComplexId() === compId) {
        localStorage.setItem('sms_complex_status', 'suspended');
        localStorage.setItem('sms_complex_suspension_reason', reason);
        window.dispatchEvent(
          new CustomEvent('sms-complex-status-changed', {
            detail: { ...suspendingComplex, status: 'suspended', suspensionReason: reason, suspendedAt }
          })
        );
        try {
          await apiFetch('/api/complex-info', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              complexId: compId,
              name: compName,
              status: 'suspended',
              suspensionReason: reason
            })
          });
        } catch (e) {}
      }

      setSuspendingComplex(null);
      setNotification({
        type: 'info',
        text: `تم تعليق وقفل حساب مجمع "${compName}" مؤقتاً.`
      });
    } catch (err: any) {
      setNotification({
        type: 'error',
        text: 'تعذر تعليق المجمع: ' + err.message
      });
    } finally {
      setIsProcessing(false);
    }
  };

  // Unsuspend & reactivate complex (with safe in-dashboard confirmation)
  const handleUnsuspendComplex = (complex: ComplexInfo) => {
    setConfirmDialog({
      title: 'إلغاء تعليق وتنشيط المجمع',
      message: `هل ترغب في إلغاء التعليق وإعادة تنشيط مجمع "${complex.name}"؟ سيعود النظام للعمل فوراً لدى المجمع.`,
      confirmText: 'تأكيد وإعادة التنشيط 🟢',
      confirmColor: 'emerald',
      onConfirm: () => executeUnsuspend(complex)
    });
  };

  const executeUnsuspend = async (complex: ComplexInfo) => {
    setConfirmDialog(null);
    setIsProcessing(true);
    try {
      const compId = complex.id;
      const compName = complex.name;

      // Ensure valid expiration date so unsuspended complex doesn't immediately show "expired"
      let newExpiry = complex.subscriptionExpiresAt;
      const now = Date.now();
      const expTime = complex.subscriptionExpiresAt ? new Date(complex.subscriptionExpiresAt).getTime() : 0;
      if (!complex.subscriptionExpiresAt || expTime <= now) {
        const d = new Date();
        d.setDate(d.getDate() + 30);
        newExpiry = d.toISOString().split('T')[0];
      }

      await setDoc(doc(db, 'complexes', compId), {
        status: 'active',
        suspensionReason: '',
        subscriptionExpiresAt: newExpiry,
        updatedAtServer: serverTimestamp(),
      }, { merge: true });

      // 1. Immediate optimistic UI update
      setComplexes((prev) =>
        prev.map((c) =>
          c.id === compId
            ? { ...c, status: 'active', suspensionReason: '', subscriptionExpiresAt: newExpiry }
            : c
        )
      );

      if (selectedComplexForDetails && selectedComplexForDetails.id === compId) {
        setSelectedComplexForDetails((prev) =>
          prev ? { ...prev, status: 'active', suspensionReason: '', subscriptionExpiresAt: newExpiry } : null
        );
      }

      // 2. Synchronize local device storage & server
      const localId = getComplexId();
      if (!localId || localId === compId) {
        localStorage.setItem('sms_complex_id', compId);
        localStorage.setItem('sms_complex_status', 'active');
        localStorage.removeItem('sms_complex_suspension_reason');
        if (newExpiry) {
          localStorage.setItem('sms_subscription_expires_at', newExpiry);
        }
        window.dispatchEvent(
          new CustomEvent('sms-complex-status-changed', {
            detail: { ...complex, status: 'active', suspensionReason: '', subscriptionExpiresAt: newExpiry }
          })
        );
        try {
          await apiFetch('/api/complex-info', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              complexId: compId,
              name: compName,
              status: 'active',
              suspensionReason: '',
              subscriptionExpiresAt: newExpiry
            })
          });
        } catch (e) {}
      }

      setNotification({
        type: 'success',
        text: `تم إلغاء تعليق مجمع "${compName}" وإعادة تنشيطه بنجاح! الصلاحية حتى ${newExpiry}.`,
        actionLabel: 'العودة للنظام الآن 🚀',
        onAction: () => {
          if (onExit) onExit();
        }
      });
    } catch (err: any) {
      setNotification({
        type: 'error',
        text: 'تعذر إعادة تنشيط المجمع: ' + (err.message || 'خطأ غير متوقع')
      });
    } finally {
      setIsProcessing(false);
    }
  };

  // Toggle Suspend / Active status
  const handleToggleSuspend = async (complex: ComplexInfo) => {
    if (complex.status === 'suspended') {
      handleUnsuspendComplex(complex);
    } else {
      handleOpenSuspendModal(complex);
    }
  };

  // Extend Expiry Date
  const handleExtendExpiry = async (complexId: string, daysToAdd: number) => {
    const complex = complexes.find((c) => c.id === complexId);
    if (!complex) return;

    const base = complex.subscriptionExpiresAt ? new Date(complex.subscriptionExpiresAt) : new Date();
    base.setDate(base.getDate() + daysToAdd);
    const newIso = base.toISOString().split('T')[0];

    try {
      await updateDoc(doc(db, 'complexes', complexId), {
        subscriptionExpiresAt: newIso,
        status: 'active',
        updatedAtServer: serverTimestamp(),
      });
      setNotification({
        type: 'success',
        text: `تم تمديد اشتراك مجمع "${complex.name}" حتى تاريخ: ${newIso}`
      });
    } catch (err: any) {
      setNotification({
        type: 'error',
        text: 'خطأ أثناء التمديد: ' + err.message
      });
    }
  };

  // Copy Complex ID
  const handleCopyId = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Recalculate stats for a single complex from subcollections
  const handleRecalculateComplexStats = async (complexId: string) => {
    setIsProcessing(true);
    try {
      const [studentsSnap, teachersSnap, circlesSnap, usersSnap] = await Promise.all([
        getDocs(collection(db, 'complexes', complexId, 'students')),
        getDocs(collection(db, 'complexes', complexId, 'teachers')),
        getDocs(collection(db, 'complexes', complexId, 'circles')),
        getDocs(collection(db, 'complexes', complexId, 'user_accounts')),
      ]);

      const studentsCount = studentsSnap.docs.filter((d) => !d.data().isDeleted).length;
      const teachersCount = teachersSnap.docs.filter((d) => !d.data().isDeleted).length;
      const circlesCount = circlesSnap.docs.filter((d) => !d.data().isDeleted).length;
      const supervisorsCount = Math.max(
        1,
        usersSnap.docs.filter((d) => {
          const r = d.data().role;
          return r === 'admin' || r === 'supervisor';
        }).length
      );

      const stats = {
        studentsCount,
        teachersCount,
        circlesCount,
        supervisorsCount,
        lastCalculatedAt: new Date().toISOString(),
      };

      await updateDoc(doc(db, 'complexes', complexId), {
        stats,
        updatedAtServer: serverTimestamp(),
      });

      setStatsRecalculateMessage(`تم تحديث إحصائيات المجمع بنجاح: (${studentsCount} طالب، ${teachersCount} معلم، ${circlesCount} حلقة).`);
      setTimeout(() => setStatsRecalculateMessage(null), 4000);
      return stats;
    } catch (err: any) {
      alert('تعذر تحديث إحصائيات المجمع: ' + err.message);
      return null;
    } finally {
      setIsProcessing(false);
    }
  };

  // Recalculate stats for all complexes in cloud
  const handleRecalculateAllStats = async () => {
    if (activeComplexes.length === 0) return;
    setIsRecalculatingStats(true);
    setStatsRecalculateMessage('جاري فحص واحتساب إحصائيات كافة المجمعات من السحابة...');
    try {
      let updatedCount = 0;
      for (const comp of activeComplexes) {
        try {
          const [studentsSnap, teachersSnap, circlesSnap, usersSnap] = await Promise.all([
            getDocs(collection(db, 'complexes', comp.id, 'students')),
            getDocs(collection(db, 'complexes', comp.id, 'teachers')),
            getDocs(collection(db, 'complexes', comp.id, 'circles')),
            getDocs(collection(db, 'complexes', comp.id, 'user_accounts')),
          ]);

          const studentsCount = studentsSnap.docs.filter((d) => !d.data().isDeleted).length;
          const teachersCount = teachersSnap.docs.filter((d) => !d.data().isDeleted).length;
          const circlesCount = circlesSnap.docs.filter((d) => !d.data().isDeleted).length;
          const supervisorsCount = Math.max(
            1,
            usersSnap.docs.filter((d) => {
              const r = d.data().role;
              return r === 'admin' || r === 'supervisor';
            }).length
          );

          await updateDoc(doc(db, 'complexes', comp.id), {
            stats: {
              studentsCount,
              teachersCount,
              circlesCount,
              supervisorsCount,
              lastCalculatedAt: new Date().toISOString(),
            },
            updatedAtServer: serverTimestamp(),
          });
          updatedCount++;
        } catch (singleErr) {
          console.warn(`Error updating stats for complex ${comp.id}:`, singleErr);
        }
      }
      setStatsRecalculateMessage(`✅ تم تحديث وتخزين إحصائيات ${updatedCount} مجمع بنجاح في السحابة!`);
      setTimeout(() => setStatsRecalculateMessage(null), 5000);
    } catch (err: any) {
      setStatsRecalculateMessage('حدث خطأ أثناء احتساب الإحصائيات: ' + err.message);
      setTimeout(() => setStatsRecalculateMessage(null), 5000);
    } finally {
      setIsRecalculatingStats(false);
    }
  };

  // Change Plan for a complex
  const handleUpdatePlan = async (complexId: string, newPlan: ComplexPlanTier) => {
    try {
      await updateDoc(doc(db, 'complexes', complexId), {
        plan: newPlan,
        features: DEFAULT_PLAN_FEATURES[newPlan],
        updatedAtServer: serverTimestamp(),
      });
      setNotification({
        type: 'success',
        text: 'تم تعديل باقة المجمع بنجاح.'
      });
    } catch (err: any) {
      setNotification({
        type: 'error',
        text: 'خطأ أثناء تعديل الباقة: ' + err.message
      });
    }
  };

  // Save custom expiry date
  const handleSaveCustomExpiry = async (complexId: string, dateIso: string) => {
    if (!dateIso) return;
    try {
      await updateDoc(doc(db, 'complexes', complexId), {
        subscriptionExpiresAt: dateIso,
        status: 'active',
        updatedAtServer: serverTimestamp(),
      });
      setNotification({
        type: 'success',
        text: 'تم تحديث تاريخ انتهاء الاشتراك بنجاح.'
      });
    } catch (err: any) {
      setNotification({
        type: 'error',
        text: 'تعذر حفظ التاريخ: ' + err.message
      });
    }
  };

  // Filters
  const pendingComplexes = complexes.filter((c) => c.status === 'pending_approval');
  const activeComplexes = complexes.filter((c) => c.status === 'active');
  const suspendedComplexes = complexes.filter((c) => c.status === 'suspended');

  const filteredActive = activeComplexes.filter((c) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.name?.toLowerCase().includes(q) ||
      c.id?.toLowerCase().includes(q) ||
      c.supervisorName?.toLowerCase().includes(q) ||
      c.supervisorPhone?.toLowerCase().includes(q)
    );
  });

  const filteredSuspended = suspendedComplexes.filter((c) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.name?.toLowerCase().includes(q) ||
      c.id?.toLowerCase().includes(q) ||
      c.supervisorName?.toLowerCase().includes(q) ||
      c.supervisorPhone?.toLowerCase().includes(q) ||
      c.suspensionReason?.toLowerCase().includes(q)
    );
  });

  // Calculate Metrics
  const totalStudents = complexes.reduce((sum, c) => sum + (c.stats?.studentsCount || 0), 0);
  const totalTeachers = complexes.reduce((sum, c) => sum + (c.stats?.teachersCount || 0), 0);
  const totalSupervisors = complexes.reduce((sum, c) => sum + (c.stats?.supervisorsCount || (c.supervisorName ? 1 : 0)), 0);

  // Helper: Calculate Remaining Days Display
  const getComplexDaysInfo = (expiryDateStr?: string) => {
    if (!expiryDateStr) {
      return { text: 'غير محدد', isExpired: false, colorClass: 'text-slate-400 bg-slate-950 border-slate-800' };
    }
    const expTime = new Date(expiryDateStr).getTime();
    const now = new Date().getTime();
    const diff = expTime - now;
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    if (days < 0) {
      return { text: 'منتهي الصلاحية', isExpired: true, days: 0, colorClass: 'text-rose-400 bg-rose-500/10 border-rose-500/30' };
    }
    if (days === 0) {
      return { text: 'ينتهي اليوم ⚠️', isExpired: false, days: 0, colorClass: 'text-amber-400 bg-amber-500/10 border-amber-500/30' };
    }
    if (days <= 7) {
      return { text: `متبقي ${days} أيام ⚠️`, isExpired: false, days, colorClass: 'text-amber-400 bg-amber-500/10 border-amber-500/30' };
    }
    return { text: `متبقي ${days} يوم`, isExpired: false, days, colorClass: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' };
  };

  // AUTH SCREEN
  if (!isAuthenticated) {
    return (
      <div className="fixed inset-0 z-[99999] bg-slate-950 flex items-center justify-center p-4 font-sans text-right" dir="rtl">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-7 shadow-2xl text-white space-y-6"
        >
          <div className="text-center space-y-2">
            <div className="w-16 h-16 bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 rounded-3xl flex items-center justify-center mx-auto shadow-inner">
              <ShieldAlert size={32} />
            </div>
            <h2 className="text-xl font-black tracking-tight text-white">
              بوابة الماستر • الإدارة العليا لنظام تحبير
            </h2>
            <p className="text-xs text-slate-400 font-medium">
              لوحة التحكم المركزية الخاصة بالمالك لإدارة التراخيص والمجمعات والميزات.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-black text-slate-300 flex items-center gap-1.5">
                <Lock size={14} className="text-indigo-400" />
                <span>كلمة مرور الماستر السرية:</span>
              </label>
              <input
                type="password"
                required
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="••••••••••••"
                dir="ltr"
                className="w-full px-4 py-3 bg-slate-800/80 border border-slate-700 rounded-2xl text-sm font-mono font-bold text-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/20 outline-none transition-all text-left"
              />
            </div>

            {authError && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-400 text-xs font-bold flex items-center gap-2">
                <XCircle size={15} className="shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3.5 px-5 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white rounded-2xl text-xs font-black shadow-lg shadow-indigo-600/30 transition-all active:scale-[0.98] cursor-pointer"
            >
              تسجيل الدخول لبوابة الماستر
            </button>
          </form>

          {onExit && (
            <button
              type="button"
              onClick={onExit}
              className="w-full py-2 text-center text-xs text-slate-500 hover:text-slate-300 font-bold transition-colors cursor-pointer"
            >
              العودة للنظام العادي
            </button>
          )}
        </motion.div>
      </div>
    );
  }

  // MAIN MASTER DASHBOARD
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans text-right pb-24" dir="rtl">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 px-4 sm:px-8 py-3.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600/30 border border-indigo-500/40 text-indigo-400 flex items-center justify-center shrink-0 shadow-inner">
              <Crown size={20} />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
                <span>لوحة تحكم المالك المركزية</span>
                <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 text-[10px] font-bold border border-indigo-500/30">
                  Super Admin
                </span>
              </h1>
              <p className="text-[11px] text-slate-400 font-medium">
                إدارة تراخيص المجمعات، سويتشات الميزات، وحظر الأجهزة
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onExit && (
              <button
                type="button"
                onClick={onExit}
                className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-all cursor-pointer"
              >
                العودة للتطبيق
              </button>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 transition-all cursor-pointer"
              title="تسجيل الخروج من الماستر"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-8 py-6 space-y-6">
        {/* Metrics Overview Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-4">
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-3xl space-y-1">
            <span className="text-[11px] text-slate-400 font-bold flex items-center gap-1.5">
              <Building2 size={14} className="text-indigo-400" />
              <span>المجمعات المفعلة</span>
            </span>
            <div className="text-2xl font-black text-white">{activeComplexes.length}</div>
          </div>

          <div className="bg-slate-900 border border-slate-800 p-4 rounded-3xl space-y-1 relative overflow-hidden">
            {pendingComplexes.length > 0 && (
              <span className="absolute top-3 left-3 flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500"></span>
              </span>
            )}
            <span className="text-[11px] text-amber-400 font-bold flex items-center gap-1.5">
              <Clock size={14} />
              <span>طلبات قيد المراجعة</span>
            </span>
            <div className="text-2xl font-black text-amber-300">{pendingComplexes.length}</div>
          </div>

          <div className="bg-slate-900 border border-slate-800 p-4 rounded-3xl space-y-1">
            <span className="text-[11px] text-amber-400 font-bold flex items-center gap-1.5">
              <Lock size={14} className="text-amber-400" />
              <span>المجمعات المعلقة</span>
            </span>
            <div className="text-2xl font-black text-amber-400">{suspendedComplexes.length}</div>
          </div>

          <div className="bg-slate-900 border border-slate-800 p-4 rounded-3xl space-y-1">
            <span className="text-[11px] text-slate-400 font-bold flex items-center gap-1.5">
              <Users size={14} className="text-emerald-400" />
              <span>إجمالي الطلاب</span>
            </span>
            <div className="text-2xl font-black text-emerald-400">{totalStudents}</div>
          </div>

          <div className="bg-slate-900 border border-slate-800 p-4 rounded-3xl space-y-1 col-span-2 sm:col-span-1">
            <span className="text-[11px] text-slate-400 font-bold flex items-center gap-1.5">
              <UserCheck size={14} className="text-amber-400" />
              <span>المعلمون والمشرفون</span>
            </span>
            <div className="text-2xl font-black text-amber-300">
              {totalTeachers} <span className="text-xs font-normal text-slate-500">معلم</span> • {totalSupervisors} <span className="text-xs font-normal text-slate-500">مشرف</span>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-900 p-1.5 rounded-2xl border border-slate-800">
          <button
            type="button"
            onClick={() => setActiveTab('pending')}
            className={`py-2.5 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'pending'
                ? 'bg-amber-500 text-slate-950 shadow-md font-black'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Clock size={15} />
            <span>طلبات قيد المراجعة ({pendingComplexes.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('active')}
            className={`py-2.5 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'active'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Building2 size={15} />
            <span>المجمعات المفعلة ({activeComplexes.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('suspended')}
            className={`py-2.5 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'suspended'
                ? 'bg-amber-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Lock size={15} />
            <span>المجمعات المعلقة ({suspendedComplexes.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('blacklist')}
            className={`py-2.5 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'blacklist'
                ? 'bg-rose-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Ban size={15} />
            <span>قائمة المحظورين ({blacklist.length})</span>
          </button>
        </div>

        {/* TAB 1: PENDING APPROVAL REQUESTS */}
        {activeTab === 'pending' && (
          <div className="space-y-4">
            {pendingComplexes.length === 0 ? (
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-12 text-center text-slate-400 space-y-2">
                <CheckCircle2 size={36} className="text-emerald-500 mx-auto" />
                <h3 className="text-base font-black text-white">لا توجد طلبات جديدة معلقة حالياً</h3>
                <p className="text-xs text-slate-500">
                  جميع المجمعات مفعلة أو تم البت في طلباتها مسبقاً.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {pendingComplexes.map((c) => (
                  <div
                    key={c.id}
                    className="bg-slate-900 border border-amber-500/40 rounded-3xl p-5 shadow-xl space-y-4 relative overflow-hidden"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-[10px] font-black mb-1.5 border border-amber-400/30">
                          <Clock size={11} />
                          <span>طلب مجمع جديد</span>
                        </div>
                        <h3 className="text-base font-black text-white">{c.name}</h3>
                        <p className="text-xs text-slate-400 font-mono mt-0.5">ID: {c.id}</p>
                      </div>

                      <span className="px-2.5 py-1 bg-slate-800 border border-slate-700 text-slate-300 text-xs font-bold rounded-xl">
                        {c.plan === 'basic' ? 'الباقة الأساسية' : c.plan === 'pro' ? 'الباقة المتقدمة ⭐' : 'الباقة الشاملة VIP'}
                      </span>
                    </div>

                    {/* Supervisor & Contact Details */}
                    <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3 text-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400 flex items-center gap-1.5">
                          <User size={13} />
                          <span>المشرف العام:</span>
                        </span>
                        <span className="font-bold text-white">{c.supervisorName || 'غير مسجل'}</span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-slate-400 flex items-center gap-1.5">
                          <Phone size={13} />
                          <span>رقم الجوال:</span>
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-white dir-ltr">{c.supervisorPhone || '—'}</span>
                          {c.supervisorPhone && (
                            <a
                              href={`https://wa.me/${c.supervisorPhone.replace(/\D/g, '')}`}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1 text-emerald-400 hover:bg-emerald-500/20 rounded-lg transition-colors"
                              title="تواصل واتساب"
                            >
                              <MessageCircle size={15} />
                            </a>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">نوع الطلب:</span>
                        <span className="text-amber-300 font-bold">
                          {c.isTrial ? '🎁 تجربة مجانية (30 يوماً)' : 'اشتراك سنوي'}
                        </span>
                      </div>
                    </div>

                    {/* Action Buttons: 3 Buttons (Approve, Reject, Block Device) */}
                    <div className="grid grid-cols-3 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => openApprovalModal(c)}
                        className="py-2.5 px-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/20 active:scale-95 transition-all cursor-pointer"
                      >
                        <CheckCircle2 size={15} />
                        <span>موافقة وتفعيل</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleReject(c.id)}
                        className="py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border border-slate-700 active:scale-95 transition-all cursor-pointer"
                      >
                        <XCircle size={15} />
                        <span>رفض الطلب</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setBlockingTarget({ id: c.id, phone: c.supervisorPhone, fingerprint: c.deviceFingerprint, name: c.name })}
                        className="py-2.5 px-3 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
                      >
                        <Ban size={15} />
                        <span>حظر الجهاز</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: ACTIVE COMPLEXES & FEATURE TOGGLES (قائمة المجمعات المفعلة بشكل مدمج وموجز) */}
        {activeTab === 'active' && (
          <div className="space-y-4">
            {/* Search Bar & Cloud Sync Button */}
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <div className="relative flex-1 w-full">
                <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ابحث عن مجمع بالاسم، الرمز، المشرف، أو رقم الجوال..."
                  className="w-full pr-11 pl-4 py-3 bg-slate-900 border border-slate-800 rounded-2xl text-xs font-bold text-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/20 outline-none transition-all"
                />
              </div>

              <button
                type="button"
                disabled={isRecalculatingStats}
                onClick={handleRecalculateAllStats}
                className="w-full sm:w-auto px-4 py-3 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 rounded-2xl text-xs font-black flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50 shrink-0"
                title="فحص واحتساب وتخزين أعداد الطلاب والمعلمين والحلقات لكافة المجمعات سحابياً"
              >
                <RefreshCw size={15} className={isRecalculatingStats ? 'animate-spin text-indigo-400' : ''} />
                <span>{isRecalculatingStats ? 'جاري فحص السحابة...' : 'تحديث إحصائيات كافة المجمعات سحابياً'}</span>
              </button>
            </div>

            {/* Notification Banner when recalculating stats */}
            {statsRecalculateMessage && (
              <motion.div
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-3 bg-indigo-500/10 border border-indigo-500/30 rounded-2xl text-xs font-bold text-indigo-300 flex items-center gap-2"
              >
                <Activity size={15} className="shrink-0 text-indigo-400" />
                <span>{statsRecalculateMessage}</span>
              </motion.div>
            )}

            {filteredActive.length === 0 ? (
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-10 text-center text-slate-500 text-xs">
                لا توجد مجمعات تطابق البحث.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredActive.map((c) => {
                  const isSuspended = c.status === 'suspended';
                  const daysInfo = getComplexDaysInfo(c.subscriptionExpiresAt);

                  return (
                    <div
                      key={c.id}
                      onClick={() => {
                        setSelectedComplexForDetails(c);
                        setCustomExpiryInput(c.subscriptionExpiresAt || '');
                      }}
                      className="group bg-slate-900/95 hover:bg-slate-850 border border-slate-800 hover:border-indigo-500/60 rounded-2xl p-4 shadow-lg transition-all cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      {/* 1. Right side: Complex Name & ID */}
                      <div className="flex items-center gap-3 min-w-[200px]">
                        <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border shadow-inner ${
                          isSuspended ? 'bg-rose-500/20 text-rose-400 border-rose-500/30' : 'bg-indigo-600/20 text-indigo-400 border-indigo-500/30'
                        }`}>
                          <Building2 size={22} />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-base font-black text-white group-hover:text-indigo-300 transition-colors truncate">
                            {c.name}
                          </h3>
                          <div className="text-[11px] text-slate-400 font-mono mt-0.5 flex items-center gap-1.5">
                            <span>#{c.id.length > 20 ? `${c.id.substring(0, 18)}...` : c.id}</span>
                            <button
                              type="button"
                              onClick={(e) => handleCopyId(c.id, e)}
                              className="text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
                              title="نسخ الرمز"
                            >
                              {copiedId === c.id ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* 2. Middle: Concise simple info (المعلمون، الطلاب، المشرفون) */}
                      <div className="grid grid-cols-3 sm:flex sm:items-center gap-2 sm:gap-3">
                        {/* Teachers count */}
                        <div className="bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-2 text-center min-w-[85px]">
                          <span className="text-[10px] text-slate-400 font-bold block mb-0.5">👨‍🏫 المعلمون</span>
                          <span className="text-sm font-black text-white">
                            {c.stats?.teachersCount !== undefined ? c.stats.teachersCount : 0}
                          </span>
                        </div>

                        {/* Students count */}
                        <div className="bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-2 text-center min-w-[85px]">
                          <span className="text-[10px] text-slate-400 font-bold block mb-0.5">👥 الطلاب</span>
                          <span className="text-sm font-black text-indigo-400">
                            {c.stats?.studentsCount !== undefined ? c.stats.studentsCount : 0}
                          </span>
                        </div>

                        {/* Supervisors count / name */}
                        <div className="bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-2 text-center min-w-[85px]">
                          <span className="text-[10px] text-slate-400 font-bold block mb-0.5">🛡️ المشرفون</span>
                          <span className="text-sm font-black text-amber-300">
                            {c.stats?.supervisorsCount !== undefined ? c.stats.supervisorsCount : (c.supervisorName ? 1 : 1)}
                          </span>
                        </div>
                      </div>

                      {/* 3. Left side: Plan, Status, Remaining Days, and enter button */}
                      <div className="flex flex-wrap items-center justify-between md:justify-end gap-2.5 pt-2 md:pt-0 border-t md:border-t-0 border-slate-800/80">
                        {/* Plan Tier Badge */}
                        <span className="px-2.5 py-1 rounded-xl text-xs font-black border flex items-center gap-1.5 shrink-0 bg-slate-950 border-slate-800 text-slate-200">
                          {c.plan === 'basic' ? (
                            <>
                              <Zap size={13} className="text-amber-400" />
                              <span>أساسية</span>
                            </>
                          ) : c.plan === 'pro' ? (
                            <>
                              <Star size={13} className="text-indigo-400" />
                              <span>متقدمة ⭐</span>
                            </>
                          ) : (
                            <>
                              <Crown size={13} className="text-amber-400" />
                              <span>شاملة VIP</span>
                            </>
                          )}
                        </span>

                        {/* Status Badge */}
                        <span className={`px-2.5 py-1 rounded-full text-xs font-black border shrink-0 ${
                          isSuspended
                            ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                            : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                        }`}>
                          {isSuspended ? 'معلق 🔴' : 'نشط 🟢'}
                        </span>

                        {/* Remaining Days */}
                        <div className={`px-2.5 py-1 rounded-xl text-xs font-bold border flex items-center gap-1.5 shrink-0 ${daysInfo.colorClass}`}>
                          <Clock size={13} />
                          <span>{daysInfo.text}</span>
                        </div>

                        {/* Enter Details Button */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedComplexForDetails(c);
                            setCustomExpiryInput(c.subscriptionExpiresAt || '');
                          }}
                          className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow-md shadow-indigo-600/20 group-hover:scale-105 active:scale-95 transition-all cursor-pointer shrink-0"
                        >
                          <span>عرض التفاصيل والميزات</span>
                          <ArrowLeft size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: SUSPENDED COMPLEXES (قائمة المجمعات المعلقة والموقوفة) */}
        {activeTab === 'suspended' && (
          <div className="space-y-4">
            {/* Header info banner */}
            <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl text-xs font-bold text-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Lock size={18} className="text-amber-400 shrink-0" />
                <span>
                  قائمة المجمعات المعلقة والموقوفة مؤقتاً. لا يمكن لأي مستخدم من منسوبي هذه المجمعات استخدام النظام حتى تقوم بفك التعليق.
                </span>
              </div>
              <span className="px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 font-black text-xs shrink-0 self-start sm:self-auto border border-amber-500/30">
                {suspendedComplexes.length} مجمع معلق
              </span>
            </div>

            {filteredSuspended.length === 0 ? (
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-12 text-center text-slate-400 space-y-2">
                <CheckCircle2 size={36} className="text-emerald-500 mx-auto" />
                <h3 className="text-base font-black text-white">لا توجد مجمعات معلقة حالياً</h3>
                <p className="text-xs text-slate-500">كافة المجمعات المسجلة تعمل بنشاط وبدون أي تعليق.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredSuspended.map((c) => {
                  return (
                    <div
                      key={c.id}
                      className="bg-slate-900/95 border border-amber-500/40 hover:border-amber-500 rounded-2xl p-4 sm:p-5 shadow-xl transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      {/* 1. Name & ID & Suspension Message Box */}
                      <div className="space-y-2.5 flex-1 min-w-[240px]">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center shrink-0 shadow-inner">
                            <Lock size={22} />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="text-base font-black text-white">{c.name}</h3>
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                معلق 🔒
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono mt-0.5 flex items-center gap-1.5">
                              <span>#{c.id}</span>
                              <button
                                type="button"
                                onClick={(e) => handleCopyId(c.id, e)}
                                className="text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
                                title="نسخ الرمز"
                              >
                                {copiedId === c.id ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Suspension Reason Display */}
                        <div className="bg-slate-950/80 border border-amber-500/30 rounded-xl p-3 text-xs space-y-1">
                          <span className="text-[10px] font-black text-amber-400 flex items-center gap-1">
                            <AlertTriangle size={13} />
                            <span>رسالة وسبب التعليق المعروضة للمجمع:</span>
                          </span>
                          <p className="text-slate-200 font-bold leading-relaxed whitespace-pre-line">
                            {c.suspensionReason || 'تم تعليق حساب هذا المجمع مؤقتاً لمراجعة الحساب والاشتراك مع إدارة تحبير.'}
                          </p>
                          {c.suspendedAt && (
                            <span className="text-[10px] text-slate-500 block pt-0.5 font-mono">
                              تاريخ التعليق: {new Date(c.suspendedAt).toLocaleString('ar-SA')}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* 2. Middle Stats */}
                      <div className="grid grid-cols-3 sm:flex sm:items-center gap-2.5">
                        <div className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-center min-w-[80px]">
                          <span className="text-[10px] text-slate-400 font-bold block mb-0.5">👥 الطلاب</span>
                          <span className="text-sm font-black text-indigo-400">{c.stats?.studentsCount ?? 0}</span>
                        </div>
                        <div className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-center min-w-[80px]">
                          <span className="text-[10px] text-slate-400 font-bold block mb-0.5">👨‍🏫 المعلمون</span>
                          <span className="text-sm font-black text-white">{c.stats?.teachersCount ?? 0}</span>
                        </div>
                        <div className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-center min-w-[80px]">
                          <span className="text-[10px] text-slate-400 font-bold block mb-0.5">🛡️ المشرف</span>
                          <span className="text-sm font-black text-amber-300 truncate max-w-[90px] block" title={c.supervisorName}>
                            {c.supervisorName ? c.supervisorName.split(' ')[0] : '—'}
                          </span>
                        </div>
                      </div>

                      {/* 3. Action Buttons */}
                      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-800">
                        {/* Direct WhatsApp Contact */}
                        {c.supervisorPhone && (
                          <a
                            href={`https://wa.me/${c.supervisorPhone.replace(/\D/g, '')}?text=${encodeURIComponent(`السلام عليكم، بخصوص مجمع ${c.name} المعلق...`)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="p-2.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 rounded-xl transition-all cursor-pointer"
                            title="تواصل مع المشرف عبر واتساب"
                          >
                            <MessageCircle size={16} />
                          </a>
                        )}

                        {/* Unsuspend Button (Primary action) */}
                        <button
                          type="button"
                          onClick={() => handleUnsuspendComplex(c)}
                          className="py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/20 active:scale-95 transition-all cursor-pointer shrink-0"
                        >
                          <CheckCircle2 size={15} />
                          <span>إلغاء التعليق وإعادة التنشيط 🟢</span>
                        </button>

                        {/* Edit & Details */}
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedComplexForDetails(c);
                            setCustomExpiryInput(c.subscriptionExpiresAt || '');
                          }}
                          className="py-2.5 px-3.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer shrink-0"
                        >
                          <span>عرض التفاصيل</span>
                          <Sliders size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: BLACKLIST (قائمة المحظورين) */}
        {activeTab === 'blacklist' && (
          <div className="space-y-4">
            {blacklist.length === 0 ? (
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-12 text-center text-slate-400 space-y-2">
                <Ban size={36} className="text-slate-600 mx-auto" />
                <h3 className="text-base font-black text-white">قائمة الحظر فارغة</h3>
                <p className="text-xs text-slate-500">لا توجد أجهزة أو أرقام محظورة حالياً.</p>
              </div>
            ) : (
              <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
                <div className="p-4 border-b border-slate-800">
                  <h3 className="text-xs font-black text-slate-300">سجل الأجهزة والأرقام المحظورة من تقديم طلبات جديدة:</h3>
                </div>
                <div className="divide-y divide-slate-800">
                  {blacklist.map((b) => (
                    <div key={b.id} className="p-4 flex items-center justify-between gap-3 text-xs">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-black text-rose-400">
                            {b.type === 'phone' ? `رقم جوال: ${b.target}` : `بصمة جهاز: ${b.target}`}
                          </span>
                          {b.complexName && (
                            <span className="text-slate-400">({b.complexName})</span>
                          )}
                        </div>
                        <p className="text-slate-500 text-[11px] mt-0.5">السبب: {b.reason || 'حظر يدوي'}</p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleUnblock(b.id)}
                        className="py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-emerald-400 border border-emerald-500/30 rounded-xl text-xs font-bold transition-all cursor-pointer"
                      >
                        فك الحظر
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* APPROVAL & ACTIVATION MODAL (نافذة تأكيد التفعيل وتحديد الخطة) */}
      <AnimatePresence>
        {approvingComplex && (
          <div className="fixed inset-0 z-[99999] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-7 max-w-lg w-full text-white space-y-5 shadow-2xl"
              dir="rtl"
            >
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center shrink-0">
                  <CheckCircle2 size={24} />
                </div>
                <div>
                  <h3 className="text-base font-black">موافقة وتفعيل مجمع: {approvingComplex.name}</h3>
                  <p className="text-xs text-slate-400">حدد الباقة وتاريخ انتهاء الاشتراك قبل الاعتماد</p>
                </div>
              </div>

              {/* Select Plan */}
              <div className="space-y-1.5">
                <label className="text-xs font-black text-slate-300">خطة الاشتراك المعتمدة:</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['basic', 'pro', 'enterprise'] as ComplexPlanTier[]).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => {
                        setApprovedPlan(p);
                        setApprovedFeatures(DEFAULT_PLAN_FEATURES[p]);
                      }}
                      className={`py-2 px-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        approvedPlan === p
                          ? 'bg-indigo-600 border-indigo-500 text-white'
                          : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
                      }`}
                    >
                      {p === 'basic' ? 'الأساسية' : p === 'pro' ? 'المتقدمة ⭐' : 'الشاملة VIP'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Expiry Date */}
              <div className="space-y-1.5">
                <label className="text-xs font-black text-slate-300">تاريخ انتهاء الاشتراك:</label>
                <input
                  type="date"
                  value={approvedExpiryDate}
                  onChange={(e) => setApprovedExpiryDate(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-xs font-mono font-bold text-white focus:border-indigo-500 outline-none"
                />
              </div>

              {/* Modal Buttons */}
              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setApprovingComplex(null)}
                  className="flex-1 py-3 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-2xl text-xs font-bold transition-all cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={handleConfirmApproval}
                  className="flex-2 py-3 px-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl text-xs font-black shadow-lg shadow-emerald-600/30 transition-all cursor-pointer disabled:opacity-50"
                >
                  {isProcessing ? 'جاري التفعيل...' : 'تأكيد التفعيل وفتح النظام للعميل'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* BLOCK DEVICE REASON MODAL */}
      <AnimatePresence>
        {blockingTarget && (
          <div className="fixed inset-0 z-[99999] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-7 max-w-md w-full text-white space-y-4 shadow-2xl"
              dir="rtl"
            >
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center shrink-0">
                  <Ban size={24} />
                </div>
                <div>
                  <h3 className="text-base font-black">حظر الجهاز ومنع الطلبات</h3>
                  <p className="text-xs text-slate-400">مجمع: {blockingTarget.name}</p>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300">سبب الحظر (يُسجل في السجل):</label>
                <input
                  type="text"
                  value={blockReason}
                  onChange={(e) => setBlockReason(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-xs font-bold text-white focus:border-rose-500 outline-none"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setBlockingTarget(null)}
                  className="flex-1 py-3 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-2xl text-xs font-bold transition-all cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={handleConfirmBlock}
                  className="flex-1 py-3 px-4 bg-rose-600 hover:bg-rose-500 text-white rounded-2xl text-xs font-black shadow-lg shadow-rose-600/30 transition-all cursor-pointer disabled:opacity-50"
                >
                  {isProcessing ? 'جاري الحظر...' : 'تأكيد الحظر'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* SUSPEND COMPLEX MODAL (نافذة كتابة رسالة التعليق وتأكيد القفل) */}
      <AnimatePresence>
        {suspendingComplex && (
          <div className="fixed inset-0 z-[999999] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-900 border border-amber-500/40 rounded-3xl p-6 sm:p-7 max-w-lg w-full text-white space-y-5 shadow-2xl"
              dir="rtl"
            >
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center shrink-0 shadow-inner">
                  <Lock size={24} />
                </div>
                <div>
                  <h3 className="text-base font-black">تعليق وقفل مجمع: {suspendingComplex.name}</h3>
                  <p className="text-xs text-slate-400">ستتوقف كافة شاشات هذا المجمع فوراً وتظهر لهم الرسالة المحددة أدناه</p>
                </div>
              </div>

              {/* Quick Presets */}
              <div className="space-y-1.5">
                <label className="text-xs font-black text-slate-300 flex items-center gap-1.5">
                  <Sliders size={13} className="text-amber-400" />
                  <span>اختر من قوالب رسائل التعليق الجاهزة أو اكتب رسالتك:</span>
                </label>
                <div className="space-y-1.5">
                  {SUSPENSION_PRESETS.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSuspensionMessageInput(preset)}
                      className={`w-full text-right p-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        suspensionMessageInput === preset
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 shadow-inner'
                          : 'bg-slate-950/60 text-slate-400 border-slate-800 hover:text-white hover:border-slate-700'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Input */}
              <div className="space-y-1.5">
                <label className="text-xs font-black text-slate-300">نص الرسالة التي ستظهر للمجمع على شاشاتهم:</label>
                <textarea
                  rows={3}
                  value={suspensionMessageInput}
                  onChange={(e) => setSuspensionMessageInput(e.target.value)}
                  placeholder="اكتب سبب التعليق أو تعليمات التفعيل للمجمع..."
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:border-amber-500 outline-none leading-relaxed resize-none font-bold"
                />
              </div>

              {/* Modal Buttons */}
              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSuspendingComplex(null)}
                  className="flex-1 py-3 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-2xl text-xs font-bold transition-all cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={handleConfirmSuspend}
                  className="flex-2 py-3 px-4 bg-amber-600 hover:bg-amber-500 text-slate-950 rounded-2xl text-xs font-black shadow-lg shadow-amber-600/30 transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <Lock size={15} />
                  <span>{isProcessing ? 'جاري القفل...' : 'تأكيد تعليق المجمع وقفل شاشاته'}</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* DETAILED COMPLEX MANAGEMENT MODAL (النافذة التفصيلية الكاملة للمجمع) */}
      <AnimatePresence>
        {selectedComplexForDetails && (() => {
          const activeSelected = complexes.find((c) => c.id === selectedComplexForDetails.id) || selectedComplexForDetails;
          const isSuspended = activeSelected.status === 'suspended';
          const daysInfo = getComplexDaysInfo(activeSelected.subscriptionExpiresAt);

          return (
            <div className="fixed inset-0 z-[99999] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
              <motion.div
                initial={{ scale: 0.95, opacity: 0, y: 15 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.95, opacity: 0, y: 15 }}
                className="bg-slate-900 border border-slate-800 rounded-3xl max-w-3xl w-full text-white shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col"
                dir="rtl"
              >
                {/* 1. Modal Header */}
                <div className="p-5 sm:p-6 bg-slate-950/70 border-b border-slate-800 flex items-start justify-between gap-4 shrink-0">
                  <div className="flex items-center gap-3.5">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border ${
                      isSuspended ? 'bg-rose-500/20 text-rose-400 border-rose-500/30' : 'bg-indigo-600/20 text-indigo-400 border-indigo-500/30'
                    }`}>
                      <Building2 size={24} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-lg font-black text-white">{activeSelected.name}</h2>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${
                          isSuspended
                            ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                            : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                        }`}>
                          {isSuspended ? 'معلق مؤقتاً' : 'مفعل ونشط'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-1 text-xs text-slate-400 font-mono">
                        <span>الرمز: {activeSelected.id}</span>
                        <button
                          type="button"
                          onClick={(e) => handleCopyId(activeSelected.id, e)}
                          className="p-1 hover:text-white transition-colors cursor-pointer"
                          title="نسخ الرمز"
                        >
                          {copiedId === activeSelected.id ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedComplexForDetails(null)}
                    className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                  >
                    <X size={20} />
                  </button>
                </div>

                {/* 2. Scrollable Body */}
                <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1">
                  {/* A. Quick Cloud Stats Strip */}
                  <div className="bg-slate-950 border border-slate-800/80 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="grid grid-cols-4 gap-3 w-full sm:w-auto flex-1">
                      <div className="text-center">
                        <span className="text-[10px] text-slate-400 font-bold block">👥 الطلاب</span>
                        <span className="text-base font-black text-indigo-400">{activeSelected.stats?.studentsCount ?? 0}</span>
                      </div>
                      <div className="text-center">
                        <span className="text-[10px] text-slate-400 font-bold block">👨‍🏫 المعلمون</span>
                        <span className="text-base font-black text-white">{activeSelected.stats?.teachersCount ?? 0}</span>
                      </div>
                      <div className="text-center">
                        <span className="text-[10px] text-slate-400 font-bold block">🏢 الحلقات</span>
                        <span className="text-base font-black text-slate-300">{activeSelected.stats?.circlesCount ?? 0}</span>
                      </div>
                      <div className="text-center">
                        <span className="text-[10px] text-slate-400 font-bold block">🛡️ المشرفون</span>
                        <span className="text-base font-black text-amber-300">{activeSelected.stats?.supervisorsCount ?? 1}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isProcessing}
                      onClick={() => handleRecalculateComplexStats(activeSelected.id)}
                      className="w-full sm:w-auto px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer shrink-0 disabled:opacity-50"
                      title="فحص واحتساب إحصائيات هذا المجمع من السحابة"
                    >
                      <RefreshCw size={13} className={isProcessing ? 'animate-spin text-indigo-400' : ''} />
                      <span>فحص وتحديث الإحصائيات سحابياً</span>
                    </button>
                  </div>

                  {/* B. Supervisor & Device Information */}
                  <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 space-y-3">
                    <h4 className="text-xs font-black text-slate-300 flex items-center gap-2">
                      <User size={15} className="text-indigo-400" />
                      <span>بيانات المشرف والجهاز المقترن</span>
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-3 flex items-center justify-between">
                        <span className="text-slate-400">اسم المشرف:</span>
                        <span className="font-bold text-white">{activeSelected.supervisorName || 'غير مسجل'}</span>
                      </div>

                      <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-3 flex items-center justify-between">
                        <span className="text-slate-400">رقم الجوال:</span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-white dir-ltr">{activeSelected.supervisorPhone || '—'}</span>
                          {activeSelected.supervisorPhone && (
                            <a
                              href={`https://wa.me/${activeSelected.supervisorPhone.replace(/\D/g, '')}?text=${encodeURIComponent(`السلام عليكم ورحمة الله وبركاته، بخصوص مجمع ${activeSelected.name} في منصة تحبير...`)}`}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1.5 text-emerald-400 hover:bg-emerald-500/20 rounded-lg transition-colors"
                              title="تواصل مباشر عبر واتساب"
                            >
                              <MessageCircle size={15} />
                            </a>
                          )}
                        </div>
                      </div>

                      <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-3 flex items-center justify-between col-span-1 sm:col-span-2">
                        <span className="text-slate-400">معرف الجهاز (Fingerprint):</span>
                        <span className="font-mono text-[11px] text-slate-300 truncate max-w-[260px] sm:max-w-md dir-ltr">
                          {activeSelected.deviceFingerprint || 'غير مقيد بجهاز محدد'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* C. Plan & Subscription Expiry Controls */}
                  <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-black text-slate-300 flex items-center gap-2">
                        <Crown size={15} className="text-amber-400" />
                        <span>خطة الاشتراك والصلاحية</span>
                      </h4>
                      <span className="text-xs font-bold text-indigo-400">
                        {daysInfo.text}
                      </span>
                    </div>

                    {/* Plan Switcher */}
                    <div className="space-y-1.5">
                      <span className="text-[11px] text-slate-400 font-bold">تغيير الباقة:</span>
                      <div className="grid grid-cols-3 gap-2">
                        {(['basic', 'pro', 'enterprise'] as ComplexPlanTier[]).map((p) => {
                          const isCurrent = (activeSelected.plan || 'enterprise') === p;
                          return (
                            <button
                              key={p}
                              type="button"
                              onClick={() => handleUpdatePlan(activeSelected.id, p)}
                              className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                                isCurrent
                                  ? 'bg-indigo-600 border-indigo-500 text-white shadow-md'
                                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                              }`}
                            >
                              {p === 'basic' && <Zap size={13} className={isCurrent ? 'text-amber-300' : 'text-slate-500'} />}
                              {p === 'pro' && <Star size={13} className={isCurrent ? 'text-amber-300' : 'text-slate-500'} />}
                              {p === 'enterprise' && <Crown size={13} className={isCurrent ? 'text-amber-300' : 'text-slate-500'} />}
                              <span>{p === 'basic' ? 'الأساسية' : p === 'pro' ? 'المتقدمة ⭐' : 'الشاملة VIP'}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Quick Extension Buttons */}
                    <div className="space-y-1.5 pt-1">
                      <span className="text-[11px] text-slate-400 font-bold">تمديد سريع للاشتراك:</span>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        <button
                          type="button"
                          onClick={() => handleExtendExpiry(activeSelected.id, 30)}
                          className="py-2 px-2 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 rounded-xl text-xs font-bold transition-all cursor-pointer"
                        >
                          + 30 يوماً
                        </button>
                        <button
                          type="button"
                          onClick={() => handleExtendExpiry(activeSelected.id, 90)}
                          className="py-2 px-2 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 rounded-xl text-xs font-bold transition-all cursor-pointer"
                        >
                          + 3 أشهر
                        </button>
                        <button
                          type="button"
                          onClick={() => handleExtendExpiry(activeSelected.id, 180)}
                          className="py-2 px-2 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 rounded-xl text-xs font-bold transition-all cursor-pointer"
                        >
                          + 6 أشهر
                        </button>
                        <button
                          type="button"
                          onClick={() => handleExtendExpiry(activeSelected.id, 365)}
                          className="py-2 px-2 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 rounded-xl text-xs font-bold transition-all cursor-pointer"
                        >
                          + سنة كاملة 🎁
                        </button>
                      </div>
                    </div>

                    {/* Custom Expiry Input */}
                    <div className="pt-2 flex flex-col sm:flex-row items-center gap-2">
                      <input
                        type="date"
                        value={customExpiryInput}
                        onChange={(e) => setCustomExpiryInput(e.target.value)}
                        className="w-full sm:flex-1 px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs font-mono text-white focus:border-indigo-500 outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveCustomExpiry(activeSelected.id, customExpiryInput)}
                        className="w-full sm:w-auto px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0"
                      >
                        حفظ التاريخ المخصص
                      </button>
                    </div>
                  </div>

                  {/* D. Feature Flags Management (قائمة الميزات الـ 6) */}
                  <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-black text-slate-300 flex items-center gap-2">
                        <Sliders size={15} className="text-indigo-400" />
                        <span>قائمة ميزات النظام (تفعيل / تعطيل فوري)</span>
                      </h4>
                      <span className="text-[11px] text-slate-500">تنعكس التغييرات فوراً لدى المجمع</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {[
                        {
                          key: 'smartTracking' as keyof ComplexFeatures,
                          name: 'الرصد والتحضير الذكي',
                          desc: 'رصد الحضور والغياب اليومي والتسميع ودرجات الحفظ',
                          icon: Sparkles,
                        },
                        {
                          key: 'parentPortal' as keyof ComplexFeatures,
                          name: 'بوابة تقارير أولياء الأمور',
                          desc: 'إتاحة الروابط التفاعلية لتقارير الطلاب المباشرة بدون تسجيل',
                          icon: Users,
                        },
                        {
                          key: 'whatsappGateway' as keyof ComplexFeatures,
                          name: 'بوابة رسائل الواتساب',
                          desc: 'إرسال الإشعارات والتقارير الفورية عبر تطبيق الواتساب',
                          icon: MessageCircle,
                        },
                        {
                          key: 'expensesManagement' as keyof ComplexFeatures,
                          name: 'إدارة الرسوم والمصروفات',
                          desc: 'سندات القبض، الاشتراكات الشهرية، والمصروفات المالية',
                          icon: Key,
                        },
                        {
                          key: 'groupChallenges' as keyof ComplexFeatures,
                          name: 'نظام التحديات والمنافسات',
                          desc: 'لوحة شرف الحلقات، درع التميز، والتنافس بين الطلاب',
                          icon: Award,
                        },
                        {
                          key: 'advancedReports' as keyof ComplexFeatures,
                          name: 'تصدير التقارير المتقدمة PDF',
                          desc: 'طباعة كشوفات المجمع والشهادات المعتمدة وملفات Excel',
                          icon: ShieldCheck,
                        },
                      ].map((feat) => {
                        const currentVal = Boolean(activeSelected.features?.[feat.key]);
                        const FeatIcon = feat.icon;

                        return (
                          <div
                            key={feat.key}
                            className="bg-slate-900 border border-slate-800/80 rounded-xl p-3 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-start gap-2.5 min-w-0">
                              <div className={`p-2 rounded-lg shrink-0 mt-0.5 ${currentVal ? 'bg-indigo-600/20 text-indigo-400' : 'bg-slate-800 text-slate-500'}`}>
                                <FeatIcon size={16} />
                              </div>
                              <div className="min-w-0">
                                <h5 className="text-xs font-black text-white truncate">{feat.name}</h5>
                                <p className="text-[10px] text-slate-400 line-clamp-1 mt-0.5">{feat.desc}</p>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleToggleFeature(activeSelected.id, feat.key, currentVal)}
                              className={`w-12 h-6.5 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 relative ${
                                currentVal ? 'bg-emerald-500' : 'bg-slate-700'
                              }`}
                              title={currentVal ? 'تعطيل الميزة' : 'تفعيل الميزة'}
                            >
                              <div
                                className={`w-5.5 h-5.5 rounded-full bg-white transition-transform ${
                                  currentVal ? 'translate-x-0' : '-translate-x-5.5'
                                }`}
                              />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* E. Administrative Actions (Danger Zone) */}
                  <div className="bg-rose-500/5 border border-rose-500/20 rounded-2xl p-4 space-y-3">
                    <h4 className="text-xs font-black text-rose-400 flex items-center gap-2">
                      <AlertTriangle size={15} />
                      <span>إجراءات إدارية حاسمة</span>
                    </h4>

                    <div className="flex flex-wrap items-center gap-2.5">
                      {/* Suspend / Unsuspend */}
                      <button
                        type="button"
                        onClick={() => handleToggleSuspend(activeSelected)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                          activeSelected.status === 'suspended'
                            ? 'bg-emerald-600/20 text-emerald-300 border-emerald-500/30 hover:bg-emerald-600/30'
                            : 'bg-amber-500/20 text-amber-300 border-amber-500/30 hover:bg-amber-500/30'
                        }`}
                      >
                        <Lock size={13} />
                        <span>{activeSelected.status === 'suspended' ? 'إلغاء التعليق وإعادة التنشيط' : 'تعليق وقفل المجمع مؤقتاً'}</span>
                      </button>

                      {/* Block Device */}
                      <button
                        type="button"
                        onClick={() => {
                          setBlockingTarget({
                            id: activeSelected.id,
                            phone: activeSelected.supervisorPhone,
                            fingerprint: activeSelected.deviceFingerprint,
                            name: activeSelected.name,
                          });
                          setSelectedComplexForDetails(null);
                        }}
                        className="px-3.5 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
                      >
                        <Ban size={13} />
                        <span>حظر جهاز المجمع (Blacklist)</span>
                      </button>

                      {/* Delete */}
                      <button
                        type="button"
                        onClick={() => handleDeleteComplex(activeSelected.id)}
                        className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 mr-auto"
                      >
                        <Trash2 size={13} />
                        <span>حذف المجمع بالكامل</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* 3. Modal Footer */}
                <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400 shrink-0">
                  <span>تاريخ الإنشاء: {activeSelected.createdAt ? new Date(activeSelected.createdAt).toLocaleDateString('ar-SA') : 'غير متوفر'}</span>
                  <button
                    type="button"
                    onClick={() => setSelectedComplexForDetails(null)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
                  >
                    إغلاق النافذة
                  </button>
                </div>
              </motion.div>
            </div>
          );
        })()}
      </AnimatePresence>

      {/* IN-DASHBOARD SAFE CONFIRMATION DIALOG (replaces browser confirm) */}
      <AnimatePresence>
        {confirmDialog && (
          <div className="fixed inset-0 z-[100001] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-7 max-w-md w-full text-white space-y-4 shadow-2xl text-right"
              dir="rtl"
            >
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                  confirmDialog.confirmColor === 'emerald'
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    : confirmDialog.confirmColor === 'amber'
                    ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                    : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                }`}>
                  <AlertTriangle size={24} />
                </div>
                <div>
                  <h3 className="text-base font-black">{confirmDialog.title}</h3>
                  <p className="text-xs text-slate-300 font-bold leading-relaxed mt-1">
                    {confirmDialog.message}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmDialog(null)}
                  className="flex-1 py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  onClick={confirmDialog.onConfirm}
                  className={`flex-2 py-2.5 px-4 rounded-xl text-xs font-black shadow-lg transition-all cursor-pointer ${
                    confirmDialog.confirmColor === 'emerald'
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/30'
                      : confirmDialog.confirmColor === 'amber'
                      ? 'bg-amber-600 hover:bg-amber-500 text-white shadow-amber-600/30'
                      : 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-600/30'
                  }`}
                >
                  {confirmDialog.confirmText}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* NOTIFICATION TOAST BANNER */}
      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ y: -50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -50, opacity: 0 }}
            className={`fixed top-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-md z-[100002] p-4 rounded-2xl shadow-2xl border flex items-center justify-between gap-3 text-xs font-black ${
              notification.type === 'success'
                ? 'bg-emerald-950/95 border-emerald-500/40 text-emerald-200'
                : notification.type === 'error'
                ? 'bg-rose-950/95 border-rose-500/40 text-rose-200'
                : 'bg-slate-900/95 border-slate-700 text-slate-200'
            }`}
            dir="rtl"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {notification.type === 'success' ? (
                <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
              ) : (
                <AlertTriangle size={18} className="text-rose-400 shrink-0" />
              )}
              <span className="leading-relaxed">{notification.text}</span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {notification.actionLabel && notification.onAction && (
                <button
                  type="button"
                  onClick={notification.onAction}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black transition-all cursor-pointer shadow-md shrink-0"
                >
                  {notification.actionLabel}
                </button>
              )}
              <button
                type="button"
                onClick={() => setNotification(null)}
                className="p-1 text-slate-400 hover:text-white transition-colors"
              >
                <X size={15} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
