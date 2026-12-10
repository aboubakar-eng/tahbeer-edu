import { useState } from 'react';
import { pushToCloud, pullFromCloud } from '../../services/cloudSync';

export function useAppCloudSync(isArchiveMode = false) {
  const [syncSuccessMsg, setSyncSuccessMsg] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isPushing, setIsPushing] = useState(false);
  const [isPulling, setIsPulling] = useState(false);

  const handlePushToCloud = async () => {
    if (isArchiveMode || isPushing || isPulling) return;
    setIsPushing(true);
    setSyncSuccessMsg(null);
    setSyncError(null);
    try {
      await pushToCloud();
      setSyncSuccessMsg('تم الرفع للسحابة بنجاح! ☁️');
      setTimeout(() => setSyncSuccessMsg(null), 3000);
    } catch (err) {
      console.error(err);
      setSyncError('تعذر الرفع للسحابة. يرجى التحقق من الاتصال.');
      setTimeout(() => setSyncError(null), 5000);
    } finally {
      setIsPushing(false);
    }
  };

  const handlePullFromCloud = async () => {
    if (isArchiveMode || isPushing || isPulling) return;
    setIsPulling(true);
    setSyncSuccessMsg(null);
    try {
      const res = await pullFromCloud(false);
      const ignoredCount = res && typeof res === 'object' ? (res as any).ignoredPendingCount || 0 : 0;
      if (ignoredCount > 0) {
        setSyncSuccessMsg(
          `تم تحديث البيانات من السحابة بنجاح! 🔄 (تم حذف ${ignoredCount} سجل كان عليها تعديلات غير مرفوعة)`,
        );
      } else {
        setSyncSuccessMsg('تم تحديث البيانات من السحابة بنجاح! 🔄');
      }
      setTimeout(() => {
        window.location.reload();
      }, ignoredCount > 0 ? 2500 : 1000);
    } catch (err) {
      console.error(err);
      setSyncError('تعذر الجلب من السحابة. يرجى التحقق من الاتصال.');
      setTimeout(() => setSyncError(null), 5000);
    } finally {
      setIsPulling(false);
    }
  };

  const handlePushAndPullFromCloud = async () => {
    if (isArchiveMode || isPushing || isPulling) return;
    setIsPushing(true);
    setSyncSuccessMsg(null);
    setSyncError(null);
    try {
      await pushToCloud();
      setIsPushing(false);
      setIsPulling(true);
      const res = await pullFromCloud(false);
      const ignoredCount = res && typeof res === 'object' ? (res as any).ignoredPendingCount || 0 : 0;
      if (ignoredCount > 0) {
        setSyncSuccessMsg(
          `تم رفع التعديلات وجلب أحدث نسخة بنجاح! (تم حذف ${ignoredCount} سجل كان عليها تعديلات غير مرفوعة)`,
        );
      } else {
        setSyncSuccessMsg('تم رفع التعديلات وجلب أحدث نسخة بنجاح!');
      }
      setTimeout(() => {
        window.location.reload();
      }, ignoredCount > 0 ? 2500 : 1000);
    } catch (err) {
      console.error(err);
      setSyncError('تعذر عملية المزامنة من السحابة. يرجى التحقق من الاتصال.');
      setTimeout(() => setSyncError(null), 5000);
      setIsPushing(false);
      setIsPulling(false);
    }
  };

  return {
    syncSuccessMsg,
    syncError,
    isPushing,
    isPulling,
    handlePushToCloud,
    handlePullFromCloud,
    handlePushAndPullFromCloud,
  };
}
