import { ConnectionManager } from './ConnectionManager';
import { collection, query, where, onSnapshot, serverTimestamp, doc, setDoc, getDoc, writeBatch } from 'firebase/firestore';
import { db } from '../firebase';
import { getComplexId, isComplexActive } from '../utils/complexManager';
import { formatWhatsAppLink } from '../utils/phone';
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  QrCode, 
  CheckCircle, 
  CheckCircle2,
  XCircle, 
  RefreshCw, 
  MessageSquare, 
  Users, 
  Calendar, 
  Clock, 
  FileText,
  BookOpen,
  Settings as SettingsIcon,
  Send,
  Loader2,
  Trash2,
  AlertCircle,
  Hash,
  Filter,
  Check,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  Smartphone } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { io, Socket } from 'socket.io-client';
import { Student, Teacher, Circle, AttendanceRecord, TrackDefinition } from '../types';
import { apiFetch } from '../utils/api';
import { getHijriParts, getSchoolWeeksInMonth, getCurrentAcademicWeek } from "../core/engines/calendar";
import { DigitalReports } from '../features/reports';
import { SendingMonitor } from './sending-monitor/SendingMonitor';
import { PortableSenderModal } from '../features/communication/PortableSenderModal';
import { useCircleSettings } from '../context/CircleSettingsContext';
import {
  analyzeStudentMissedRecitationForDate,
  DEFAULT_MISSED_RECITATION_TEMPLATE,
  formatMissedRecitationMessage,
  type MissedTrackKey,
  type StudentMissedRecitationAnalysis,
} from '../features/communication/missedRecitationHelper';


interface CommunicationCenterProps {
  students: Student[];
  allStudents?: Student[];
  teachers: Teacher[];
  circles: Circle[];
  attendanceRecords: AttendanceRecord[];
  archives?: any[];
  onUpdateTeacher: (teacher: Teacher) => void;
  initialTab?: 'instances' | 'absences' | 'reports' | 'digital_reports' | 'schedules' | 'queue' | 'settings' | 'logs';
  setInitialTab?: (tab: 'instances' | 'absences' | 'reports' | 'digital_reports' | 'schedules' | 'queue' | 'settings' | 'logs') => void;
  initialTeacherId?: string;
  setInitialTeacherId?: (id: string) => void;
  initialCircleId?: string;
  setInitialCircleId?: (id: string) => void;
  initialSelectedStudentIds?: string[];
  setInitialSelectedStudentIds?: (ids: string[]) => void;
  activeUserRole?: 'teacher' | 'supervisor';
  activeUserTeacherId?: string;
  activeTrackingYear?: number;
  activeTrackingMonth?: number;
  calculateStudentStats: (student: Student, period: "daily" | "week" | "month" | "year", options?: { year?: number; month?: number; week?: number; date?: string }) => any;
  manualTrackingEnabled?: boolean;
}

interface WhatsAppStatus {
  status: string;
  qr?: string;
  message?: string;
  account?: {
    pushname: string;
    number: string;
  };
}

interface QueueItem {
  id: string;
  phone: string;
  message: string;
  recipientName: string;
  type: string;
  status: 'pending' | 'sending' | 'sent' | 'failed';
  error?: string;
}

export default function CommunicationCenter({
  students,
  allStudents = [],
  teachers, 
  circles, 
  attendanceRecords,
  archives, 
  onUpdateTeacher,
  initialTab,
  setInitialTab,
  initialTeacherId,
  setInitialTeacherId,
  initialCircleId,
  setInitialCircleId,
  initialSelectedStudentIds,
  setInitialSelectedStudentIds,
  activeUserRole,
  activeUserTeacherId,
  activeTrackingYear,
  activeTrackingMonth,
  calculateStudentStats,
  manualTrackingEnabled
}: CommunicationCenterProps) {
  const { settings: globalCircleSettings, getCircleTracks } = useCircleSettings();
  const defaultTab = 'absences';
  const [activeTab, setActiveTabInternal] = useState<'instances' | 'absences' | 'reports' | 'digital_reports' | 'schedules' | 'queue' | 'settings' | 'logs'>(
    (initialTab as any) || defaultTab
  );
  const [instances, setInstances] = useState<Record<string, WhatsAppStatus>>(() => {
    try {
      const saved = sessionStorage.getItem('sms_whatsapp_instances');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
  });
  const [resetConfirmTarget, setResetConfirmTarget] = useState<string | null>(null);
  const [isResettingAll, setIsResettingAll] = useState(false);
  const [showResetAllConfirm, setShowResetAllConfirm] = useState(false);
  
  const defaultSender = activeUserRole === 'teacher' ? (activeUserTeacherId || 'admin_instance') : 'admin_instance';
  const [selectedTeacherId, setSelectedTeacherIdInternal] = useState<string>(
    initialTeacherId || defaultSender
  );

  const tabsContainerRef = useRef<HTMLDivElement | null>(null);
  const tabButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const setActiveTab = (tab: any) => {
    setActiveTabInternal(tab);
    if (setInitialTab) setInitialTab(tab);
  };

  useEffect(() => {
    const activeBtn = tabButtonRefs.current[activeTab];
    if (activeBtn && typeof activeBtn.scrollIntoView === 'function') {
      activeBtn.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [activeTab]);

  const setSelectedTeacherId = (id: string) => {
    if (activeUserRole === 'teacher') return; // Cannot change sender if teacher
    setSelectedTeacherIdInternal(id);
    if (setInitialTeacherId) setInitialTeacherId(id);
  };

  useEffect(() => {
    if (initialTab) {
      setActiveTabInternal(initialTab as any);
    }
  }, [initialTab]);

  useEffect(() => {
    if (activeUserRole === 'teacher') {
      setSelectedTeacherIdInternal(activeUserTeacherId || 'admin_instance');
    } else if (initialTeacherId) {
      setSelectedTeacherIdInternal(initialTeacherId);
    }
  }, [initialTeacherId, activeUserRole, activeUserTeacherId]);

  useEffect(() => {
    return () => {
      if (setInitialSelectedStudentIds) setInitialSelectedStudentIds([]);
      if (setInitialCircleId) setInitialCircleId('all');
    };
  }, []);

  const [queues, setQueues] = useState<Record<string, QueueItem[]>>({});
  const [allHistory, setAllHistory] = useState<QueueItem[]>([]);
  const [socket, setSocket] = useState<Socket | null>(null);
  
  const [pairingMethod, setPairingMethod] = useState<Record<string, 'qr' | 'code'>>(() => {
    try {
      const saved = sessionStorage.getItem('sms_pairing_method');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
  });
  const [pairingPhone, setPairingPhone] = useState<Record<string, string>>(() => {
    try {
      const saved = sessionStorage.getItem('sms_pairing_phone');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
  });
  const [pairingCodeResponse, setPairingCodeResponse] = useState<Record<string, string>>(() => {
    try {
      const saved = sessionStorage.getItem('sms_pairing_code_response');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
  });

  useEffect(() => {
    try {
      sessionStorage.setItem('sms_whatsapp_instances', JSON.stringify(instances));
    } catch (e) {}
  }, [instances]);

  useEffect(() => {
    try {
      sessionStorage.setItem('sms_pairing_method', JSON.stringify(pairingMethod));
    } catch (e) {}
  }, [pairingMethod]);

  useEffect(() => {
    try {
      sessionStorage.setItem('sms_pairing_phone', JSON.stringify(pairingPhone));
    } catch (e) {}
  }, [pairingPhone]);

  useEffect(() => {
    try {
      sessionStorage.setItem('sms_pairing_code_response', JSON.stringify(pairingCodeResponse));
    } catch (e) {}
  }, [pairingCodeResponse]);


  const [settings, setSettings] = useState({
    minDelay: 20000,
    maxDelay: 40000,
    adminPhone: '',
    templates: {
      digitalReportLink: 'السلام عليكم ورحمة الله وبركاته\n\nنرفق لكم رابط بوابة التقرير الرقمي الشامل لـ {name} لشهر {month_name}.\n\nالرابط: {link}\n\nنسأل الله له التوفيق والسداد.',
      attendance: 'السلام عليكم ورحمة الله وبركاته\nنفيدكم بأن الطالب/ة {name} كان غائباً اليوم {date}. نرجو الاهتمام والتواصل مع الإدارة في حال وجود عذر.',
      excusedAttendance: 'السلام عليكم ورحمة الله وبركاته\nنفيدكم بتسجيل غياب الطالب/ة {name} بعذر اليوم {day} الموافق {date}. نسأل الله له التوفيق والسداد.',
      missedRecitation: DEFAULT_MISSED_RECITATION_TEMPLATE,
      schedule: 'السلام عليكم\nإليك جدول الطالب/ة {name} للأسبوع الحالي:\n{schedule}',
      report: `📊 تقرير الأداء الأسبوعي
👤 الطالب: {name} | 📅 الأسبوع: {period}
🎯 الإنجاز الأسبوعي ضد المستهدف:
📥 أوجه الحفظ: {actual_memorization} من أصل {target_memorization}.
📚 أوجه التراكمي: {actual_cumulative} من أصل {target_cumulative}.
🔄 أوجه المراجعة: {actual_revision} من أصل {target_revision}.
📉 الانضباط والسلوك:
🚪 أيام الغياب: {absences_count} أيام.
✅ أيام الحضور: {present_count} أيام.
🕒 أيام التأخير: {late_count} أيام.
✨ الملاحظات الإيجابية: {positive_notes} ملاحظات.
❌ الملاحظات السلبية: {negative_notes} ملاحظات.
🏆 التقييم:
📊 نسبة الإنجاز: {completion_percentage}%`,
      monthlyReport: '📊 تقرير الأداء الشهري\n👤 الطالب: {name} | 📅 الشهر: {month_name}\n🎯 الإنجاز الحالي ضد المستهدف:\n📥 أوجه الحفظ: {actual_memorization} من أصل {target_memorization}.\n📚 أوجه التراكمي: {actual_cumulative} من أصل {target_cumulative}.\n🔄 أوجه المراجعة: {actual_revision} من أصل {target_revision}.\n📉 الانضباط والسلوك:\n🚪 أيام الغياب: {absences_count} أيام.\n✅ أيام الحضور: {present_count} أيام.\n🕒 أيام التأخير: {late_count} أيام.\n✨ الملاحظات الإيجابية: {positive_notes} ملاحظات.\n❌ الملاحظات السلبية: {negative_notes} ملاحظات.\n🏆 التقييم والترتيب:\n📊 نسبة الإنجاز: {completion_percentage}%\n👥 الترتيب في الحلقة: {circle_rank} من أصل {total_circle_students} طالب.\n🌅 الترتيب في الفترة ({period_name}): {period_rank} من أصل {total_period_students} طالب.\n🌍 الترتيب العام بالمسجد: {global_rank} من أصل {total_global_students} طالب.\n💬 رسالة الشهر:\n{monthly_message}',
      monthlyMessageExcellent: 'ما شاء الله تبارك الله! هنيئاً لكم هذا الإنجاز الاستثنائي. {name} أثبت هذا الشهر أنه شعلة من العطاء والتميز، وانضباطه يعكس حرصه وشغفه بالقرآن.\nإلى طالبنا البطل: فخورون جداً بإنتاجيتك العالية، استمر في هذا الطريق فالقمة تليق بك.\nإلى الأهل الكرام: شكراً لبيئتكم المحفزة ومتابعتكم المستمرة التي أثمرت هذا التفوق.',
      monthlyMessageGood: 'جهد طيب ومبارك، ونطمح للمزيد! {name} لديه قدرات ممتازة وطاقة برزت في بعض الأيام، ولكنه يحتاج إلى مزيد من التركيز وتجاوز بعض الغيابات/الملاحظات ليطلق كامل طاقته.\nإلى طالبنا البطل: نعلم أن الطريق يحتاج صبراً، والخطأ والتقصير جزء من التعلم. نريد منك همّة أعلى الشهر القادم لتصل إلى النسبة الكاملة، أنت قادر على ذلك!\nإلى الأهل الكرام: ابنكم يملك الكثير، ونأمل منكم تكثيف المتابعة المنزلية معه هذا الشهر لنرتقي معاً بأدائه.',
      monthlyMessageWeak: 'تنبيه ومساندة.. يمر {name} بفترة تراجع في الإنجاز والانضباط هذا الشهر. نحن نؤمن تماماً أن التعثر ليس نهاية المطاف، بل هو فرصة لإعادة ترتيب الخطط وتصحيح المسار.\nإلى طالبنا الذكي: القرآن يفتح لك آفاقاً واسعة، وندرك أنك قد تواجه بعض الصعوبات. تحدَّ نفسك الشهر القادم واجعل الإخفاق خطوة أولى للنجاح. نحن معك خطوة بخطوة.\nإلى الأهل الكرام: نأمل منكم التواصل معنا في أقرب وقت للوقوف على أسباب هذا التراجع ووضع خطة مشتركة (بين الحلقة والمنزل) لمساعدة الابن على العودة إلى مساره الصحيح.'
    }
  });

  useEffect(() => {
    const token = localStorage.getItem('sms_auth_token');
    const authHeaders = token ? { 'Authorization': `Bearer ${token}` } : {};

    const newSocket = io();
    setSocket(newSocket);

    newSocket.on('whatsapp-status-update', (data: { teacherId: string, status: string, qr?: string, message?: string, account?: any }) => {
      setInstances(prev => ({
        ...prev,
        [data.teacherId]: { 
          status: data.status, 
          qr: data.qr, 
          message: data.message,
          account: data.account !== undefined ? data.account : prev[data.teacherId]?.account
        }
      }));

      if (data.status === 'ready' || data.status === 'authenticated' || data.status === 'disconnected') {
        setPairingCodeResponse(prev => {
          if (prev[data.teacherId]) {
            const next = { ...prev };
            delete next[data.teacherId];
            return next;
          }
          return prev;
        });
      }

      // If a teacher instance becomes ready, ensure their waEnabled is true
      if (data.status === 'ready' && data.teacherId !== 'admin_instance') {
        const teacher = teachers.find(t => t.id === data.teacherId);
        if (teacher && !teacher.waEnabled) {
          onUpdateTeacher({ ...teacher, waEnabled: true });
        }
      }
    });
    
    newSocket.on('whatsapp-status-all-disconnected', () => {
      setInstances(prev => {
        const next = { ...prev };
        Object.keys(next).forEach(key => {
          next[key] = { status: 'disconnected' };
        });
        return next;
      });
      setPairingCodeResponse({});
    });

    newSocket.on('queue-update', (data: { teacherId: string, queue: QueueItem[] }) => {
      setQueues(prev => ({
        ...prev,
        [data.teacherId]: data.queue
      }));
    });

    newSocket.on('pairing_code', (data: { teacherId: string, code: string }) => {
      setPairingCodeResponse(prev => ({
        ...prev,
        [data.teacherId]: data.code
      }));
    });

    newSocket.on('history-update', (data: { teacherId: string, history: QueueItem[] }) => {
      // Re-fetch all history to keep it simple and sorted globally
      apiFetch('/api/history-all', { headers: authHeaders })
        .then(res => res.json())
        .then(data => {
          if (Array.isArray(data)) {
            setAllHistory(data);
          } else if (data && data.error) {
            // Ignore auth or server errors quietly in UI logs
          } else {
            setAllHistory([]);
          }
        })
        .catch(err => console.error('Failed to fetch updated history list:', err));
    });

    // Initial fetch
    apiFetch('/api/whatsapp/instances', { headers: authHeaders })
      .then(res => res.json())
      .then(data => {
        if (!data.error) setInstances(data);
      })
      .catch(() => {});
      
    // Load cached settings first
    try {
      const cached = localStorage.getItem('sms_communication_settings');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed?.templates) {
          setSettings(prev => ({
            ...prev,
            ...parsed,
            templates: {
              ...prev.templates,
              ...parsed.templates
            }
          }));
        }
      }
    } catch (e) {}

    apiFetch('/api/settings', { headers: authHeaders })
      .then(res => res.json())
      .then(data => {
        if (data && typeof data === 'object' && !data.error && data.templates) {
          setSettings(prev => {
            const merged = {
              ...prev,
              ...data,
              templates: {
                ...prev.templates,
                ...data.templates
              }
            };
            try { localStorage.setItem('sms_communication_settings', JSON.stringify(merged)); } catch (e) {}
            return merged;
          });
        } else {
          console.warn('API settings error or missing templates key, rendering with default settings templates:', data);
        }
      })
      .catch(err => console.error('Failed to retrieve settings:', err));

    // Firebase Cloud Settings Fetch
    const activeComplexId = getComplexId();
    if (activeComplexId && isComplexActive()) {
      const commDocRef = doc(db, 'complexes', activeComplexId, 'system_settings', 'communication');
      getDoc(commDocRef).then((snap) => {
        if (snap.exists()) {
          const cloudData = snap.data();
          if (cloudData && cloudData.templates) {
            setSettings(prev => ({
              ...prev,
              ...cloudData,
              templates: {
                ...prev.templates,
                ...cloudData.templates
              }
            }));
            try { localStorage.setItem('sms_communication_settings', JSON.stringify(cloudData)); } catch (e) {}
          }
        }
      }).catch(err => console.warn('Could not fetch cloud communication settings:', err));
    }
      
    apiFetch('/api/history-all', { headers: authHeaders })
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setAllHistory(data);
        } else if (data && data.error) {
          // Silent catch for auth errors
        } else {
          setAllHistory([]);
        }
      })
      .catch(err => console.error('Failed to fetch initial history list:', err));

    return () => {
      newSocket.disconnect();
    };
  }, []);

  const handleRequestPairingCode = (teacherId: string) => {
    const phone = pairingPhone[teacherId];
    if (!phone || phone.replace(/[^0-9]/g, '').length < 8) {
      alert('يرجى إدخال رقم هاتف صحيح بالصيغة الدولية (مثال: 9665xxxxxxxx)');
      return;
    }
    setInstances(prev => ({
      ...prev,
      [teacherId]: { ...prev[teacherId], status: 'initializing', message: 'جاري طلب رمز الربط...' }
    }));
    setPairingCodeResponse(prev => {
      const next = { ...prev };
      delete next[teacherId];
      return next;
    });
    if (socket) {
      socket.emit('request_pairing_code', { teacherId, phoneNumber: phone });
    }
  };

  const handleInitInstance = async (teacherId: string) => {
    try {
      setInstances(prev => ({
        ...prev,
        [teacherId]: { status: 'initializing' }
      }));
      const token = localStorage.getItem('sms_auth_token');
      const response = await apiFetch('/api/whatsapp/init', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ teacherId })
      });
      if (!response.ok) {
        throw new Error('Failed to init');
      }
    } catch (error) {
      console.error('WhatsApp Init Error:', error);
      setInstances(prev => ({
        ...prev,
        [teacherId]: { status: 'failure' }
      }));
      alert('خطأ في الاتصال بالخادم. يرجى المحاولة لاحقاً.');
    }
  };

  const handleResetInstance = (teacherId: string) => {
    setResetConfirmTarget(teacherId);
  };

  const confirmResetInstance = async () => {
    if (!resetConfirmTarget) return;
    const teacherId = resetConfirmTarget;
    setResetConfirmTarget(null);

    // Optimistically set state to disconnected to provide instant feedback and clear QR
    setInstances(prev => {
      const next = { ...prev };
      next[teacherId] = { status: 'disconnected' };
      return next;
    });
    try {
      const token = localStorage.getItem('sms_auth_token');
      await apiFetch('/api/whatsapp/reset', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ teacherId })
      });
    } catch (error) {
      console.error('Failed to reset instance:', error);
    }
  };

  const [pendingItems, setPendingItems] = useState<Omit<QueueItem, 'id' | 'status'>[]>([]);
  const [showMethodModal, setShowMethodModal] = useState(false);
  const [showAutoSendModal, setShowAutoSendModal] = useState(false);
  const [showManualModal, setShowManualModal] = useState(false);
  const [showPortableModal, setShowPortableModal] = useState(false);
  const [manualIndex, setManualIndex] = useState(0);
  const [connections, setConnections] = useState<any[]>([]);
  const [selectedConnection, setSelectedConnection] = useState<string>('auto');

  const currentComplexId = getComplexId() || 'default_complex';

  useEffect(() => {
    const q = query(collection(db, 'whatsapp_connections'), where('complexId', '==', currentComplexId));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data: any[] = [];
      snapshot.forEach(doc => data.push({ id: doc.id, ...doc.data() }));
      setConnections(data);
    });
    return () => unsubscribe();
  }, [currentComplexId]);


  const handleSendRequest = (items: Omit<QueueItem, 'id' | 'status'>[]) => {
    if (!items || items.length === 0) {
      alert('الرجاء تحديد طالب واحد على الأقل وإعداد رسالة صحيحة');
      return;
    }
    setPendingItems(items);
    setShowMethodModal(true);
  };

  const startManualSending = () => {
    setShowMethodModal(false);
    setManualIndex(0);
    setShowManualModal(true);
  };

  const openAutoSendModal = () => {
    setShowMethodModal(false);
    setShowAutoSendModal(true);
  };

  const openPortableSenderModal = () => {
    setShowMethodModal(false);
    setShowPortableModal(true);
  };

  const confirmAutomaticSending = async () => {
    setShowAutoSendModal(false);
    try {
      const batchId = crypto.randomUUID();
      const batchName = `دفعة إرسال - ${new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}`;
      const batch = writeBatch(db);
      for (const item of pendingItems) {
        const messageDocRef = doc(collection(db, 'whatsapp_messages_queue'));
        batch.set(messageDocRef, {
          complexId: currentComplexId,
          recipientPhone: item.phone,
          recipientName: item.recipientName,
          messageText: item.message,
          type: item.type,
          assignedSession: selectedConnection,
          status: 'pending',
          batchId: batchId,
          batchName: batchName,
          createdAt: serverTimestamp()
        });
      }
      await batch.commit();
      setPendingItems([]);
    } catch (error) {
      console.error('Error adding to queue', error);
      alert('حدث خطأ أثناء الجدولة');
    }
  };

  const clearQueue = async () => {
    if (!selectedTeacherId) return;
    const token = localStorage.getItem('sms_auth_token');
    await apiFetch('/api/queue/clear', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      },
      body: JSON.stringify({ teacherId: selectedTeacherId })
    });
  };

  const saveSettings = async (
    newSettings: typeof settings
  ): Promise<{ ok: boolean; syncedCloud: boolean; error?: string }> => {
    try {
      // 1. Immediate local cache update
      try {
        localStorage.setItem('sms_communication_settings', JSON.stringify(newSettings));
      } catch (e) {}

      // 2. Persist to Server
      const token = localStorage.getItem('sms_auth_token');
      const serverRes = await apiFetch('/api/settings', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify(newSettings)
      });

      if (!serverRes.ok) {
        console.warn('Server settings response status:', serverRes.status);
      }

      // 3. Persist to Firebase Cloud Firestore for multi-device sync
      let syncedCloud = false;
      const activeComplexId = getComplexId();
      if (activeComplexId && isComplexActive()) {
        try {
          const commDocRef = doc(db, 'complexes', activeComplexId, 'system_settings', 'communication');
          await setDoc(commDocRef, {
            ...newSettings,
            complexId: activeComplexId,
            updatedAt: serverTimestamp()
          }, { merge: true });
          syncedCloud = true;
        } catch (fbErr) {
          console.warn('Could not persist communication settings to Firebase:', fbErr);
        }
      }

      setSettings(newSettings);
      return { ok: true, syncedCloud };
    } catch (e: any) {
      console.error(e);
      return { ok: false, syncedCloud: false, error: e?.message || 'حدث خطأ أثناء حفظ الإعدادات' };
    }
  };

  return (
    <div className="space-y-4 text-right" dir="rtl">
      {/* Tabs Bar */}
      <div className="relative overflow-hidden rounded-xl border border-slate-200/80 bg-slate-100/90">
        <div
          ref={tabsContainerRef}
          className="flex items-center p-1 overflow-x-auto hide-scrollbar scroll-smooth touch-pan-x gap-1.5 pl-6 sm:pl-1 [&::-webkit-scrollbar]:hidden"
        >
          {[
            { id: 'connections', label: 'إدارة الربط 📱', icon: Smartphone },
            { id: 'absences', label: 'غياب اليوم', icon: Clock },
            { id: 'reports', label: 'التقارير النصية', icon: FileText },
            { id: 'digital_reports', label: 'التقارير الرقمية 📈', icon: Sparkles },
            { id: 'schedules', label: 'إرسال الجداول', icon: Calendar },
            { id: 'queue', label: 'مراقبة الإرسال 📡', icon: Hash },
            { id: 'logs', label: 'سجل الإرسال', icon: FileText },
            ...(!activeUserRole || activeUserRole === 'supervisor' ? [{ id: 'settings', label: 'الإعدادات', icon: SettingsIcon }] : []),
          ].map((tab) => (
            <button
              key={tab.id}
              ref={(el) => {
                tabButtonRefs.current[tab.id] = el;
              }}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg text-[11px] sm:text-xs font-bold transition-all whitespace-nowrap cursor-pointer shrink-0 ${
                activeTab === tab.id 
                  ? 'bg-white text-indigo-700 shadow-2xs border border-indigo-200/80 font-extrabold' 
                  : 'text-slate-600 hover:bg-white/60'
              }`}
            >
              <tab.icon size={15} className="shrink-0" />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
        {/* Left-edge fade indicator on mobile to signal more horizontal tabs */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-slate-200/95 via-slate-100/60 to-transparent sm:hidden"
        />
      </div>



      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="min-h-[500px]"
        >
          {activeTab === 'instances' && (
            <div className="space-y-6">
              {(!activeUserRole || activeUserRole === 'supervisor') && (
                <div className="flex justify-between items-center bg-slate-50 p-4 rounded-[2rem] border border-slate-100 mb-6">
                  <div>
                    <h3 className="font-black text-slate-800 text-sm">إدارة الاتصالات المفتوحة</h3>
                    <p className="text-[10px] text-slate-500 font-bold mt-1 max-w-sm leading-relaxed">
                      استخدم هذا الخيار في حال واجهت مشاكل أو أردت إيقاف جميع جلسات الواتساب النشطة في الخلفية وتصفير الذاكرة بشكل كامل.
                    </p>
                  </div>
                  <button 
                    disabled={isResettingAll}
                    onClick={async () => {
                      if (!showResetAllConfirm) {
                        setShowResetAllConfirm(true);
                        setTimeout(() => setShowResetAllConfirm(false), 3000); // Reset after 3 seconds
                        return;
                      }
                      
                      setIsResettingAll(true);
                      setShowResetAllConfirm(false);
                      const token = localStorage.getItem('sms_auth_token');
                      try {
                        await apiFetch('/api/whatsapp/reset-all', {
                          method: 'POST',
                          headers: { 
                            'Content-Type': 'application/json',
                            ...(token ? { 'Authorization': `Bearer ${token}` } : {})
                          }
                        });
                        // Use custom notification or just ignore alert since it might be blocked
                        console.log('تم مسح جميع الجلسات بنجاح');
                      } catch (e) {
                        console.error(e);
                      } finally {
                        setIsResettingAll(false);
                      }
                    }}
                    className={`shrink-0 flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all shadow-sm disabled:opacity-50 ${showResetAllConfirm ? 'bg-rose-600 text-white hover:bg-rose-700' : 'bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-100'}`}
                  >
                    {isResettingAll ? <RefreshCw size={16} className="animate-spin" /> : <AlertCircle size={16} />}
                    <span>
                      {isResettingAll ? 'جاري المسح...' : 
                       showResetAllConfirm ? 'تأكيد المسح؟ (اضغط مجدداً)' : 'مسح وقطع جميع الاتصالات'}
                    </span>
                  </button>
                </div>
              )}
              <TeacherInstanceWizard 
                teachers={teachers} 
                instances={instances} 
                onInit={handleInitInstance}
                onReset={handleResetInstance}
                activeUserRole={activeUserRole}
                activeUserTeacherId={activeUserTeacherId}
                pairingMethod={pairingMethod}
                setPairingMethod={(id, method) => setPairingMethod(prev => ({ ...prev, [id]: method }))}
                pairingPhone={pairingPhone}
                setPairingPhone={(id, val) => setPairingPhone(prev => ({ ...prev, [id]: val }))}
                onRequestPairingCode={handleRequestPairingCode}
                pairingCodeResponse={pairingCodeResponse}
              />
            </div>
          )}
          {activeTab === 'connections' && (<ConnectionManager />)}
          {activeTab === 'absences' && (
            <AbsenceMessaging 
              students={students} 
              circles={circles}
              attendanceRecords={attendanceRecords}
              template={settings?.templates?.attendance || ''}
              excusedTemplate={settings?.templates?.excusedAttendance || ''}
              missedRecitationTemplate={settings?.templates?.missedRecitation || DEFAULT_MISSED_RECITATION_TEMPLATE}
              globalCircleSettings={globalCircleSettings}
              getCircleTracks={getCircleTracks}
              onSend={handleSendRequest}
              initialCircleId={initialCircleId}
            />
          )}
          {activeTab === 'reports' && (
            <AchievementReports 
              students={students} 
              circles={circles}
              attendanceRecords={attendanceRecords}
              onSend={handleSendRequest}
              
              weeklyTemplate={settings?.templates?.report || ''}
              monthlyTemplate={settings?.templates?.monthlyReport || ''}
              monthlyMessageExcellent={settings?.templates?.monthlyMessageExcellent || ''}
              monthlyMessageGood={settings?.templates?.monthlyMessageGood || ''}
              monthlyMessageWeak={settings?.templates?.monthlyMessageWeak || ''}
              activeTrackingYear={activeTrackingYear}
              activeTrackingMonth={activeTrackingMonth}
              calculateStudentStats={calculateStudentStats}
            />
          )}
          {activeTab === 'digital_reports' && (
            <DigitalReports 
              students={allStudents.length > 0 ? allStudents : students} 
              circles={circles}
              attendanceRecords={attendanceRecords}
              archives={archives}
              onSend={handleSendRequest}
              digitalReportTemplate={settings?.templates?.digitalReportLink || ''}
              
              weeklyTemplate={settings?.templates?.report || ''}
              monthlyTemplate={settings?.templates?.monthlyReport || ''}
              monthlyMessageExcellent={settings?.templates?.monthlyMessageExcellent || ''}
              monthlyMessageGood={settings?.templates?.monthlyMessageGood || ''}
              monthlyMessageWeak={settings?.templates?.monthlyMessageWeak || ''}
              activeTrackingYear={activeTrackingYear}
              activeTrackingMonth={activeTrackingMonth}
              calculateStudentStats={calculateStudentStats}
              manualTrackingEnabled={manualTrackingEnabled}
            />
          )}
          {activeTab === 'schedules' && (
            <ScheduleMessaging 
              students={students} 
              circles={circles}
              onSend={handleSendRequest}
              
              template={settings?.templates?.schedule || ''}
              initialCircleId={initialCircleId}
              initialSelectedStudentIds={initialSelectedStudentIds}
            />
          )}
          {activeTab === 'queue' && (
            <div className="space-y-6">
              <SendingMonitor />
            </div>
          )}
          {activeTab === 'logs' && (
            <SendingLogs history={allHistory} />
          )}
          {activeTab === 'settings' && (
            <CommunicationSettings 
              settings={settings} 
              onSave={saveSettings} 
            />
          )}
        </motion.div>
      </AnimatePresence>

      <AnimatePresence>
        {resetConfirmTarget && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setResetConfirmTarget(null)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative w-full max-w-sm bg-white rounded-3xl shadow-xl overflow-hidden text-right border border-slate-100"
              dir="rtl"
            >
              <div className="p-6">
                <div className="w-12 h-12 bg-rose-50 text-rose-500 rounded-2xl flex items-center justify-center mb-4">
                  <AlertCircle size={24} />
                </div>
                <h3 className="text-xl font-black text-slate-800 mb-2">إلغاء عملية الربط</h3>
                <p className="text-sm text-slate-500 leading-relaxed font-medium">
                  هل أنت متأكد من إلغاء عملية الربط؟ سيتم التراجع عن طلب الباركود بسلام والعودة للحالة السابقة مباشرة.
                </p>
              </div>
              <div className="flex gap-2 p-4 bg-slate-50/80 border-t border-slate-100">
                <button 
                  onClick={confirmResetInstance}
                  className="flex-1 py-3 bg-rose-500 hover:bg-rose-600 active:bg-rose-700 text-white rounded-xl text-sm font-bold transition-all shadow-sm shadow-rose-200"
                >
                  نعم، إلغاء الربط
                </button>
                <button 
                  onClick={() => setResetConfirmTarget(null)}
                  className="flex-1 py-3 bg-white hover:bg-slate-50 active:bg-slate-100 text-slate-700 rounded-xl text-sm font-bold transition-all border border-slate-200"
                >
                  تراجع
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      
      {/* Auto Send Options Modal */}
      <AnimatePresence>
        {showAutoSendModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAutoSendModal(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative w-full max-w-md bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-100 flex flex-col"
              dir="rtl"
            >
              <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-slate-50/50">
                <div>
                  <h3 className="text-lg font-black text-slate-800">إعدادات الإرسال التلقائي</h3>
                  <p className="text-xs font-bold text-slate-500 mt-0.5">سيتم جدولة {pendingItems.length} رسالة</p>
                </div>
                <button 
                  onClick={() => setShowAutoSendModal(false)}
                  className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 transition-colors"
                >
                  <XCircle size={20} />
                </button>
              </div>
              
              <div className="p-6">
                <label className="block text-sm font-bold text-slate-700 mb-2">اختر جهاز الإرسال:</label>
                <select
                  value={selectedConnection}
                  onChange={(e) => setSelectedConnection(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:border-emerald-500 transition-colors mb-6"
                >
                  <option value="auto">🌟 توزيع الحمل التلقائي (Load Balancer)</option>
                  {connections.filter(c => c.status === 'connected').map(c => (
                    <option key={c.id} value={c.sessionName}>{c.name}</option>
                  ))}
                </select>

                <div className="flex gap-2">
                  <button 
                    onClick={confirmAutomaticSending}
                    className="flex-1 py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-sm font-black transition-all shadow-lg shadow-emerald-200 flex items-center justify-center gap-2"
                  >
                    <Send size={18} />
                    بدء الإرسال الآن
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Method Selection Modal */}
      <AnimatePresence>
        {showMethodModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowMethodModal(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative w-full max-w-md bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-100 flex flex-col"
              dir="rtl"
            >
              <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-slate-50/50">
                <div>
                  <h3 className="text-lg font-black text-slate-800">طريقة الإرسال</h3>
                  <p className="text-xs font-bold text-slate-500 mt-0.5">اختر طريقة إرسال {pendingItems.length} رسالة</p>
                </div>
                <button 
                  onClick={() => setShowMethodModal(false)}
                  className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 transition-colors"
                >
                  <XCircle size={20} />
                </button>
              </div>
              
              <div className="p-5 flex flex-col gap-3">
                <button 
                  onClick={startManualSending}
                  className="flex items-start gap-4 p-4 rounded-2xl border-2 border-indigo-100 hover:border-indigo-500 bg-white hover:bg-indigo-50/50 transition-all text-right group"
                >
                  <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                    <MessageSquare size={20} />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-slate-800 text-sm mb-1">إرسال يدوي تتابعي</h4>
                    <p className="text-xs text-slate-500 font-medium leading-relaxed">يفتح تطبيق الواتساب لكل طالب على حدة لتأكيد الإرسال بنفسك. آمن ومضمون.</p>
                  </div>
                </button>

                <button 
                  onClick={openAutoSendModal}
                  className="flex items-start gap-4 p-4 rounded-2xl border-2 border-slate-100 hover:border-emerald-500 bg-white hover:bg-emerald-50/50 transition-all text-right group"
                >
                  <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 group-hover:bg-emerald-100 group-hover:text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                    <Sparkles size={20} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-extrabold text-slate-800 text-sm">إرسال تلقائي بالخلفية</h4>
                      <span className="text-[9px] bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded-md font-bold">بوابة WAHA</span>
                    </div>
                    <p className="text-xs text-slate-500 font-medium leading-relaxed">يتم تحويل الرسائل لطابور الإرسال وإرسالها تلقائياً بالخلفية بدون تدخلك.</p>
                  </div>
                </button>

                <button 
                  onClick={openPortableSenderModal}
                  className="flex items-start gap-4 p-4 rounded-2xl border-2 border-slate-100 hover:border-[#064E3B] bg-white hover:bg-emerald-50/40 transition-all text-right group cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#064E3B] flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                    <Smartphone size={20} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-extrabold text-slate-800 text-sm">رابط الإرسال</h4>
                      <span className="text-[10px] text-[#064E3B] font-bold">ملف محمول / باركود للجوال</span>
                    </div>
                    <p className="text-xs text-slate-500 font-medium leading-relaxed">
                      تحميل ملف الإرسال أو فتح الرابط على جوالك (أندرويد أو آيفون) أو الكمبيوتر لإرسال الرسائل المحددة بواجهة منسقة.
                    </p>
                  </div>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Manual Sending Progress Modal */}
      <AnimatePresence>
        {showManualModal && pendingItems.length > 0 && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative w-full max-w-lg bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-100 flex flex-col"
              dir="rtl"
            >
              <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-slate-50">
                <div>
                  <h3 className="text-lg font-black text-slate-800">الإرسال اليدوي</h3>
                  <p className="text-xs font-bold text-slate-500 mt-0.5">رسالة {manualIndex + 1} من {pendingItems.length}</p>
                </div>
                <button 
                  onClick={() => setShowManualModal(false)}
                  className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-200/50 text-slate-500 hover:bg-slate-200 transition-colors"
                >
                  <XCircle size={20} />
                </button>
              </div>
              
              <div className="w-full h-1.5 bg-slate-100">
                <motion.div 
                  className="h-full bg-indigo-500"
                  initial={{ width: 0 }}
                  animate={{ width: `${((manualIndex + 1) / pendingItems.length) * 100}%` }}
                  transition={{ duration: 0.3 }}
                />
              </div>

              <div className="p-6">
                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 mb-5">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold text-lg">
                      {pendingItems[manualIndex]?.recipientName?.charAt(0) || <Users size={18} />}
                    </div>
                    <div>
                      <div className="text-sm font-black text-slate-800">{pendingItems[manualIndex]?.recipientName}</div>
                      <div className="text-xs text-slate-500 font-mono mt-0.5 flex items-center gap-1.5" dir="ltr">
                        <span className="bg-slate-200/50 px-1.5 py-0.5 rounded text-[10px] text-slate-600 font-bold">{pendingItems[manualIndex]?.type === 'attendance' ? 'غياب' : pendingItems[manualIndex]?.type === 'report' ? 'تقرير' : pendingItems[manualIndex]?.type === 'schedule' ? 'جدول' : 'إشعار'}</span>
                        <span dir="ltr">+{pendingItems[manualIndex]?.phone.replace(/[^0-9]/g, '')}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-white rounded-xl p-3 text-sm text-slate-700 whitespace-pre-wrap border border-slate-200/60 shadow-sm leading-relaxed max-h-48 overflow-y-auto">
                    {pendingItems[manualIndex]?.message}
                  </div>
                </div>
                
                <div className="flex flex-col gap-2">
                  <a 
                    href={formatWhatsAppLink(pendingItems[manualIndex]?.phone, pendingItems[manualIndex]?.message)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-white rounded-xl text-sm font-black transition-all shadow-lg shadow-emerald-200 flex items-center justify-center gap-2"
                  >
                    <Send size={18} />
                    فتح الواتساب وإرسال
                  </a>
                  
                  <div className="flex gap-2 mt-2">
                    <button 
                      onClick={() => {
                        if (manualIndex < pendingItems.length - 1) {
                          setManualIndex(prev => prev + 1);
                        } else {
                          setShowManualModal(false);
                          setPendingItems([]);
                        }
                      }}
                      className="flex-1 py-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-sm font-bold transition-all border border-indigo-100"
                    >
                      {manualIndex < pendingItems.length - 1 ? 'التالي ➔' : 'إنهاء وإغلاق ✓'}
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <PortableSenderModal
        isOpen={showPortableModal}
        onClose={() => setShowPortableModal(false)}
        items={pendingItems as any[]}
      />

    </div>
  );
}

// Administration Instance Card
function AdminInstanceCard({ 
  instance, 
  onInit, 
  onReset,
  pairingMethod,
  setPairingMethod,
  pairingPhone,
  setPairingPhone,
  onRequestPairingCode,
  pairingCodeResponse
}: { 
  instance: WhatsAppStatus, 
  onInit: () => void, 
  onReset: () => void,
  pairingMethod: 'qr' | 'code' | undefined,
  setPairingMethod: (method: 'qr' | 'code') => void,
  pairingPhone: string | undefined,
  setPairingPhone: (val: string) => void,
  onRequestPairingCode: () => void,
  pairingCodeResponse: string | undefined
}) {
  const isInitializing = instance?.status === 'initializing' || instance?.status === 'loading' || instance?.status === 'loading_page' || instance?.status === 'authenticated' || instance?.status === 'starting' || (pairingMethod === 'code' && instance?.status === 'qr' && !pairingCodeResponse);
  const isConnectedAndReady = instance?.status === 'ready' || (instance?.status === 'disconnected' && !!instance?.account);

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="p-4 rounded-xl border border-indigo-200/90 bg-indigo-50/20 shadow-2xs transition-all relative overflow-hidden"
    >
      {isInitializing && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="absolute inset-0 bg-white/70 backdrop-blur-[2px] flex flex-col items-center justify-center z-10 p-3"
        >
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
          >
            <Loader2 size={32} className="text-indigo-600 animate-spin" />
          </motion.div>
          <div className="mt-2.5 flex flex-col items-center text-center">
            <p className="text-[11px] font-extrabold text-indigo-600 animate-pulse max-w-[200px]">
              {instance?.message || 'المتصفح يعمل حالياً في الخلفية... ⚙️'}
            </p>
            <div className="mt-3 flex flex-col items-center gap-1.5">
              <button 
                onClick={onReset}
                className="px-2.5 py-1 bg-slate-200 text-slate-700 rounded-md text-[10px] font-bold hover:bg-slate-300 transition-all"
              >
                إلغاء التشغيل والمسح
              </button>
            </div>
          </div>
        </motion.div>
      )}

      <div className="flex items-start justify-between mb-3 gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
            <RefreshCw size={18} />
          </div>
          <div>
            <div className="text-xs font-black text-slate-800">الإدارة العامّة</div>
            {instance?.account ? (
              <div className="flex items-center gap-1 mt-0.5">
                <Check size={10} className="text-emerald-500" />
                <span className="text-[9px] text-slate-500 font-bold">
                  مربوط بـ: <span dir="ltr" className="text-indigo-600 font-mono">+{instance.account.number}</span>
                </span>
              </div>
            ) : (
              <div className="text-[9px] bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-md inline-block font-bold">الرئيسي</div>
            )}
          </div>
        </div>
        <div className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${
          isConnectedAndReady ? 'bg-emerald-100 text-emerald-700' :
          instance?.status === 'qr' ? 'bg-amber-100 text-amber-700' :
          isInitializing ? 'bg-indigo-100 text-indigo-700' :
          instance?.status === 'failure' ? 'bg-rose-100 text-rose-700' :
          'bg-slate-200 text-slate-600'
        }`}>
          {isConnectedAndReady ? 'جاهز 🌐' : 
           instance?.status === 'qr' ? 'بانتظار المسح' : 
           isInitializing ? 'جاري العمل...' : 
           instance?.status === 'failure' ? 'فشل الاتصال' : 'غير متصل'}
        </div>
      </div>

      <div className="space-y-4">
        {isConnectedAndReady ? (
          <div className="flex flex-col items-center py-6">
            <CheckCircle className="text-emerald-500 mb-2" size={32} />
            <p className="text-xs text-emerald-600 font-bold">الحساب مربوط وجاهز للإرسال 🌐</p>
          </div>
        ) : (instance?.status === 'qr' && pairingMethod !== 'code') || (pairingMethod === 'code' && pairingCodeResponse) ? (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center"
          >
            {pairingMethod === 'code' && pairingCodeResponse ? (
               <div className="mb-4 flex flex-col items-center w-full">
                 <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-2xl w-full text-center">
                   <p className="text-[10px] text-indigo-500 font-bold mb-2">رمز الربط المخصص (ينتهي قريباً)</p>
                   <div className="text-3xl font-black text-indigo-700 tracking-[0.2em] flex items-center justify-center gap-2" dir="ltr">
                     {pairingCodeResponse.match(/.{1,4}/g)?.join('-') || pairingCodeResponse}
                   </div>
                 </div>
                 <button 
                   onClick={() => navigator.clipboard.writeText(pairingCodeResponse)}
                   className="mt-3 px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg text-xs font-bold hover:bg-slate-50 transition-all shadow-sm flex items-center gap-2"
                 >
                   <FileText size={14} /> نسخ الكود
                 </button>
               </div>
            ) : (
                <>
                  <div className="relative p-2 bg-white rounded-2xl border border-indigo-100 shadow-lg mb-4">
                    <img src={instance.qr} className="w-32 h-32" />
                    <motion.div 
                      className="absolute inset-0 border-2 border-indigo-500 rounded-2xl"
                      animate={{ opacity: [0.2, 0.5, 0.2] }}
                      transition={{ repeat: Infinity, duration: 2 }}
                    />
                  </div>
                  <p className="text-[10px] text-slate-500 font-bold mb-4 text-center">امسح الكود لربط واتساب الإدارة</p>
                </>
            )}
            <button 
              onClick={onReset}
              className="px-4 py-2 bg-slate-100 text-slate-600 rounded-lg text-[10px] font-bold hover:bg-slate-200 transition-all"
            >
              إلغاء عملية الربط
            </button>
          </motion.div>
        ) : instance?.status === 'failure' ? (
          <div className="flex flex-col items-center py-4 text-center">
            <XCircle className="text-rose-500 mb-2" size={32} />
            <p className="text-xs text-rose-600 font-black mb-1">فشل بدء الاتصال</p>
            <p className="text-[10px] text-slate-400 max-w-[200px]">{instance.message || 'تأكد من إغلاق أي نافذة واتساب أخرى مفتوحة لهذا الحساب'}</p>
            <div className="flex gap-2 mt-4">
              <button 
                onClick={pairingMethod === 'code' ? onRequestPairingCode : onInit}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-bold hover:bg-indigo-700 transition-all shadow-sm"
              >
                إعادة محاولة
              </button>
              <button 
                onClick={onReset}
                className="px-4 py-2 bg-slate-100 text-slate-600 rounded-lg text-xs font-bold hover:bg-slate-200 transition-all"
              >
                مسح شامل
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
             <div className="flex bg-slate-100/50 p-1 rounded-xl">
                <button 
                  onClick={() => setPairingMethod('qr')}
                  className={`flex-1 text-xs py-2 rounded-lg font-bold transition-all ${pairingMethod !== 'code' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  الربط بالباركود
                </button>
                <button 
                  onClick={() => setPairingMethod('code')}
                  className={`flex-1 text-xs py-2 rounded-lg font-bold transition-all ${pairingMethod === 'code' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  رقم الهاتف
                </button>
             </div>

             {pairingMethod === 'code' ? (
                <div className="space-y-2">
                   <input
                     type="text"
                     dir="ltr"
                     placeholder="مثال: 9665xxxxxxxx"
                     className="w-full text-center text-sm font-bold px-3 py-2.5 bg-white border border-slate-200 rounded-xl outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                     value={pairingPhone || ''}
                     onChange={e => setPairingPhone(e.target.value)}
                     disabled={isInitializing}
                   />
                   <button 
                     disabled={isInitializing}
                     onClick={onRequestPairingCode}
                     className="w-full py-3 bg-indigo-600 text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-indigo-700 shadow-lg shadow-indigo-100 disabled:opacity-50 transition-all text-xs"
                   >
                     {isInitializing ? 'جاري التشغيل...' : 'توليد كود الربط'}
                   </button>
                </div>
             ) : (
                <button 
                  disabled={isInitializing}
                  onClick={onInit}
                  className="w-full py-3 bg-indigo-600 text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-indigo-700 shadow-lg shadow-indigo-100 disabled:opacity-50 transition-all text-xs"
                >
                  <QrCode size={18} />
                  {isInitializing ? 'جاري التشغيل...' : 'تشغيل وربط الواتساب'}
                </button>
             )}
          </div>
        )}

        {(isConnectedAndReady || instance?.status === 'failure') && (
          <button 
            disabled={isInitializing}
            onClick={onReset}
            className="w-full py-2 text-rose-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-50 border border-dashed border-rose-200"
          >
            <RefreshCw size={14} className={isInitializing ? "animate-spin" : ""} />
            <span>مسح الجلسة وقطع الاتصال</span>
          </button>
        )}
      </div>
    </motion.div>
  );
}

// --- Sub-components ---

function TeacherInstanceWizard({ 
  teachers, 
  instances, 
  onInit, 
  onReset,
  activeUserRole,
  activeUserTeacherId,
  pairingMethod,
  setPairingMethod,
  pairingPhone,
  setPairingPhone,
  onRequestPairingCode,
  pairingCodeResponse
}: { 
  teachers: Teacher[], 
  instances: Record<string, WhatsAppStatus>, 
  onInit: (id: string) => void,
  onReset: (id: string) => void,
  activeUserRole?: 'teacher' | 'supervisor',
  activeUserTeacherId?: string,
  pairingMethod: Record<string, 'qr' | 'code'>,
  setPairingMethod: (id: string, method: 'qr' | 'code') => void,
  pairingPhone: Record<string, string>,
  setPairingPhone: (id: string, val: string) => void,
  onRequestPairingCode: (id: string) => void,
  pairingCodeResponse: Record<string, string>
}) {
  const isTeacher = activeUserRole === 'teacher';
  const displayTeachers = isTeacher 
    ? teachers.filter(t => t.id === activeUserTeacherId) 
    : teachers;

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-slate-800">
              {isTeacher ? 'ربط حساب واتساب الخاص بك' : 'إدارة ربط واتساب المعلمين'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isTeacher 
                ? 'قم بمسح الباركود الخاص بك لربط حساب واتساب وإرسال الرسائل لطلاب الحلقة تلقائياً.' 
                : 'قم بتفعيل ميزة الإرسال التلقائي لكل معلم ومسح الباركود الخاص به.'}
            </p>
          </div>
          <div className="flex items-center gap-2.5 bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-200/60 shrink-0 self-start md:self-auto">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
              <CheckCircle size={18} />
            </div>
            <div>
              <div className="text-[10px] text-slate-500 font-bold">الحسابات المربوطة</div>
              <div className="text-xs font-black text-slate-800">
                {isTeacher 
                  ? `${displayTeachers.filter(t => instances[t.id]?.account || instances[t.id]?.status === 'ready').length} من 1`
                  : `${Object.values(instances).filter(i => i.account).length} من ${teachers.length + 1}`}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {!isTeacher && (
            <AdminInstanceCard 
              instance={instances['admin_instance']} 
              onInit={() => onInit('admin_instance')}
              onReset={() => onReset('admin_instance')}
              pairingMethod={pairingMethod['admin_instance']}
              setPairingMethod={(m) => setPairingMethod('admin_instance', m)}
              pairingPhone={pairingPhone['admin_instance']}
              setPairingPhone={(m) => setPairingPhone('admin_instance', m)}
              onRequestPairingCode={() => onRequestPairingCode('admin_instance')}
              pairingCodeResponse={pairingCodeResponse['admin_instance']}
            />
          )}
            {displayTeachers.map(teacher => {
            const instance = instances[teacher.id];
            const isEnabled = teacher.waEnabled;
            const isInitializing = instance?.status === 'initializing' || instance?.status === 'loading' || instance?.status === 'loading_page' || instance?.status === 'authenticated' || instance?.status === 'starting' || (pairingMethod[teacher.id] === 'code' && instance?.status === 'qr' && !pairingCodeResponse[teacher.id]);
            const isConnectedAndReady = instance?.status === 'ready' || (instance?.status === 'disconnected' && !!instance?.account);

            return (
              <motion.div 
                key={teacher.id} 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`p-4 rounded-xl border transition-all relative overflow-hidden ${
                  isEnabled ? 'bg-white border-slate-200/80 shadow-2xs' : 'bg-slate-50/70 border-slate-200/50 grayscale'
                }`}
              >
                {isInitializing && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="absolute inset-0 bg-white/60 backdrop-blur-[2px] flex flex-col items-center justify-center z-10 p-4"
                  >
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                    >
                      <Loader2 size={32} className="text-indigo-600 animate-spin" />
                    </motion.div>
                    <div className="text-[10px] font-black text-indigo-600 mt-2 flex flex-col items-center text-center">
                      <p className="text-xs font-black text-indigo-600 animate-pulse max-w-[200px]">
                        {instance?.message || 'المتصفح يعمل حالياً في الخلفية... ⚙️'}
                      </p>
                      <button 
                        onClick={() => onReset(teacher.id)}
                        className="mt-3 px-2 py-1 bg-slate-200 text-slate-600 rounded-lg text-[9px] font-bold hover:bg-slate-300 transition-all"
                      >
                        إلغاء والمسح الشامل
                      </button>
                    </div>
                  </motion.div>
                )}

                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-600/10 text-indigo-600 flex items-center justify-center font-black text-xl">
                      {(teacher?.fullName || 'م').charAt(0)}
                    </div>
                    <div>
                      <div className="font-black text-slate-800">{teacher.fullName}</div>
                      {instance?.account ? (
                        <div className="flex items-center gap-1 mt-0.5">
                          <Check size={10} className="text-emerald-500" />
                          <span className="text-[9px] text-slate-500 font-bold">
                            مربوط: <span dir="ltr" className="text-indigo-600">+{instance.account.number}</span>
                          </span>
                        </div>
                      ) : (
                        <div className="text-xs text-slate-400">{teacher.specialization}</div>
                      )}
                    </div>
                  </div>
                  <div className={`px-3 py-1 rounded-full text-[10px] font-black ${
                    isConnectedAndReady ? 'bg-emerald-100 text-emerald-600' :
                    instance?.status === 'qr' ? 'bg-amber-100 text-amber-600' :
                    isInitializing ? 'bg-indigo-100 text-indigo-600' :
                    instance?.status === 'failure' ? 'bg-rose-100 text-rose-600' :
                    'bg-slate-200 text-slate-500'
                  }`}>
                    {isConnectedAndReady ? 'الحساب مربوط وجاهز للإرسال 🌐' : 
                     instance?.status === 'qr' ? 'بانتظار المسح' : 
                     isInitializing ? 'جاري العمل في الخلفية... ⚙️' : 
                     instance?.status === 'failure' ? 'فشل الاتصال' : 'غير متصل'}
                  </div>
                </div>

                <div className="space-y-4">
                  {!isEnabled ? (
                    <div className="p-4 bg-slate-100 rounded-2xl text-center text-xs text-slate-400 font-bold">
                      يرجى تفعيل الميزة لهذا المعلم من بياناته
                    </div>
                  ) : (
                    <>
                      {isConnectedAndReady ? (
                        <div className="flex flex-col items-center py-6">
                          <CheckCircle className="text-emerald-500 mb-2" size={32} />
                          <p className="text-xs text-emerald-600 font-bold">الحساب مربوط وجاهز للإرسال 🌐</p>
                        </div>
                      ) : (instance?.status === 'qr' && pairingMethod[teacher.id] !== 'code') || (pairingMethod[teacher.id] === 'code' && pairingCodeResponse[teacher.id]) ? (
                        <motion.div 
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className="flex flex-col items-center"
                        >
                          {pairingMethod[teacher.id] === 'code' && pairingCodeResponse[teacher.id] ? (
                             <div className="mb-4 flex flex-col items-center w-full">
                               <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-2xl w-full text-center">
                                 <p className="text-[10px] text-indigo-500 font-bold mb-2">رمز الربط المخصص (ينتهي قريباً)</p>
                                 <div className="text-3xl font-black text-indigo-700 tracking-[0.2em] flex items-center justify-center gap-2" dir="ltr">
                                   {pairingCodeResponse[teacher.id].match(/.{1,4}/g)?.join('-') || pairingCodeResponse[teacher.id]}
                                 </div>
                               </div>
                               <button 
                                 onClick={() => navigator.clipboard.writeText(pairingCodeResponse[teacher.id])}
                                 className="mt-3 px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg text-xs font-bold hover:bg-slate-50 transition-all shadow-sm flex items-center gap-2"
                               >
                                 <FileText size={14} /> نسخ الكود
                               </button>
                             </div>
                          ) : (
                             <div className="flex flex-col items-center">
                                <div className="p-2 bg-white rounded-xl border border-slate-100 shadow-sm mb-4">
                                  <img src={instance.qr} className="w-32 h-32" />
                                </div>
                                <p className="text-[10px] text-slate-500 font-bold mb-4">امسح الكود لربط واتساب {teacher.fullName}</p>
                             </div>
                          )}
                          <button 
                            onClick={(e) => { e.stopPropagation(); onReset(teacher.id); }}
                            className="px-4 py-2 bg-slate-100 text-slate-600 rounded-lg text-[10px] font-bold hover:bg-slate-200 transition-all"
                          >
                            إلغاء عملية الربط
                          </button>
                        </motion.div>
                      ) : instance?.status === 'failure' ? (
                        <div className="flex flex-col items-center py-4 text-center">
                          <XCircle className="text-rose-500 mb-2" size={32} />
                          <p className="text-xs text-rose-600 font-black mb-1">فشل بدء الاتصال</p>
                          <p className="text-[10px] text-slate-400 max-w-[150px]">{instance.message || 'تأكد من إغلاق أي نافذة واتساب أخرى مفتوحة لهذا الحساب'}</p>
                          <div className="flex gap-2 mt-3">
                            <button 
                              onClick={() => pairingMethod[teacher.id] === 'code' ? onRequestPairingCode(teacher.id) : onInit(teacher.id)}
                              className="px-3 py-2 bg-indigo-600 text-white rounded-lg text-[10px] font-bold hover:bg-indigo-700 transition-all shadow-sm"
                            >
                              إعادة محاولة
                            </button>
                            <button 
                              onClick={() => onReset(teacher.id)}
                              className="px-3 py-2 bg-slate-100 text-slate-600 rounded-lg text-[10px] font-bold hover:bg-slate-200 transition-all"
                            >
                              مسح شامل
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-3">
                           <div className="flex bg-slate-100/50 p-1 rounded-xl">
                              <button 
                                onClick={() => setPairingMethod(teacher.id, 'qr')}
                                className={`flex-1 text-[10px] py-1.5 rounded-lg font-bold transition-all ${pairingMethod[teacher.id] !== 'code' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}
                              >
                                باركود
                              </button>
                              <button 
                                onClick={() => setPairingMethod(teacher.id, 'code')}
                                className={`flex-1 text-[10px] py-1.5 rounded-lg font-bold transition-all ${pairingMethod[teacher.id] === 'code' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}
                              >
                                رقم الهاتف
                              </button>
                           </div>

                           {pairingMethod[teacher.id] === 'code' ? (
                              <div className="space-y-2">
                                 <input
                                   type="text"
                                   dir="ltr"
                                   placeholder="مثال: 9665xxxxxxxx"
                                   className="w-full text-center text-xs font-bold px-3 py-2 bg-white border border-slate-200 rounded-xl outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                                   value={pairingPhone[teacher.id] || ''}
                                   onChange={e => setPairingPhone(teacher.id, e.target.value)}
                                   disabled={isInitializing}
                                 />
                                 <button 
                                   disabled={isInitializing}
                                   onClick={() => onRequestPairingCode(teacher.id)}
                                   className="w-full py-2 bg-indigo-50 text-indigo-600 rounded-xl text-xs font-bold flex items-center justify-center gap-2 hover:bg-indigo-100 disabled:opacity-50 transition-all shadow-sm"
                                 >
                                   {isInitializing ? 'جاري التشغيل...' : 'توليد كود الربط'}
                                 </button>
                              </div>
                           ) : (
                              <button 
                                disabled={isInitializing}
                                onClick={() => onInit(teacher.id)}
                                className="w-full py-2 bg-indigo-50 text-indigo-600 rounded-xl text-xs font-bold flex items-center justify-center gap-2 hover:bg-indigo-100 disabled:opacity-50 transition-all shadow-sm"
                              >
                                <QrCode size={14} />
                                {isInitializing ? 'جاري التشغيل...' : 'بدء الربط (QR)'}
                              </button>
                           )}
                        </div>
                      )}

                      {(isConnectedAndReady || instance?.status === 'failure') && (
                        <button 
                          disabled={isInitializing}
                          onClick={() => onReset(teacher.id)}
                          className="w-full mt-2 py-2 text-rose-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-50 border border-dashed border-rose-200 transition-all"
                        >
                          <RefreshCw size={14} className={isInitializing ? "animate-spin" : ""} />
                          <span>قطع الاتصال ومسح الجلسة</span>
                        </button>
                      )}
                    </>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function AbsenceMessaging({
  students,
  circles,
  attendanceRecords,
  template,
  excusedTemplate,
  missedRecitationTemplate,
  globalCircleSettings,
  getCircleTracks,
  onSend,
  initialCircleId,
}: {
  students: Student[];
  circles?: Circle[];
  attendanceRecords: AttendanceRecord[];
  template: string;
  excusedTemplate?: string;
  missedRecitationTemplate?: string;
  globalCircleSettings?: any;
  getCircleTracks?: (circleId: string) => TrackDefinition[] | undefined;
  onSend: (items: any[]) => void;
  initialCircleId?: string;
}) {
  const [selectedDate, setSelectedDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [selectedCircleId, setSelectedCircleId] = useState<string>(initialCircleId || 'all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'absent' | 'excused' | 'missed'>('all');
  const [missedTrackFilter, setMissedTrackFilter] = useState<'all' | MissedTrackKey>('all');
  const [includeUnrecorded, setIncludeUnrecorded] = useState<boolean>(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const todayStr = new Date().toISOString().split('T')[0];
  const isToday = selectedDate === todayStr;

  const currentDateObj = new Date(`${selectedDate}T12:00:00`);
  const dayName = new Intl.DateTimeFormat('ar-SA', { weekday: 'long' }).format(currentDateObj);
  const formattedDate = new Intl.DateTimeFormat('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' }).format(currentDateObj);

  const handlePrevDay = () => {
    const d = new Date(`${selectedDate}T12:00:00`);
    d.setDate(d.getDate() - 1);
    setSelectedDate(d.toISOString().split('T')[0]);
    setSelectedIds([]);
  };

  const handleNextDay = () => {
    const d = new Date(`${selectedDate}T12:00:00`);
    d.setDate(d.getDate() + 1);
    setSelectedDate(d.toISOString().split('T')[0]);
    setSelectedIds([]);
  };

  const handleToday = () => {
    setSelectedDate(todayStr);
    setSelectedIds([]);
  };

  // Find students marked as absent or excused on the selectedDate (filtered by circle)
  const todaysRecords = useMemo(
    () => attendanceRecords.filter(r => r.date === selectedDate && (r.status === 'absent' || r.status === 'excused')),
    [attendanceRecords, selectedDate],
  );

  const allCircleAbsentStudents = useMemo(
    () =>
      todaysRecords
        .map(r => {
          const student = students.find(s => s.id === r.studentId);
          if (!student) return null;
          if (selectedCircleId === 'none' && student.circleId) return null;
          if (selectedCircleId !== 'all' && selectedCircleId !== 'none' && student.circleId !== selectedCircleId) return null;
          return { student, recordStatus: r.status };
        })
        .filter(Boolean) as { student: Student; recordStatus: string }[],
    [todaysRecords, students, selectedCircleId],
  );

  const unexcusedCount = allCircleAbsentStudents.filter(item => item.recordStatus === 'absent').length;
  const excusedCount = allCircleAbsentStudents.filter(item => item.recordStatus === 'excused').length;

  const absentStudents = useMemo(
    () =>
      allCircleAbsentStudents.filter(item => {
        if (statusFilter === 'absent') return item.recordStatus === 'absent';
        if (statusFilter === 'excused') return item.recordStatus === 'excused';
        return true;
      }),
    [allCircleAbsentStudents, statusFilter],
  );

  // Students who did NOT complete one or more required tracks on selectedDate (memorization / cumulative / review)
  const allCircleMissedStudents = useMemo<StudentMissedRecitationAnalysis[]>(() => {
    const result: StudentMissedRecitationAnalysis[] = [];
    for (const student of students) {
      if (!student || student.isDeleted) continue;
      if (selectedCircleId === 'none' && student.circleId) continue;
      if (selectedCircleId !== 'all' && selectedCircleId !== 'none' && student.circleId !== selectedCircleId) continue;

      const circleTracks = student.circleId && getCircleTracks ? getCircleTracks(student.circleId) : undefined;
      const analysis = analyzeStudentMissedRecitationForDate({
        student,
        selectedDate,
        attendanceRecords,
        globalCircleSettings,
        circleTracks,
        includeUnrecordedAttendance: includeUnrecorded,
      });
      if (analysis) result.push(analysis);
    }
    return result;
  }, [students, selectedCircleId, selectedDate, attendanceRecords, globalCircleSettings, getCircleTracks, includeUnrecorded]);

  const missedCountsByTrack = useMemo(() => {
    let memorization = 0;
    let cumulative = 0;
    let review = 0;
    for (const item of allCircleMissedStudents) {
      if (item.missedTracks.some(t => t.key === 'memorization')) memorization += 1;
      if (item.missedTracks.some(t => t.key === 'cumulative')) cumulative += 1;
      if (item.missedTracks.some(t => t.key === 'review')) review += 1;
    }
    return {
      all: allCircleMissedStudents.length,
      memorization,
      cumulative,
      review,
    };
  }, [allCircleMissedStudents]);

  const filteredMissedStudents = useMemo(() => {
    if (missedTrackFilter === 'all') return allCircleMissedStudents;
    return allCircleMissedStudents.filter(item =>
      item.missedTracks.some(t => t.key === missedTrackFilter),
    );
  }, [allCircleMissedStudents, missedTrackFilter]);

  const isMissedMode = statusFilter === 'missed';
  const activeCount = isMissedMode ? filteredMissedStudents.length : absentStudents.length;

  const handleToggleSelect = (id: string) => {
    setSelectedIds(prev => (prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]));
  };

  const handleSelectAll = () => {
    const activeIds = isMissedMode
      ? filteredMissedStudents.map(item => item.student.id)
      : absentStudents.map(item => item.student.id);
    if (selectedIds.length === activeIds.length && activeIds.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(activeIds);
    }
  };

  // Live preview of the first selected student's personalized missed-recitation message
  const sampleMissedPreview = useMemo(() => {
    if (!isMissedMode || selectedIds.length === 0) return null;
    const first = filteredMissedStudents.find(item => selectedIds.includes(item.student.id));
    if (!first) return null;
    const circleName =
      (first.student.circleId && circles?.find(c => c.id === first.student.circleId)?.name) || '';
    return {
      studentName: first.student.fullName,
      message: formatMissedRecitationMessage({
        template: missedRecitationTemplate,
        studentName: first.student.fullName,
        dayName,
        selectedDate,
        circleName,
        missedTracks: first.missedTracks,
      }),
    };
  }, [isMissedMode, selectedIds, filteredMissedStudents, circles, missedRecitationTemplate, dayName, selectedDate]);

  const prepareMessages = () => {
    const items: any[] = [];

    if (isMissedMode) {
      const targets = filteredMissedStudents.filter(item => selectedIds.includes(item.student.id));
      targets.forEach(({ student: s, missedTracks }) => {
        const circleObj = s.circleId && circles ? circles.find(c => c.id === s.circleId) : null;
        const circleName = circleObj ? circleObj.name : '';

        const message = formatMissedRecitationMessage({
          template: missedRecitationTemplate,
          studentName: s.fullName,
          dayName,
          selectedDate,
          circleName,
          missedTracks,
        });

        if (s.phone && s.receiveMessages) {
          items.push({
            phone: s.phone,
            message,
            recipientName: s.fullName,
            type: 'missed_recitation',
            attendanceStatus: 'missed_recitation',
            circleName,
          });
        }
        if (s.guardianPhone && s.guardianReceiveMessages) {
          items.push({
            phone: s.guardianPhone,
            message,
            recipientName: `ولي أمر ${s.fullName}`,
            type: 'missed_recitation',
            attendanceStatus: 'missed_recitation',
            circleName,
          });
        }
      });

      onSend(items);
      return;
    }

    const targets = absentStudents.filter(item => selectedIds.includes(item.student.id));
    targets.forEach(({ student: s, recordStatus }) => {
      const circleObj = s.circleId && circles ? circles.find(c => c.id === s.circleId) : null;
      const circleName = circleObj ? circleObj.name : '';

      const defaultUnexcused = 'السلام عليكم ورحمة الله وبركاته\nنفيدكم بأن الطالب/ة {name} كان غائباً اليوم {day}. نرجو الاهتمام والتواصل مع الإدارة في حال وجود عذر.';
      const defaultExcused = 'السلام عليكم ورحمة الله وبركاته\nنفيدكم بتسجيل غياب الطالب/ة {name} بعذر اليوم {day} الموافق {date}. نسأل الله له التوفيق والسداد.';

      const baseTemplate =
        recordStatus === 'excused'
          ? (excusedTemplate && excusedTemplate.trim() ? excusedTemplate : defaultExcused)
          : (template && template.trim() ? template : defaultUnexcused);

      const message = baseTemplate
        .replace(/{name}|{الاسم}/g, s.fullName)
        .replace(/{day}|{اليوم}|{dayName}/g, dayName)
        .replace(/{date}|{التاريخ}/g, selectedDate)
        .replace(/{circle}|{الحلقة}/g, circleName);

      if (s.phone && s.receiveMessages) {
        items.push({
          phone: s.phone,
          message,
          recipientName: s.fullName,
          type: 'attendance',
          attendanceStatus: recordStatus,
          circleName,
        });
      }
      if (s.guardianPhone && s.guardianReceiveMessages) {
        items.push({
          phone: s.guardianPhone,
          message,
          recipientName: `ولي أمر ${s.fullName}`,
          type: 'attendance',
          attendanceStatus: recordStatus,
          circleName,
        });
      }
    });

    onSend(items);
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-4 sm:p-5 space-y-4 text-right" dir="rtl">
      {/* Date Navigation Bar */}
      <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Calendar size={18} className="text-amber-600 shrink-0" />
          <div>
            <div className="text-xs font-black text-slate-800 flex items-center gap-2">
              <span>{isMissedMode ? `متابعة التسميع ليوم ${dayName}` : `غياب يوم ${dayName}`}</span>
              {isToday ? (
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">اليوم</span>
              ) : (
                <button
                  type="button"
                  onClick={handleToday}
                  className="px-2 py-0.5 rounded-full bg-indigo-100 hover:bg-indigo-200 text-indigo-700 text-[10px] font-bold transition-all cursor-pointer"
                >
                  العودة لليوم
                </button>
              )}
            </div>
            <div className="text-[11px] text-slate-500 font-medium">{formattedDate} ({selectedDate})</div>
          </div>
        </div>

        {/* Circle Filter, Date Selector & Arrow Buttons */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto justify-end">
          {circles && circles.length > 0 && (
            <div className="flex items-center gap-1.5 bg-white border border-slate-200/90 rounded-xl px-3 h-9 shadow-2xs focus-within:ring-2 focus-within:ring-amber-500 w-full sm:w-auto">
              <Filter size={13} className="text-amber-600 shrink-0" />
              <select
                value={selectedCircleId}
                onChange={(e) => {
                  setSelectedCircleId(e.target.value);
                  setSelectedIds([]);
                }}
                className="bg-transparent text-slate-800 text-xs font-bold focus:outline-none cursor-pointer w-full sm:w-auto"
              >
                <option value="all">جميع الحلقات</option>
                <option value="none">غير مسجل بحلقة</option>
                {circles.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-center gap-1.5 w-full sm:w-auto flex-nowrap">
            <button
              type="button"
              onClick={handlePrevDay}
              title="اليوم السابق"
              className="h-9 px-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 hover:border-slate-300 text-slate-700 transition-all flex items-center justify-center gap-1 text-xs font-bold cursor-pointer shadow-2xs shrink-0"
            >
              <ChevronRight size={16} />
              <span className="hidden md:inline">اليوم السابق</span>
            </button>

            <div className="relative flex-1 sm:flex-none flex items-center min-w-0">
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  if (e.target.value) {
                    setSelectedDate(e.target.value);
                    setSelectedIds([]);
                  }
                }}
                className="w-full sm:w-auto h-9 bg-white border border-slate-200 text-slate-800 text-xs font-bold rounded-xl px-2.5 focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-2xs cursor-pointer text-center"
              />
            </div>

            <button
              type="button"
              onClick={handleNextDay}
              title="اليوم التالي"
              className="h-9 px-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 hover:border-slate-300 text-slate-700 transition-all flex items-center justify-center gap-1 text-xs font-bold cursor-pointer shadow-2xs shrink-0"
            >
              <span className="hidden md:inline">اليوم التالي</span>
              <ChevronLeft size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Main Filter Bar: Absences + Missed Recitation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <h2 className="text-sm sm:text-base font-extrabold text-slate-800">
            {isMissedMode ? `لم يُسمّعوا المقرر (${activeCount})` : `طلاب الغياب (${activeCount})`}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {isMissedMode
              ? 'تُجهّز رسالة كل طالب تلقائياً بالمقرر الذي لم يُنجزه فقط مع نص مقرر ذلك اليوم.'
              : (
                <>
                  إرسال رسائل التنبيه لأولياء الأمور بتاريخ:{' '}
                  <span className="font-bold text-slate-700">{selectedDate}</span>
                </>
              )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center bg-slate-100 p-1 rounded-xl gap-1">
            <button
              type="button"
              onClick={() => {
                setStatusFilter('all');
                setSelectedIds([]);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer tabular-nums ${
                statusFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              الغياب ({allCircleAbsentStudents.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setStatusFilter('absent');
                setSelectedIds([]);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer tabular-nums ${
                statusFilter === 'absent'
                  ? 'bg-white text-rose-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              بدون عذر ({unexcusedCount})
            </button>
            <button
              type="button"
              onClick={() => {
                setStatusFilter('excused');
                setSelectedIds([]);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer tabular-nums ${
                statusFilter === 'excused'
                  ? 'bg-white text-amber-800 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              بعذر ({excusedCount})
            </button>
            <button
              type="button"
              onClick={() => {
                setStatusFilter('missed');
                setSelectedIds([]);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1.5 tabular-nums ${
                statusFilter === 'missed'
                  ? 'bg-[#064E3B] text-white shadow-2xs'
                  : 'text-[#064E3B] hover:bg-white/70'
              }`}
            >
              <BookOpen size={13} />
              <span>لم يُسمّع المقرر ({missedCountsByTrack.all})</span>
            </button>
          </div>

          {activeCount > 0 && (
            <button
              type="button"
              onClick={handleSelectAll}
              className="text-xs font-bold text-indigo-600 hover:bg-indigo-50 px-3 py-1.5 rounded-lg transition-all cursor-pointer"
            >
              {selectedIds.length === activeCount ? 'إلغاء الكل' : 'تحديد الكل'}
            </button>
          )}
        </div>
      </div>

      {/* Sub-filter bar for Missed Recitation Tracks (All / Memorization / Cumulative / Old Review) */}
      {isMissedMode && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-[#FAF9F6] border border-slate-200/80 rounded-xl px-3 py-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'كل المقررات', count: missedCountsByTrack.all },
                { id: 'memorization', label: 'لم يُسمّع الحفظ', count: missedCountsByTrack.memorization },
                { id: 'cumulative', label: 'لم يُسمّع التراكمي', count: missedCountsByTrack.cumulative },
                { id: 'review', label: 'لم يُسمّع القديم', count: missedCountsByTrack.review },
              ] as const
            ).map((opt) => {
              const active = missedTrackFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setMissedTrackFilter(opt.id);
                    setSelectedIds([]);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer tabular-nums ${
                    active
                      ? 'bg-[#064E3B] text-white'
                      : 'bg-white border border-slate-200 text-slate-700 hover:border-[#064E3B]/40'
                  }`}
                >
                  {opt.label}{' '}
                  <span className={active ? 'text-emerald-200 font-mono' : 'text-slate-400 font-mono'}>
                    ({opt.count})
                  </span>
                </button>
              );
            })}
          </div>

          <label className="inline-flex items-center gap-2 text-[11px] font-bold text-slate-600 cursor-pointer select-none shrink-0">
            <input
              type="checkbox"
              checked={includeUnrecorded}
              onChange={(e) => {
                setIncludeUnrecorded(e.target.checked);
                setSelectedIds([]);
              }}
              className="rounded border-slate-300 text-[#064E3B] focus:ring-[#064E3B] cursor-pointer"
            />
            <span>تضمين غير المحضّرين اليوم</span>
          </label>
        </div>
      )}

      {/* Student Cards Grid */}
      {isMissedMode ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {filteredMissedStudents.map(({ student: s, missedTracks, attendanceStatus }) => {
            const circleName = s.circleId && circles ? circles.find(c => c.id === s.circleId)?.name : null;
            const isSelected = selectedIds.includes(s.id);
            const attLabel =
              attendanceStatus === 'present'
                ? 'حاضر'
                : attendanceStatus === 'late'
                  ? 'متأخر'
                  : 'غير محضّر';

            return (
              <div
                key={s.id}
                onClick={() => handleToggleSelect(s.id)}
                className={`p-3 rounded-xl border transition-all cursor-pointer space-y-2 ${
                  isSelected
                    ? 'border-[#064E3B] bg-emerald-50/40 shadow-2xs'
                    : 'border-slate-200/80 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                        isSelected ? 'bg-[#064E3B] text-white' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {(s?.fullName || 'ط').charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-slate-900 truncate">{s.fullName}</div>
                      <div className="text-[10px] font-bold text-slate-500 truncate mt-0.5">
                        <span className="text-[#064E3B]">{attLabel}</span>
                        {circleName && (
                          <>
                            <span className="text-slate-300" aria-hidden="true"> · </span>
                            <span>{circleName}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  {isSelected && <CheckCircle size={16} className="text-[#064E3B] shrink-0 mt-0.5" />}
                </div>

                {/* Only the missed tracks & their required curriculum for selectedDate */}
                <div className="pt-2 border-t border-slate-100 space-y-1">
                  {missedTracks.map((tr) => (
                    <div key={tr.key} className="text-[11px] leading-snug">
                      <span className="font-black text-rose-700">{tr.label}:</span>{' '}
                      <span className="text-slate-700 font-medium">{tr.expectedText}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
          {absentStudents.map(({ student: s, recordStatus }) => {
            const circleName = s.circleId && circles ? circles.find(c => c.id === s.circleId)?.name : null;

            return (
              <div
                key={s.id}
                onClick={() => handleToggleSelect(s.id)}
                className={`p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                  selectedIds.includes(s.id) ? 'border-amber-500 bg-amber-50/60 shadow-2xs' : 'border-slate-200/70 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs ${
                    selectedIds.includes(s.id) ? 'bg-amber-500 text-white' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {(s?.fullName || 'ط').charAt(0)}
                  </div>
                  <div>
                    <div className="text-xs font-extrabold text-slate-800">{s.fullName}</div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[10px] font-bold">
                      <span className={recordStatus === 'excused' ? 'text-amber-700' : 'text-rose-700'}>
                        {recordStatus === 'excused' ? 'غائب بعذر' : 'غائب بدون عذر'}
                      </span>
                      {circleName && (
                        <>
                          <span className="text-slate-300" aria-hidden="true">·</span>
                          <span className="text-indigo-700">{circleName}</span>
                        </>
                      )}
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span className="text-slate-400 font-mono tracking-tighter uppercase">{s.id}</span>
                    </div>
                  </div>
                </div>
                {selectedIds.includes(s.id) && <CheckCircle size={16} className="text-amber-500 shrink-0" />}
              </div>
            );
          })}
        </div>
      )}

      {/* Live preview of the generated personalized missed-recitation message */}
      {sampleMissedPreview && (
        <div className="rounded-xl border border-emerald-200/90 bg-[#FAF9F6] p-3.5 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-bold text-[#064E3B]">
            <span>معاينة الرسالة المُولَّدة للطالب: {sampleMissedPreview.studentName}</span>
            <span className="text-slate-500 font-medium">تُخصَّص تلقائياً لكل طالب</span>
          </div>
          <p className="text-xs text-slate-800 whitespace-pre-wrap leading-relaxed bg-white border border-slate-200/80 rounded-lg p-3">
            {sampleMissedPreview.message}
          </p>
        </div>
      )}

      {activeCount === 0 && (
        <div className="p-8 text-center text-slate-400 bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
          {isMissedMode ? (
            <BookOpen size={32} className="mx-auto mb-2 opacity-40 text-slate-400" />
          ) : (
            <Clock size={32} className="mx-auto mb-2 opacity-40 text-slate-400" />
          )}
          <p className="text-xs font-bold">
            {isMissedMode
              ? `لا يوجد طلاب غير منجزين لهذا المقرر في تاريخ (${selectedDate}).`
              : `لا يوجد طلاب مطابقين للفلتر في هذا التاريخ (${selectedDate}).`}
          </p>
        </div>
      )}

      <button
        type="button"
        disabled={selectedIds.length === 0}
        onClick={prepareMessages}
        className={`w-full py-2.5 rounded-xl font-extrabold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
          selectedIds.length > 0
            ? isMissedMode
              ? 'bg-[#064E3B] text-white hover:bg-emerald-900 shadow-2xs'
              : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-2xs'
            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
        }`}
      >
        <Send size={15} />
        <span>
          {isMissedMode
            ? `جدولة إرسال رسائل عدم إنجاز المقرر (${selectedIds.length})`
            : `جدولة إرسال الرسائل (${selectedIds.length})`}
        </span>
      </button>
    </div>
  );
}

function AchievementReports({ students, circles, attendanceRecords, onSend, weeklyTemplate, monthlyTemplate, monthlyMessageExcellent, monthlyMessageGood, monthlyMessageWeak, activeTrackingYear, activeTrackingMonth, calculateStudentStats }: { 
  students: Student[], 
  circles: Circle[], 
  attendanceRecords?: any[],
  onSend: (items: any[]) => void,
  weeklyTemplate: string,
  monthlyTemplate?: string,
  monthlyMessageExcellent?: string,
  monthlyMessageGood?: string,
  monthlyMessageWeak?: string,
  activeTrackingYear?: number,
  activeTrackingMonth?: number,
  calculateStudentStats: (student: Student, period: "daily" | "week" | "month" | "year", options?: { year?: number; month?: number; week?: number; date?: string }) => any;
}) {
  const [selectedCircleId, setSelectedCircleId] = useState<string>('all');
  const [reportType, setReportType] = useState<'weekly' | 'monthly'>('weekly');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedMonth, setSelectedMonth] = useState<number>(activeTrackingMonth ?? 0);
  const [selectedWeek, setSelectedWeek] = useState<number>(() => getCurrentAcademicWeek(activeTrackingYear, activeTrackingMonth));
  const selectedYear = activeTrackingYear ?? 1447;
  
  const filteredStudents = selectedCircleId === 'all' 
    ? students 
    : students.filter(s => s.circleId === selectedCircleId);

  const handleSelectAll = () => {
    if (selectedIds.length === filteredStudents.length) setSelectedIds([]);
    else setSelectedIds(filteredStudents.map(s => s.id));
  };

  const handleSend = () => {
    const targets = filteredStudents.filter(s => selectedIds.includes(s.id));
    const items: any[] = [];
    
    // We already have selectedYear, selectedMonth
    const currentSchoolWeeks = getSchoolWeeksInMonth(selectedYear, selectedMonth);

    const clamp = (val: number) => Math.max(0, Math.min(100, Math.round(val)));
    const calcScore = (amount: number, total: number, mistakes: number) => {
        const base = (amount / (total || 1)) * 100;
        if (total === 0) return amount > 0 ? clamp(100 - mistakes * 5) : null;
        return clamp(base - mistakes * 5);
    };

    const studentStats = students.map(s => {
      const stats = calculateStudentStats(s, reportType === 'monthly' ? 'month' : 'week', {
        year: selectedYear,
        month: selectedMonth,
        week: selectedWeek
      });

      const studPeriod = s.period || circles.find(c => c.id === s.circleId)?.period || 'عصر';
      return {
        studentId: s.id,
        circleId: s.circleId,
        period: studPeriod,
        finalPercentage: stats.overall,
        totalMemAmount: stats.totalMemAmount, 
        totalCumAmount: stats.totalCumAmount, 
        totalRevAmount: stats.totalRevAmount,
        totalMemTarget: stats.totalMemTarget, 
        totalCumTarget: stats.totalCumTarget, 
        totalRevTarget: stats.totalRevTarget,
        positiveNotes: stats.positiveNotes || 0, 
        negativeNotes: stats.negativeNotes || 0, 
        absencesCount: stats.absentCount || 0,
        presentCount: stats.presentCount || 0,
        lateCount: stats.lateCount || 0,
        excusedCount: stats.excusedCount || 0,
        purePresentCount: stats.purePresentCount || 0
      };
    });

    const sortedGlobal = [...studentStats].sort((a, b) => b.finalPercentage - a.finalPercentage);
    const getGlobalRank = (id: string) => {
      const student = sortedGlobal.find(s => s.studentId === id);
      if (!student) return 0;
      // Equaled scores get same rank via findIndex
      return sortedGlobal.findIndex(s => s.finalPercentage === student.finalPercentage) + 1;
    };
    const getPeriodRank = (id: string, periodVal: string) => {
      const periodStudents = sortedGlobal.filter(s => s.period === periodVal);
      const student = periodStudents.find(s => s.studentId === id);
      if (!student) return 0;
      return periodStudents.findIndex(s => s.finalPercentage === student.finalPercentage) + 1;
    };
    const getPeriodTotal = (periodVal: string) => sortedGlobal.filter(s => s.period === periodVal).length;

    const getCircleRank = (id: string, circleId: string) => {
      const circleStudents = sortedGlobal.filter(s => s.circleId === circleId);
      const student = circleStudents.find(s => s.studentId === id);
      if (!student) return 0;
      return circleStudents.findIndex(s => s.finalPercentage === student.finalPercentage) + 1;
    };
    const getCircleTotal = (circleId: string) => sortedGlobal.filter(s => s.circleId === circleId).length;

    targets.forEach(s => {
      const stats = studentStats.find(st => st.studentId === s.id)!;
      const studPeriod = stats.period || 'عصر';
      const periodName = studPeriod === 'عصر' ? 'العصر' : (studPeriod === 'مغرب' ? 'المغرب' : studPeriod);
      
      const completionPercentage = stats.finalPercentage;
      const memTotal = stats.totalMemAmount;
      const revTotal = stats.totalRevAmount;
      const cumTotal = stats.totalCumAmount;
      const memTargetTotal = stats.totalMemTarget;
      const revTargetTotal = stats.totalRevTarget;
      const cumTargetTotal = stats.totalCumTarget;
      const positiveNotes = stats.positiveNotes;
      const negativeNotes = stats.negativeNotes;
      const absencesCount = stats.absencesCount;

      const circleRank = getCircleRank(s.id, s.circleId);
      const totalCircleStudents = getCircleTotal(s.circleId);
      const periodRank = getPeriodRank(s.id, studPeriod);
      const totalPeriodStudents = getPeriodTotal(studPeriod);
      const globalRank = getGlobalRank(s.id);
      const totalGlobalStudents = sortedGlobal.length;

      let monthlyMessage = '';
      if (completionPercentage >= 90) {
         monthlyMessage = (monthlyMessageExcellent || '').replace(/{name}/g, s.fullName);
      } else if (completionPercentage >= 50) {
         monthlyMessage = (monthlyMessageGood || '').replace(/{name}/g, s.fullName);
      } else {
         monthlyMessage = (monthlyMessageWeak || '').replace(/{name}/g, s.fullName);
      }

      const mNames = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
      const monthName = mNames[selectedMonth] || '';

      const period = reportType === 'weekly' ? 'هذا الأسبوع' : 'هذا الشهر';
      const defaultContent = `حفظ ${memTotal} أوجه، وتراكمي ${cumTotal} أوجه، ومراجعة ${revTotal} أوجه.` + 
        (positiveNotes > 0 || negativeNotes > 0 ? `\nالملاحظات الإيجابية خلال الفترة: ${positiveNotes}، والسلبية: ${negativeNotes}` : '');
      
      const activeTemplate = reportType === 'weekly' ? weeklyTemplate : (monthlyTemplate || weeklyTemplate);
      const message = activeTemplate
        .replace(/{name}/g, s.fullName)
        .replace(/{period}/g, period)
        .replace(/{content}/g, defaultContent)
        .replace(/{month_name}/g, monthName)
        .replace(/{target_memorization}/g, String(memTargetTotal))
        .replace(/{target_revision}/g, String(revTargetTotal))
        .replace(/{target_cumulative}/g, String(cumTargetTotal))
        .replace(/{actual_memorization}/g, String(memTotal))
        .replace(/{actual_revision}/g, String(revTotal))
        .replace(/{actual_cumulative}/g, String(cumTotal))
        .replace(/{memorization}/g, String(memTotal))
        .replace(/{revision}/g, String(revTotal))
        .replace(/{cumulative}/g, String(cumTotal))
        .replace(/{positive_notes}/g, String(positiveNotes))
        .replace(/{negative_notes}/g, String(negativeNotes))
        .replace(/{absences_count}/g, String(absencesCount))
        .replace(/{present_count}/g, String(stats.presentCount))
        .replace(/{late_count}/g, String(stats.lateCount))
        .replace(/{completion_percentage}/g, String(completionPercentage))
        .replace(/{circle_rank}/g, String(circleRank))
        .replace(/{total_circle_students}/g, String(totalCircleStudents))
        .replace(/{period_rank}/g, String(periodRank))
        .replace(/{total_period_students}/g, String(totalPeriodStudents))
        .replace(/{period_name}/g, periodName)
        .replace(/{global_rank}/g, String(globalRank))
        .replace(/{total_global_students}/g, String(totalGlobalStudents))
        .replace(/{monthly_message}/g, monthlyMessage);
      
      if (s.phone && s.receiveMessages) items.push({ phone: s.phone, message, recipientName: s.fullName, type: 'report' });
      if (s.guardianPhone && s.guardianReceiveMessages) items.push({ phone: s.guardianPhone, message, recipientName: `ولي أمر ${s.fullName}`, type: 'report' });
    });

    onSend(items);
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-4 sm:p-5 space-y-4">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 pb-3 border-b border-slate-100">
        <div>
          <h2 className="text-sm sm:text-base font-extrabold text-slate-800">تقارير الإنجاز</h2>
          <p className="text-xs text-slate-500 mt-0.5">إنشاء وإرسال ملخص إنجاز الطالب في الحفظ والمراجعة.</p>
        </div>
        <div className="flex bg-slate-100/90 p-1 rounded-lg">
          <button 
            onClick={() => setReportType('weekly')}
            className={`px-3 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${reportType === 'weekly' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600'}`}
          >تقرير أسبوعي</button>
          <button 
            onClick={() => setReportType('monthly')}
            className={`px-3 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${reportType === 'monthly' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600'}`}
          >تقرير شهري</button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        <div className="space-y-1">
          <label className="text-xs font-bold text-slate-600 block">اختيار الحلقة</label>
          <select 
            value={selectedCircleId}
            onChange={(e) => setSelectedCircleId(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200/80 px-3 py-2 rounded-lg text-xs font-bold focus:ring-2 focus:ring-indigo-500 transition-all outline-none"
          >
            <option value="all">كل الحلقات</option>
            {circles.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        {reportType === 'weekly' && (
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-600 block">اختيار الأسبوع</label>
            <select 
              value={selectedWeek}
              onChange={(e) => setSelectedWeek(Number(e.target.value))}
              className="w-full bg-slate-50 border border-slate-200/80 px-3 py-2 rounded-lg text-xs font-bold focus:ring-2 focus:ring-indigo-500 transition-all outline-none"
            >
              <option value={1}>الأسبوع 1</option>
              <option value={2}>الأسبوع 2</option>
              <option value={3}>الأسبوع 3</option>
              <option value={4}>الأسبوع 4</option>
            </select>
          </div>
        )}
        <div className="space-y-1">
          <label className="text-xs font-bold text-slate-600 block">اختيار الشهر</label>
          <select 
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(Number(e.target.value))}
            className="w-full bg-slate-50 border border-slate-200/80 px-3 py-2 rounded-lg text-xs font-bold focus:ring-2 focus:ring-indigo-500 transition-all outline-none"
          >
            {['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'].map((m, i) => (
              <option key={i} value={i}>{m}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="border-t border-slate-100 pt-3">
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-xs font-extrabold text-slate-800">تحديد الطلاب ({selectedIds.length})</h3>
          <button onClick={handleSelectAll} className="text-xs font-bold text-indigo-600 hover:underline">تحديد/إلغاء الكل</button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 max-h-[260px] overflow-y-auto p-1 no-scrollbar">
          {filteredStudents.map(s => (
            <div 
              key={s.id}
              onClick={() => setSelectedIds(prev => prev.includes(s.id) ? prev.filter(i => i !== s.id) : [...prev, s.id])}
              className={`p-2.5 rounded-lg border transition-all cursor-pointer flex items-center gap-2.5 ${
                selectedIds.includes(s.id) ? 'border-indigo-600 bg-indigo-50/70' : 'border-slate-200/70 hover:border-slate-300'
              }`}
            >
              <div className={`w-7 h-7 rounded-md flex items-center justify-center text-xs font-bold shrink-0 ${
                selectedIds.includes(s.id) ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
              }`}>
                {(s?.fullName || 'ط').charAt(0)}
              </div>
              <span className="text-xs font-extrabold text-slate-800 truncate">{s.fullName}</span>
            </div>
          ))}
        </div>
      </div>

      <button
        disabled={selectedIds.length === 0}
        onClick={handleSend}
        className={`w-full py-2.5 rounded-lg font-extrabold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
          selectedIds.length > 0 
            ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-2xs' 
            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
        }`}
      >
        <Send size={15} />
        <span>إرسال تقارير الإنجاز ({selectedIds.length})</span>
      </button>
    </div>
  );
}

function ScheduleMessaging({ 
  students, 
  circles, 
  onSend, 
  template,
  initialCircleId,
  initialSelectedStudentIds
}: { 
  students: Student[], 
  circles: Circle[], 
  onSend: (items: any[]) => void,
  template: string,
  initialCircleId?: string,
  initialSelectedStudentIds?: string[]
}) {
  const [selectedCircleId, setSelectedCircleId] = useState<string>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    if (initialCircleId) {
      setSelectedCircleId(initialCircleId);
    }
  }, [initialCircleId]);

  useEffect(() => {
    if (initialSelectedStudentIds && initialSelectedStudentIds.length > 0) {
      const matchCircleId = initialCircleId || 'all';
      const matchingIds = students
        .filter(s => (matchCircleId === 'all' || s.circleId === matchCircleId) && initialSelectedStudentIds.includes(s.id))
        .map(s => s.id);
      setSelectedIds(matchingIds.length > 0 ? matchingIds : initialSelectedStudentIds);
    } else {
      setSelectedIds([]);
    }
  }, [initialSelectedStudentIds, initialCircleId, students]);
  
  const filteredStudents = selectedCircleId === 'all' 
    ? students 
    : students.filter(s => s.circleId === selectedCircleId);

  const handleSelectAll = () => {
    if (selectedIds.length === filteredStudents.length) setSelectedIds([]);
    else setSelectedIds(filteredStudents.map(s => s.id));
  };

  const handleSend = () => {
    const targets = filteredStudents.filter(s => selectedIds.includes(s.id));
    const items: any[] = [];
    
    targets.forEach(s => {
      if (!s.weeklySchedule) return;

      let message = template.replace(/{name}/g, s.fullName);

      // Support generic full schedule replacement if they use {schedule}
      const scheduleText = Object.entries(s.weeklySchedule).map(([day, data]) => {
        const dayLabel = { sunday: 'الأحد', monday: 'الاثنين', tuesday: 'الثلاثاء', wednesday: 'الأربعاء', thursday: 'الخميس' }[day as any];
        return `${dayLabel}: ح (${data.memorization}) / ت (${data.cumulative}) / م (${data.revision})`;
      }).join('\n');
      
      message = message.replace(/{schedule}/g, scheduleText);

      // Replace individual day fields if used
      const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday'] as const;
      days.forEach(day => {
        const data = s.weeklySchedule![day];
        const mem = data ? data.memorization : 'لا يوجد';
        const cum = data ? data.cumulative : 'لا يوجد';
        const rev = data ? data.revision : 'لا يوجد';
        
        message = message.replace(new RegExp(`{${day}_memorization}`, 'g'), mem)
                        .replace(new RegExp(`{${day}_cumulative}`, 'g'), cum)
                        .replace(new RegExp(`{${day}_revision}`, 'g'), rev);
      });
      
      if (s.phone && s.receiveMessages) items.push({ phone: s.phone, message, recipientName: s.fullName, type: 'schedule' });
      if (s.guardianPhone && s.guardianReceiveMessages) items.push({ phone: s.guardianPhone, message, recipientName: `ولي أمر ${s.fullName}`, type: 'schedule' });
    });

    onSend(items);
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-4 sm:p-5 space-y-4">
      <div className="pb-3 border-b border-slate-100">
        <h2 className="text-sm sm:text-base font-extrabold text-slate-800">إرسال جداول الحفظ والمراجعة</h2>
        <p className="text-xs text-slate-500 mt-0.5">إرسال الجدول الأسبوعي لكل طالب لولي الأمر بشكل تلقائي.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1">
          <label className="text-xs font-bold text-slate-600 block">تصفية حسب الحلقة</label>
          <select 
            value={selectedCircleId}
            onChange={(e) => setSelectedCircleId(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200/80 px-3 py-2 rounded-lg text-xs font-bold focus:ring-2 focus:ring-indigo-500 transition-all outline-none"
          >
            <option value="all">كل الحلقات</option>
            {circles.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
      </div>

      <div className="border-t border-slate-100 pt-3">
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-xs font-extrabold text-slate-800">اختيار الطلاب ({selectedIds.length})</h3>
          <button onClick={handleSelectAll} className="text-xs font-bold text-indigo-600 hover:underline">تحديد/إلغاء الكل</button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 max-h-[260px] overflow-y-auto p-1 no-scrollbar">
          {filteredStudents.map(s => (
            <div 
              key={s.id}
              onClick={() => setSelectedIds(prev => prev.includes(s.id) ? prev.filter(i => i !== s.id) : [...prev, s.id])}
              className={`p-2.5 rounded-lg border transition-all cursor-pointer flex items-center gap-2.5 ${
                selectedIds.includes(s.id) ? 'border-indigo-600 bg-indigo-50/70' : 'border-slate-200/70 hover:border-slate-300'
              } ${!s.weeklySchedule ? 'opacity-40 cursor-not-allowed' : ''}`}
            >
              <div className={`w-7 h-7 rounded-md flex items-center justify-center text-xs font-bold shrink-0 ${
                selectedIds.includes(s.id) ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
              }`}>
                {(s?.fullName || 'ط').charAt(0)}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-extrabold text-slate-800 truncate">{s.fullName}</span>
                {!s.weeklySchedule && <span className="text-[9px] text-rose-500 font-bold">لا يوجد جدول</span>}
              </div>
            </div>
          ))}
        </div>
      </div>

      <button
        disabled={selectedIds.length === 0}
        onClick={handleSend}
        className={`w-full py-2.5 rounded-lg font-extrabold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
          selectedIds.length > 0 
            ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-2xs' 
            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
        }`}
      >
        <Send size={15} />
        <span>إرسال الجداول الأسبوعية ({selectedIds.length})</span>
      </button>
    </div>
  );
}

function HalaqatStats({ 
  circles, 
  students, 
  queue, 
  history 
}: { 
  circles: Circle[], 
  students: Student[], 
  queue: QueueItem[], 
  history: any[] 
}) {
  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-4 sm:p-5 space-y-4">
      <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
        <div className="bg-indigo-50 text-indigo-600 p-1.5 rounded-lg shrink-0">
          <Users size={17} />
        </div>
        <h2 className="text-sm sm:text-base font-extrabold text-slate-800">حالة الإرسال حسب الحلقات</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {circles.map(circle => {
          const circleStudents = students.filter(s => s.circleId === circle.id);
          const studentNames = circleStudents.map(s => s.fullName);
          
          const pending = queue.filter(item => item.status === 'pending' && studentNames.includes(item.recipientName.replace('ولي أمر ', ''))).length;
          const sent = history.filter(item => item.status === 'sent' && studentNames.includes(item.recipientName.replace('ولي أمر ', ''))).length;
          const failed = history.filter(item => item.status === 'failed' && studentNames.includes(item.recipientName.replace('ولي أمر ', ''))).length;

          return (
            <div key={circle.id} className="p-3 rounded-xl border border-slate-200/70 bg-slate-50/40 hover:bg-white hover:shadow-2xs transition-all">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <div className="text-xs font-extrabold text-slate-800">{circle.name}</div>
                  <div className="text-[10px] text-slate-500 font-bold">{circleStudents.length} طالب</div>
                </div>
                <div className={`w-2 h-2 rounded-full ${pending > 0 ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'}`} />
              </div>
              
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-white p-2 rounded-lg border border-slate-200/60">
                  <div className="text-[9px] text-slate-500 font-bold">قيد الانتظار</div>
                  <div className="text-xs font-extrabold text-amber-600">{pending}</div>
                </div>
                <div className="bg-white p-2 rounded-lg border border-slate-200/60">
                  <div className="text-[9px] text-slate-500 font-bold">تم الإرسال</div>
                  <div className="text-xs font-extrabold text-emerald-600">{sent}</div>
                </div>
              </div>

              {failed > 0 && (
                <div className="mt-2 flex items-center justify-center gap-1 bg-rose-50 py-0.5 rounded-md">
                  <AlertCircle size={10} className="text-rose-500" />
                  <span className="text-[9px] text-rose-600 font-bold">{failed} فشل إرسالهم</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SendingLogs({ history }: { history: any[] }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-4 sm:p-5 space-y-4">
      <div className="pb-3 border-b border-slate-100">
        <h2 className="text-sm sm:text-base font-extrabold text-slate-800">سجل الإرسال</h2>
        <p className="text-xs text-slate-500 mt-0.5">آخر 100 رسالة تم التعامل معها في النظام.</p>
      </div>

      <div className="space-y-2 overflow-y-auto max-h-[500px] pr-1 no-scrollbar">
        {history.length === 0 && (
          <div className="p-8 text-center text-slate-400 bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
            <MessageSquare size={36} className="mx-auto mb-2 opacity-40 text-slate-400" />
            <p className="text-xs font-bold">لا يوجد سجل إرسال حالياً.</p>
          </div>
        )}
        {history.map((item, idx) => (
          <div key={item.id + idx} className="p-3 bg-white rounded-lg border border-slate-200/70 flex items-center justify-between hover:border-indigo-200 transition-all">
            <div className="flex items-center gap-3">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold ${
                item.status === 'sent' ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'
              }`}>
                {item.status === 'sent' ? <CheckCircle size={16} /> : <XCircle size={16} />}
              </div>
              <div>
                <div className="text-xs font-extrabold text-slate-800">{item.recipientName}</div>
                <div className="text-[10px] text-slate-400 font-mono">{item.phone}</div>
              </div>
            </div>
            
            <div className="text-left flex flex-col items-end">
              <div className="text-[9px] font-bold text-slate-400 mb-0.5">
                {new Date(item.sentAt || item.failedAt).toLocaleTimeString('ar-SA')} - {new Date(item.sentAt || item.failedAt).toLocaleDateString('ar-SA-u-ca-islamic-umalqura')}
              </div>
              <div className={`text-[9px] font-extrabold px-2 py-0.5 rounded-md ${
                item.status === 'sent' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
              }`}>
                {item.status === 'sent' ? 'تم الإرسال بنجاح' : 'فشل الإرسال'}
              </div>
              {item.error && <p className="text-[9px] text-rose-500 mt-0.5 max-w-[180px] truncate">{item.error}</p>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function MessagingQueue({ queue, onClear }: { queue: QueueItem[], onClear: () => void }) {
  const pendingCount = queue.filter(i => i.status === 'pending').length;
  const sentCount = queue.filter(i => i.status === 'sent').length;
  const failedCount = queue.filter(i => i.status === 'failed').length;

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-4 sm:p-5 space-y-4">
      <div className="flex justify-between items-center pb-3 border-b border-slate-100">
        <div>
          <h2 className="text-sm sm:text-base font-extrabold text-slate-800">قائمة إرسال الرسائل</h2>
          <p className="text-xs text-slate-500 mt-0.5">متابعة حالة الرسائل في الصف التلقائي.</p>
        </div>
        <button 
          onClick={onClear}
          className="flex items-center gap-1.5 text-rose-600 font-bold hover:bg-rose-50 px-3 py-1.5 rounded-lg text-xs transition-all"
        >
          <Trash2 size={15} />
          <span>تفريغ القائمة</span>
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200/60 text-center">
          <div className="text-lg sm:text-xl font-black text-indigo-600">{pendingCount}</div>
          <div className="text-[10px] text-slate-500 font-bold">قيد الانتظار</div>
        </div>
        <div className="bg-emerald-50 p-2.5 rounded-lg border border-emerald-200/60 text-center">
          <div className="text-lg sm:text-xl font-black text-emerald-600">{sentCount}</div>
          <div className="text-[10px] text-emerald-700 font-bold">تم الإرسال</div>
        </div>
        <div className="bg-rose-50 p-2.5 rounded-lg border border-rose-200/60 text-center">
          <div className="text-lg sm:text-xl font-black text-rose-600">{failedCount}</div>
          <div className="text-[10px] text-rose-700 font-bold">فشل الإرسال</div>
        </div>
      </div>

      <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1 no-scrollbar">
        {queue.length === 0 && (
          <div className="p-8 text-center text-xs font-bold text-slate-400">لا توجد رسائل في القائمة حالياً.</div>
        )}
        {[...queue].reverse().map(item => (
          <div key={item.id} className="p-2.5 bg-slate-50/70 rounded-lg border border-slate-200/60 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`w-1.5 h-8 rounded-full ${
                item.status === 'sent' ? 'bg-emerald-500' :
                item.status === 'failed' ? 'bg-rose-500' :
                item.status === 'sending' ? 'bg-amber-500 animate-pulse' : 'bg-slate-300'
              }`} />
              <div>
                <div className="text-xs font-extrabold text-slate-800">{item.recipientName}</div>
                <div className="text-[10px] text-slate-500 font-mono">{item.phone}</div>
              </div>
            </div>
            <div className="text-left">
              <div className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-md ${
                item.status === 'sent' ? 'bg-emerald-100 text-emerald-700' :
                item.status === 'failed' ? 'bg-rose-100 text-rose-700' :
                item.status === 'sending' ? 'bg-amber-100 text-amber-700' : 'bg-slate-200 text-slate-600'
              }`}>
                {item.status === 'sent' ? 'تم الإرسال' :
                 item.status === 'failed' ? 'فشل' :
                 item.status === 'sending' ? 'جاري الإرسال' : 'انتظار'}
              </div>
              {item.error && <div className="text-[9px] text-rose-500 mt-0.5 max-w-[140px] truncate">{item.error}</div>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function CommunicationSettings({
  settings,
  onSave,
}: {
  settings: any;
  onSave: (s: any) => Promise<{ ok: boolean; syncedCloud: boolean; error?: string }>;
}) {
  const defaultSettings = {
    minDelay: 20000,
    maxDelay: 40000,
    adminPhone: '',
    templates: {
      digitalReportLink: 'السلام عليكم ورحمة الله وبركاته\n\nنرفق لكم رابط بوابة التقرير الرقمي الشامل لـ {name} لشهر {month_name}.\n\nالرابط: {link}\n\nنسأل الله له التوفيق والسداد.',
      attendance: '',
      excusedAttendance: 'السلام عليكم ورحمة الله وبركاته\nنفيدكم بتسجيل غياب الطالب/ة {name} بعذر اليوم {day} الموافق {date}. نسأل الله له التوفيق والسداد.',
      missedRecitation: DEFAULT_MISSED_RECITATION_TEMPLATE,
      schedule: '',
      report: '',
      monthlyReport: '',
      monthlyMessageExcellent: '',
      monthlyMessageGood: '',
      monthlyMessageWeak: ''
    }
  };

  const [localSettings, setLocalSettings] = useState(() => ({
    ...defaultSettings,
    ...settings,
    templates: {
      ...defaultSettings.templates,
      ...(settings?.templates || {})
    }
  }));
  const [isDirty, setIsDirty] = useState(false);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [saveFeedback, setSaveFeedback] = useState<{ text: string; detail?: string } | null>(null);
  const saveResetTimerRef = useRef<number | null>(null);

  // Keep form synced with asynchronously loaded server/cloud settings until user edits
  useEffect(() => {
    if (!isDirty && settings) {
      setLocalSettings({
        ...defaultSettings,
        ...settings,
        templates: {
          ...defaultSettings.templates,
          ...(settings?.templates || {})
        }
      });
    }
  }, [settings, isDirty]);

  useEffect(() => {
    return () => {
      if (saveResetTimerRef.current) window.clearTimeout(saveResetTimerRef.current);
    };
  }, []);

  const updateLocal = (updater: (prev: typeof localSettings) => typeof localSettings) => {
    setIsDirty(true);
    if (saveState === 'saved' || saveState === 'error') {
      setSaveState('idle');
    }
    setLocalSettings(updater);
  };

  const appendTemplateToken = (field: 'attendance' | 'excusedAttendance' | 'missedRecitation', token: string) => {
    updateLocal(prev => ({
      ...prev,
      templates: {
        ...prev.templates,
        [field]: `${prev.templates[field] || ''}${prev.templates[field] ? ' ' : ''}${token}`
      }
    }));
  };

  const handleSaveClick = async () => {
    if (saveState === 'saving') return;
    if (saveResetTimerRef.current) {
      window.clearTimeout(saveResetTimerRef.current);
      saveResetTimerRef.current = null;
    }
    setSaveState('saving');
    setSaveFeedback(null);

    const result = await onSave(localSettings);
    if (result.ok) {
      const nowStr = new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });
      setIsDirty(false);
      setSaveState('saved');
      setSaveFeedback({
        text: 'تم حفظ جميع الإعدادات وقوالب الرسائل بنجاح',
        detail: result.syncedCloud
          ? `تم التحديث والمزامنة السحابية الساعة ${nowStr}`
          : `تم حفظ التعديلات بنجاح الساعة ${nowStr}`,
      });
      saveResetTimerRef.current = window.setTimeout(() => {
        setSaveState('idle');
      }, 3200);
    } else {
      setSaveState('error');
      setSaveFeedback({
        text: 'تعذر حفظ الإعدادات، يرجى المحاولة مرة أخرى',
        detail: result.error,
      });
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-4 sm:p-5 space-y-6">
      <h2 className="text-sm sm:text-base font-extrabold text-slate-800 pb-3 border-b border-slate-100">إعدادات الرسائل والتلقائيات</h2>

      <div className="space-y-6">
        <div>
          <h3 className="text-xs font-extrabold text-indigo-700 mb-2.5 flex items-center gap-2">
            <div className="h-1 w-3 rounded-full bg-indigo-600" />
            رقم الإدارة (لاستلام نسخ من التقارير)
          </h3>
          <div className="space-y-2">
            <label className="text-[11px] font-bold text-slate-500">رقم الهاتف (مع مفتاح الدولة بدون +)</label>
            <input 
              type="text" 
              placeholder="مثال: 966500000000"
              value={localSettings.adminPhone}
              onChange={e => updateLocal(prev => ({ ...prev, adminPhone: e.target.value }))}
              className="w-full bg-slate-50 border border-slate-200/80 px-3 py-2 rounded-lg text-xs font-mono focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none" 
            />
          </div>
        </div>

        <div>
          <h3 className="text-xs font-extrabold text-indigo-700 mb-2.5 flex items-center gap-2">
            <div className="h-1 w-3 rounded-full bg-indigo-600" />
            فترات التأخير (لتجنب الحظر)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-500">أقل فترة انتظار (ميلي ثانية)</label>
              <input 
                type="number" 
                value={localSettings.minDelay}
                onChange={e => updateLocal(prev => ({ ...prev, minDelay: parseInt(e.target.value, 10) || 0 }))}
                className="w-full bg-slate-50 border border-slate-200/80 px-3 py-2 rounded-lg text-xs font-mono focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none" 
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-500">أقصى فترة انتظار (ميلي ثانية)</label>
              <input 
                type="number" 
                value={localSettings.maxDelay}
                onChange={e => updateLocal(prev => ({ ...prev, maxDelay: parseInt(e.target.value, 10) || 0 }))}
                className="w-full bg-slate-50 border border-slate-200/80 px-3 py-2 rounded-lg text-xs font-mono focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none" 
              />
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-xs font-extrabold text-indigo-700 mb-2.5 flex items-center gap-2">
            <div className="h-1 w-3 rounded-full bg-indigo-600" />
            قوالب الرسائل
          </h3>
          <div className="space-y-4">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold text-slate-500">قالب رسالة الغياب (بدون عذر)</label>
                <span className="text-[10px] text-indigo-600 font-bold">
                  متغير {`{day}`} متاح لاسم اليوم
                </span>
              </div>
              <textarea 
                value={localSettings.templates.attendance}
                onChange={e => updateLocal(prev => ({ ...prev, templates: { ...prev.templates, attendance: e.target.value } }))}
                placeholder="السلام عليكم ورحمة الله وبركاته\nنفيدكم بأن الطالب/ة {name} كان غائباً اليوم {day}. نرجو الاهتمام والتواصل مع الإدارة في حال وجود عذر."
                className="w-full bg-slate-50 border border-slate-200/80 px-3 py-2 rounded-lg text-xs h-24 resize-none focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none" 
              />
              <div className="flex flex-wrap gap-1.5 pt-1 text-[10px] text-slate-500">
                <span className="font-bold">المتغيرات المتاحة:</span>
                <button type="button" onClick={() => appendTemplateToken('attendance', '{day}')} className="bg-slate-100 hover:bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded font-mono font-bold cursor-pointer" title="إدراج اسم اليوم">{`{day}`}</button>
                <span className="text-slate-400">(اسم اليوم)</span>
                <button type="button" onClick={() => appendTemplateToken('attendance', '{name}')} className="bg-slate-100 hover:bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded font-mono font-bold cursor-pointer">{`{name}`}</button>
                <span className="text-slate-400">(اسم الطالب)</span>
                <button type="button" onClick={() => appendTemplateToken('attendance', '{date}')} className="bg-slate-100 hover:bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded font-mono font-bold cursor-pointer">{`{date}`}</button>
                <span className="text-slate-400">(التاريخ الكامل)</span>
                <button type="button" onClick={() => appendTemplateToken('attendance', '{circle}')} className="bg-slate-100 hover:bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded font-mono font-bold cursor-pointer">{`{circle}`}</button>
                <span className="text-slate-400">(اسم الحلقة)</span>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold text-amber-700">قالب رسالة الغياب بعذر</label>
                <span className="text-[10px] text-amber-700 font-bold">
                  يُستخدم تلقائياً عند إرسال رسالة لطالب مسجل «غائب بعذر»
                </span>
              </div>
              <textarea 
                value={localSettings.templates.excusedAttendance ?? ''}
                onChange={e => updateLocal(prev => ({ ...prev, templates: { ...prev.templates, excusedAttendance: e.target.value } }))}
                placeholder="السلام عليكم ورحمة الله وبركاته\nنفيدكم بتسجيل غياب الطالب/ة {name} بعذر اليوم {day} الموافق {date}. نسأل الله له التوفيق والسداد."
                className="w-full bg-amber-50/30 border border-amber-200/80 px-3 py-2 rounded-lg text-xs h-24 resize-none focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none" 
              />
              <div className="flex flex-wrap gap-1.5 pt-1 text-[10px] text-slate-500">
                <span className="font-bold">المتغيرات المتاحة:</span>
                {(['{day}', '{name}', '{date}', '{circle}'] as const).map(tok => (
                  <button
                    key={tok}
                    type="button"
                    onClick={() => appendTemplateToken('excusedAttendance', tok)}
                    className="bg-slate-100 hover:bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded font-mono font-bold cursor-pointer"
                  >
                    {tok}
                  </button>
                ))}
              </div>
            </div>

            {/* قالب رسالة عدم إنجاز المقرر اليومي */}
            <div className="space-y-1.5 p-3.5 rounded-xl bg-emerald-50/35 border border-emerald-200/80">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <label className="text-xs font-extrabold text-[#064E3B] flex items-center gap-1.5">
                  <BookOpen size={14} />
                  <span>قالب رسالة عدم إنجاز المقرر اليومي (حفظ / تراكمي / قديم)</span>
                </label>
                <span className="text-[10px] text-[#064E3B] font-bold">
                  يدرج تلقائياً المقرر الذي لم يُنجزه الطالب فقط
                </span>
              </div>
              <textarea
                value={localSettings.templates.missedRecitation ?? DEFAULT_MISSED_RECITATION_TEMPLATE}
                onChange={e => updateLocal(prev => ({ ...prev, templates: { ...prev.templates, missedRecitation: e.target.value } }))}
                placeholder={DEFAULT_MISSED_RECITATION_TEMPLATE}
                className="w-full bg-white border border-emerald-200 px-3 py-2.5 rounded-lg text-xs h-28 resize-y focus:ring-2 focus:ring-[#064E3B] outline-none leading-relaxed"
              />
              <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[10px] text-slate-600">
                <span className="font-bold">اضغط لإدراج متغير:</span>
                {[
                  { token: '{missed_details}', desc: 'تفاصيل المقرر الناقص ومقداره اليومي' },
                  { token: '{missed_tracks}', desc: 'أسماء المقررات الناقصة فقط' },
                  { token: '{name}', desc: 'اسم الطالب' },
                  { token: '{day}', desc: 'اليوم' },
                  { token: '{date}', desc: 'التاريخ' },
                  { token: '{circle}', desc: 'الحلقة' },
                ].map(v => (
                  <button
                    key={v.token}
                    type="button"
                    onClick={() => appendTemplateToken('missedRecitation', v.token)}
                    title={v.desc}
                    className="bg-white border border-emerald-200 hover:bg-emerald-100 text-[#064E3B] px-2 py-0.5 rounded font-mono font-bold cursor-pointer transition-colors"
                  >
                    {v.token}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-slate-500 leading-relaxed">
                مثال: إذا أنجز الطالب الحفظ والمراجعة ولم يُنجز التراكمي فقط، يستبدل النظام <code className="font-mono text-[#064E3B]">{`{missed_details}`}</code> بمقرر التراكمي ونص آياته المطلوبة عليه في ذلك اليوم فقط.
              </p>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-500">قالب جدول الحفظ</label>
              <textarea 
                value={localSettings.templates.schedule}
                onChange={e => updateLocal(prev => ({ ...prev, templates: { ...prev.templates, schedule: e.target.value } }))}
                className="w-full bg-slate-50 border border-slate-200/80 px-3 py-2 rounded-lg text-xs h-24 resize-none focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none" 
              />
            </div>
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-500">قالب تقرير الإنجاز الأسبوعي</label>
                <textarea 
                  value={localSettings.templates.report}
                  onChange={e => updateLocal(prev => ({ ...prev, templates: { ...prev.templates, report: e.target.value } }))}
                  className="w-full bg-slate-50 border border-slate-200/80 px-3 py-2 rounded-lg text-xs h-24 resize-none focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none" 
                  placeholder="السلام عليكم، تقرير إنجاز الطالب {name}..."
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-500">قالب تقرير الإنجاز الشهري</label>
                <textarea 
                  value={localSettings.templates.monthlyReport ?? ''}
                  onChange={e => updateLocal(prev => ({ ...prev, templates: { ...prev.templates, monthlyReport: e.target.value } }))}
                  className="w-full bg-slate-50 border border-slate-200/80 px-3 py-2 rounded-lg text-xs h-32 resize-none focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none" 
                  placeholder="السلام عليكم، تقرير الانجاز الشهري للطالب {name}..."
                />
                <p className="text-[10px] text-slate-400 leading-relaxed">
                  المتغيرات المتاحة: <code className="text-indigo-600 font-mono">{`{name}`}</code>, <code className="text-indigo-600 font-mono">{`{month_name}`}</code>, <code className="text-indigo-600 font-mono">{`{circle_rank}`}</code>, <code className="text-indigo-600 font-mono">{`{total_circle_students}`}</code>, <code className="text-indigo-600 font-mono">{`{period_rank}`}</code>, <code className="text-indigo-600 font-mono">{`{total_period_students}`}</code>, <code className="text-indigo-600 font-mono">{`{period_name}`}</code>, <code className="text-indigo-600 font-mono">{`{global_rank}`}</code>, <code className="text-indigo-600 font-mono">{`{total_global_students}`}</code>, <code className="text-indigo-600 font-mono">{`{monthly_message}`}</code>
                </p>
              </div>

              <div className="space-y-3 pt-3 border-t border-slate-100">
                <h4 className="text-xs font-extrabold text-slate-800">رسائل تقييم الأداء الشهري</h4>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-emerald-600">رسالة الأداء الممتاز (90% إلى 100%)</label>
                  <textarea 
                    value={localSettings.templates.monthlyMessageExcellent ?? ''}
                    onChange={e => updateLocal(prev => ({ ...prev, templates: { ...prev.templates, monthlyMessageExcellent: e.target.value } }))}
                    className="w-full bg-emerald-50/40 border border-emerald-200/70 px-3 py-2 rounded-lg text-xs h-20 resize-none focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none" 
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-amber-600">رسالة الأداء المتوسط / يحتاج تحسين (50% إلى 89%)</label>
                  <textarea 
                    value={localSettings.templates.monthlyMessageGood ?? ''}
                    onChange={e => updateLocal(prev => ({ ...prev, templates: { ...prev.templates, monthlyMessageGood: e.target.value } }))}
                    className="w-full bg-amber-50/40 border border-amber-200/70 px-3 py-2 rounded-lg text-xs h-20 resize-none focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none" 
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-rose-600">رسالة الأداء الضعيف (أقل من 50%)</label>
                  <textarea 
                    value={localSettings.templates.monthlyMessageWeak ?? ''}
                    onChange={e => updateLocal(prev => ({ ...prev, templates: { ...prev.templates, monthlyMessageWeak: e.target.value } }))}
                    className="w-full bg-rose-50/40 border border-rose-200/70 px-3 py-2 rounded-lg text-xs h-20 resize-none focus:bg-white focus:ring-2 focus:ring-rose-500 outline-none" 
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* رسالة تأكيد الحفظ المتحركة */}
        <AnimatePresence>
          {saveFeedback && (
            <motion.div
              key={saveState === 'error' ? 'save-err' : 'save-ok'}
              initial={{ opacity: 0, y: 8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 420, damping: 28 }}
              role="status"
              aria-live="polite"
              className={`rounded-xl border px-4 py-3 flex items-center gap-3 ${
                saveState === 'error'
                  ? 'bg-rose-50 border-rose-200 text-rose-800'
                  : 'bg-emerald-50 border-emerald-200 text-[#064E3B]'
              }`}
            >
              <motion.div
                initial={{ scale: 0.4, rotate: -25 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  saveState === 'error'
                    ? 'bg-rose-100 text-rose-700'
                    : 'bg-[#064E3B] text-white'
                }`}
              >
                {saveState === 'error' ? <AlertCircle size={17} /> : <CheckCircle2 size={18} />}
              </motion.div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-black">{saveFeedback.text}</div>
                {saveFeedback.detail && (
                  <div className="text-[11px] font-medium opacity-80 mt-0.5">
                    {saveFeedback.detail}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* زر الحفظ مع أنميشن تأكيد سلس */}
        <motion.button
          type="button"
          whileTap={{ scale: saveState === 'saving' ? 1 : 0.985 }}
          disabled={saveState === 'saving'}
          onClick={handleSaveClick}
          className={`relative w-full min-h-[46px] py-2.5 px-4 rounded-xl font-extrabold text-xs sm:text-sm shadow-sm transition-colors cursor-pointer flex items-center justify-center gap-2 overflow-hidden disabled:cursor-wait ${
            saveState === 'saved'
              ? 'bg-emerald-600 text-white'
              : saveState === 'error'
                ? 'bg-rose-600 hover:bg-rose-700 text-white'
                : 'bg-[#064E3B] hover:bg-emerald-900 text-white'
          }`}
        >
          {saveState === 'saved' && (
            <motion.span
              aria-hidden="true"
              initial={{ scale: 0.2, opacity: 0.45 }}
              animate={{ scale: 2.8, opacity: 0 }}
              transition={{ duration: 0.65, ease: 'easeOut' }}
              className="pointer-events-none absolute w-24 h-24 rounded-full bg-white/40"
            />
          )}

          <AnimatePresence mode="wait" initial={false}>
            {saveState === 'saving' ? (
              <motion.span
                key="saving"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="inline-flex items-center gap-2"
              >
                <Loader2 size={17} className="animate-spin" />
                <span>جاري حفظ الإعدادات والقوالب...</span>
              </motion.span>
            ) : saveState === 'saved' ? (
              <motion.span
                key="saved"
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ type: 'spring', stiffness: 480, damping: 24 }}
                className="inline-flex items-center gap-2"
              >
                <motion.span
                  initial={{ scale: 0, rotate: -40 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 520, damping: 18 }}
                  className="inline-flex"
                >
                  <CheckCircle2 size={18} />
                </motion.span>
                <span>تم الحفظ بنجاح</span>
              </motion.span>
            ) : (
              <motion.span
                key="idle"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="inline-flex items-center gap-2"
              >
                <Check size={17} />
                <span>
                  {isDirty ? 'حفظ جميع التعديلات' : 'حفظ جميع الإعدادات'}
                </span>
              </motion.span>
            )}
          </AnimatePresence>
        </motion.button>
      </div>
    </div>
  );
}
