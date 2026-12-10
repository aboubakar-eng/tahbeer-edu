import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, Trash2, Smartphone, CheckCircle, Clock, AlertCircle, RefreshCw } from 'lucide-react';
import { db } from '../firebase';
import { collection, addDoc, onSnapshot, query, where, deleteDoc, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { getComplexId } from '../utils/complexManager';

export interface WhatsAppConnection {
  id: string;
  name: string;
  sessionName: string;
  status: 'pending' | 'qr_ready' | 'connected' | 'disconnected' | 'error';
  qrCode?: string;
  complexId: string;
}

export function ConnectionManager() {
  const [connections, setConnections] = useState<WhatsAppConnection[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const currentComplexId = getComplexId() || 'default_complex';

  useEffect(() => {
    const q = query(
      collection(db, 'whatsapp_connections'),
      where('complexId', '==', currentComplexId)
    );
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data: WhatsAppConnection[] = [];
      snapshot.forEach(doc => {
        data.push({ id: doc.id, ...doc.data() } as WhatsAppConnection);
      });
      setConnections(data);
    });

    return () => unsubscribe();
  }, [currentComplexId]);

  const handleAddDevice = async () => {
    if (!newName.trim()) return;
    setIsAdding(true);
    try {
      const sessionName = `session_${Date.now()}`;
      await addDoc(collection(db, 'whatsapp_connections'), {
        complexId: currentComplexId,
        name: newName,
        sessionName,
        status: 'pending',
        createdAt: serverTimestamp()
      });
      setNewName('');
    } catch (error) {
      console.error("Error adding connection:", error);
      alert("حدث خطأ أثناء الإضافة.");
    } finally {
      setIsAdding(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'whatsapp_connections', id));
    } catch (error) {
      console.error("Error deleting:", error);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'connected':
        return <span className="flex items-center gap-1 text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md text-xs font-bold"><CheckCircle size={14} /> متصل وجاهز</span>;
      case 'qr_ready':
        return <span className="flex items-center gap-1 text-amber-600 bg-amber-50 px-2 py-1 rounded-md text-xs font-bold"><Smartphone size={14} /> بانتظار المسح</span>;
      case 'pending':
        return <span className="flex items-center gap-1 text-slate-500 bg-slate-50 px-2 py-1 rounded-md text-xs font-bold"><RefreshCw size={14} className="animate-spin" /> جاري التجهيز...</span>;
      case 'disconnected':
        return <span className="flex items-center gap-1 text-rose-600 bg-rose-50 px-2 py-1 rounded-md text-xs font-bold"><AlertCircle size={14} /> مفصول</span>;
      default:
        return <span className="flex items-center gap-1 text-slate-500 bg-slate-50 px-2 py-1 rounded-md text-xs font-bold"><Clock size={14} /> غير معروف</span>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-indigo-50 to-white border border-indigo-100 p-5 rounded-2xl">
        <h3 className="text-lg font-black text-slate-800 mb-1">إدارة أجهزة الإرسال 📱</h3>
        <p className="text-xs text-slate-500 font-medium">
          قم بربط أجهزة الواتساب الخاصة بك هنا. يمكنك ربط أكثر من جهاز لتوزيع حمل إرسال الرسائل التلقائي وتقليل نسبة الحظر (Load Balancing).
        </p>

        <div className="mt-5 flex gap-2">
          <input 
            type="text" 
            placeholder="مثال: جوال شؤون الطلاب، جوال الإدارة 1..." 
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="flex-1 bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-indigo-500 transition-colors"
          />
          <button 
            onClick={handleAddDevice}
            disabled={!newName.trim() || isAdding}
            className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-5 py-2.5 rounded-xl text-sm font-bold transition-colors flex items-center gap-2"
          >
            {isAdding ? <RefreshCw size={18} className="animate-spin" /> : <Plus size={18} />}
            إضافة جهاز جديد
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {connections.map(conn => (
          <motion.div 
            key={conn.id}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm relative overflow-hidden flex flex-col"
          >
            <div className="flex justify-between items-start mb-4">
              <div>
                <h4 className="font-extrabold text-slate-800">{conn.name}</h4>
                <p className="text-[10px] text-slate-400 font-mono mt-0.5">{conn.sessionName}</p>
              </div>
              <button 
                onClick={() => handleDelete(conn.id)}
                className="text-slate-400 hover:text-rose-500 transition-colors bg-slate-50 hover:bg-rose-50 p-2 rounded-lg"
              >
                <Trash2 size={16} />
              </button>
            </div>

            <div className="mb-4">
              {getStatusBadge(conn.status)}
            </div>

            <div className="flex-1 flex flex-col items-center justify-center bg-slate-50/50 rounded-xl border border-slate-100 p-4 min-h-[200px]">
              {conn.status === 'pending' && (
                <div className="text-center text-slate-400 flex flex-col items-center gap-2">
                  <RefreshCw size={32} className="animate-spin text-indigo-300" />
                  <p className="text-xs font-bold">جاري تجهيز الباركود عبر الخادم المحلي...</p>
                </div>
              )}

              {conn.status === 'qr_ready' && conn.qrCode && (
                <div className="flex flex-col items-center gap-3">
                  <img src={conn.qrCode} alt="QR Code" className="w-48 h-48 rounded-xl shadow-sm border-2 border-white" />
                  <p className="text-[11px] font-bold text-amber-600 bg-amber-50 px-3 py-1 rounded-full text-center">
                    افتح الواتساب بجوالك &gt; الأجهزة المرتبطة &gt; مسح الباركود
                  </p>
                </div>
              )}

              {conn.status === 'connected' && (
                <div className="text-center text-emerald-500 flex flex-col items-center gap-2">
                  <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center">
                    <CheckCircle size={32} className="text-emerald-600" />
                  </div>
                  <p className="text-sm font-black text-slate-700 mt-2">الجهاز متصل وجاهز للإرسال!</p>
                </div>
              )}

              {conn.status === 'disconnected' && (
                <div className="text-center text-rose-500 flex flex-col items-center gap-2">
                  <div className="w-16 h-16 bg-rose-100 rounded-full flex items-center justify-center">
                    <AlertCircle size={32} className="text-rose-600" />
                  </div>
                  <p className="text-sm font-black text-slate-700 mt-2">تم فصل الجهاز من الجوال</p>
                  <button 
                    onClick={async () => {
                      await updateDoc(doc(db, 'whatsapp_connections', conn.id), { status: 'pending' });
                    }}
                    className="text-xs font-bold bg-rose-50 text-rose-600 px-4 py-1.5 rounded-lg hover:bg-rose-100 mt-1"
                  >
                    إعادة طلب الربط
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        ))}

        {connections.length === 0 && (
          <div className="col-span-full py-12 text-center border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50 flex flex-col items-center justify-center">
            <Smartphone size={40} className="text-slate-300 mb-3" />
            <h4 className="text-slate-500 font-bold mb-1">لا يوجد أجهزة مرتبطة حالياً</h4>
            <p className="text-xs text-slate-400 max-w-sm">قم بإضافة جهاز جديد من الشريط العلوي ليظهر لك الباركود وتقوم بربطه.</p>
          </div>
        )}
      </div>
    </div>
  );
}
