import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  Bell,
  BellRing,
  Send,
  Users,
  UserCheck,
  Shield,
  Globe,
  Check,
  CheckCheck,
  Trash2,
  X,
  Volume2,
  VolumeX,
  Search,
  Sparkles,
  AlertTriangle,
  MessageSquare,
  MessagesSquare,
  ChevronDown,
  Zap
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { io as socketIO } from 'socket.io-client';
import { Teacher } from '../types';
import { apiFetch } from '../utils/api';
import {
  getNotificationPermissionState,
  getOrCreatePushDeviceId,
  isWebPushSupported,
  setServerPushMuted,
  syncAppIconBadge,
  syncPushSubscription,
} from '../utils/webPushClient';

export interface SiteNotificationMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  targetType: 'all' | 'teachers' | 'supervisors' | 'specific' | 'general_chat';
  recipientIds: string[];
  recipientNames: string[];
  title?: string;
  content: string;
  priority?: 'normal' | 'important' | 'urgent';
  createdAt: string;
  readBy: string[];
}

interface BellNotificationsSystemProps {
  activeUser: {
    id: string;
    fullName: string;
    username: string;
    role: 'teacher' | 'supervisor' | 'admin';
    isSuperAdmin?: boolean;
  };
  teachers: Teacher[];
}

const LOCAL_STORAGE_NOTIFS_KEY = 'sms_site_notifications_cache_v1';
const LOCAL_STORAGE_SOUND_MUTED_KEY = 'sms_site_notifications_muted';

/**
 * Synthesizes a clear, pleasant notification sound using Web Audio API
 * (works offline and online without requiring external MP3 assets).
 */
export function playNotificationChime(priority: 'normal' | 'important' | 'urgent' = 'normal') {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();

    const playTone = (
      freq: number,
      startTime: number,
      duration: number,
      peakGain = 0.22,
      type: OscillatorType = 'sine'
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.exponentialRampToValueAtTime(peakGain, startTime + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + duration);
    };

    const now = ctx.currentTime;
    if (priority === 'urgent') {
      playTone(659.25, now, 0.16, 0.26, 'triangle'); // E5
      playTone(880.0, now + 0.13, 0.16, 0.26, 'triangle'); // A5
      playTone(1046.5, now + 0.26, 0.35, 0.28, 'sine'); // C6
    } else if (priority === 'important') {
      playTone(587.33, now, 0.18, 0.24, 'sine'); // D5
      playTone(880.0, now + 0.14, 0.38, 0.25, 'sine'); // A5
    } else {
      playTone(523.25, now, 0.18, 0.2, 'sine'); // C5
      playTone(659.25, now + 0.12, 0.22, 0.22, 'sine'); // E5
      playTone(783.99, now + 0.24, 0.36, 0.2, 'sine'); // G5
    }

    setTimeout(() => {
      try {
        ctx.close();
      } catch (e) {}
    }, 1000);
  } catch (err) {
    // Ignore audio context restriction errors if user hasn't interacted yet
  }
}

export const BellNotificationsSystem: React.FC<BellNotificationsSystemProps> = ({
  activeUser,
  teachers
}) => {
  const isSupervisor =
    activeUser.role === 'supervisor' ||
    activeUser.role === 'admin' ||
    Boolean(activeUser.isSuperAdmin);

  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<SiteNotificationMessage[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_NOTIFS_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [isMuted, setIsMuted] = useState<boolean>(() => {
    return localStorage.getItem(LOCAL_STORAGE_SOUND_MUTED_KEY) === 'true';
  });

  // Active 5-second popup toasts
  const [activeToasts, setActiveToasts] = useState<SiteNotificationMessage[]>([]);
  const seenToastIdsRef = useRef<Set<string>>(new Set());
  const isInitialLoadDoneRef = useRef<boolean>(false);

  // Filter tabs inside the chat window
  const [activeFilter, setActiveFilter] = useState<'all' | 'unread' | 'specific' | 'general' | 'general_chat'>('all');

  // Supervisor Compose State (WhatsApp-style compact bottom bar + popovers)
  const [targetType, setTargetType] = useState<'all' | 'teachers' | 'supervisors' | 'specific' | 'general_chat'>('all');
  const [selectedRecipientIds, setSelectedRecipientIds] = useState<string[]>([]);
  const [recipientSearch, setRecipientSearch] = useState('');
  const [showRecipientDrawer, setShowRecipientDrawer] = useState(false);
  const [showTemplatesDrawer, setShowTemplatesDrawer] = useState(false);
  const [messageContent, setMessageContent] = useState('');
  const [priority, setPriority] = useState<'normal' | 'important' | 'urgent'>('normal');
  const [isSending, setIsSending] = useState(false);
  const [sendFeedback, setSendFeedback] = useState<string | null>(null);
  const [pushPermission, setPushPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    getNotificationPermissionState()
  );
  const [pushStatusNotice, setPushStatusNotice] = useState<string | null>(null);

  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const noticeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showTemporaryPushNotice = useCallback((msg: string) => {
    setPushStatusNotice(msg);
    if (noticeTimeoutRef.current) clearTimeout(noticeTimeoutRef.current);
    noticeTimeoutRef.current = setTimeout(() => {
      setPushStatusNotice(null);
    }, 4000);
  }, []);

  // Helper: Check if a notification targets the current logged-in user
  const isNotificationForCurrentUser = useCallback(
    (notif: SiteNotificationMessage): boolean => {
      if (!notif) return false;
      const myId = String(activeUser.id || '');
      const myUsername = String(activeUser.username || '').toLowerCase();

      if (notif.targetType === 'general_chat') return true;
      if (String(notif.senderId) === myId) return true;
      if (notif.targetType === 'all') return true;
      if (notif.targetType === 'teachers') {
        return activeUser.role === 'teacher';
      }
      if (notif.targetType === 'supervisors') {
        return (
          activeUser.role === 'supervisor' ||
          activeUser.role === 'admin' ||
          Boolean(activeUser.isSuperAdmin)
        );
      }
      if (notif.targetType === 'specific') {
        const recIds = Array.isArray(notif.recipientIds) ? notif.recipientIds.map(String) : [];
        return (
          recIds.includes(myId) ||
          (myUsername !== '' && recIds.some((r) => r.toLowerCase() === myUsername))
        );
      }
      return false;
    },
    [activeUser]
  );

  // Helper: Check if the current user should receive the 5-second popup toast
  const shouldTriggerToastForUser = useCallback(
    (notif: SiteNotificationMessage): boolean => {
      if (!notif) return false;
      const myId = String(activeUser.id || '');
      const myUsername = String(activeUser.username || '').toLowerCase();

      if (notif.targetType === 'general_chat') {
        // Avoid self-toast while chatting in general chat
        return String(notif.senderId) !== myId;
      }
      if (notif.targetType === 'all') return true;
      if (notif.targetType === 'teachers') {
        return activeUser.role === 'teacher' || String(notif.senderId) === myId;
      }
      if (notif.targetType === 'supervisors') {
        return (
          activeUser.role === 'supervisor' ||
          activeUser.role === 'admin' ||
          Boolean(activeUser.isSuperAdmin)
        );
      }
      if (notif.targetType === 'specific') {
        const recIds = Array.isArray(notif.recipientIds) ? notif.recipientIds.map(String) : [];
        return (
          recIds.includes(myId) ||
          (myUsername !== '' && recIds.some((r) => r.toLowerCase() === myUsername)) ||
          String(notif.senderId) === myId
        );
      }
      return false;
    },
    [activeUser]
  );

  // Trigger 5-second toast notification + sound
  const triggerIncomingNotificationToast = useCallback(
    (notif: SiteNotificationMessage) => {
      if (!notif || !notif.id) return;
      if (seenToastIdsRef.current.has(notif.id)) return;
      seenToastIdsRef.current.add(notif.id);

      if (!shouldTriggerToastForUser(notif)) return;

      if (!isMuted) {
        playNotificationChime(notif.priority || 'normal');
      }

      setActiveToasts((prev) => {
        if (prev.some((t) => t.id === notif.id)) return prev;
        return [notif, ...prev].slice(0, 3);
      });

      // Automatically dismiss after 5 seconds (5000ms)
      setTimeout(() => {
        setActiveToasts((prev) => prev.filter((t) => t.id !== notif.id));
      }, 5000);
    },
    [isMuted, shouldTriggerToastForUser]
  );

  // Save to localStorage cache whenever notifications update
  const updateNotificationsState = useCallback(
    (incomingList: SiteNotificationMessage[], checkNewToasts = false) => {
      if (!Array.isArray(incomingList)) return;
      const sorted = [...incomingList].sort(
        (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      );

      if (!isInitialLoadDoneRef.current) {
        sorted.forEach((n) => {
          if (n && n.id) seenToastIdsRef.current.add(n.id);
        });
        isInitialLoadDoneRef.current = true;
      } else if (checkNewToasts) {
        const nowMs = Date.now();
        sorted.forEach((n) => {
          if (n && n.id && !seenToastIdsRef.current.has(n.id)) {
            const ageMs = nowMs - new Date(n.createdAt || 0).getTime();
            if (ageMs < 30000) {
              triggerIncomingNotificationToast(n);
            } else {
              seenToastIdsRef.current.add(n.id);
            }
          }
        });
      }

      setNotifications(sorted);
      try {
        localStorage.setItem(LOCAL_STORAGE_NOTIFS_KEY, JSON.stringify(sorted));
      } catch {}
    },
    [triggerIncomingNotificationToast]
  );

  // Fetch notifications from server
  const fetchNotifications = useCallback(
    async (checkNewToasts = false) => {
      try {
        const res = await apiFetch('/api/notifications');
        if (res.ok) {
          const data = await res.json();
          if (data && Array.isArray(data.notifications)) {
            updateNotificationsState(data.notifications, checkNewToasts);
          }
        }
      } catch (err) {
        // Fallback to cached localStorage in offline mode
      }
    },
    [updateNotificationsState]
  );

  // Initial fetch + Socket.IO real-time listener + polling fallback + multi-tab sync
  useEffect(() => {
    try {
      const cached = localStorage.getItem(LOCAL_STORAGE_NOTIFS_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) {
          parsed.forEach((n: any) => {
            if (n?.id) seenToastIdsRef.current.add(String(n.id));
          });
        }
      }
    } catch {}

    fetchNotifications(false);

    const interval = setInterval(() => {
      fetchNotifications(true);
    }, 5000);

    let socket: any = null;
    try {
      socket = socketIO({
        transports: ['websocket', 'polling'],
        reconnection: true
      });

      socket.on('site-notification:new', (newNotif: SiteNotificationMessage) => {
        if (!newNotif || !newNotif.id) return;
        setNotifications((prev) => {
          const exists = prev.some((n) => n.id === newNotif.id);
          const next = exists ? prev : [newNotif, ...prev];
          try {
            localStorage.setItem(LOCAL_STORAGE_NOTIFS_KEY, JSON.stringify(next));
          } catch {}
          return next;
        });
        triggerIncomingNotificationToast(newNotif);
      });

      socket.on(
        'site-notification:read',
        ({ userId, notificationIds }: { userId: string; notificationIds: string[] | 'all' }) => {
          if (!userId) return;
          setNotifications((prev) => {
            const idSet = Array.isArray(notificationIds) ? new Set(notificationIds) : null;
            const next = prev.map((n) => {
              if (!idSet || idSet.has(n.id)) {
                const readList = Array.isArray(n.readBy) ? [...n.readBy] : [];
                if (!readList.includes(userId)) {
                  return { ...n, readBy: [...readList, userId] };
                }
              }
              return n;
            });
            try {
              localStorage.setItem(LOCAL_STORAGE_NOTIFS_KEY, JSON.stringify(next));
            } catch {}
            return next;
          });
        }
      );

      socket.on('site-notification:deleted', ({ id }: { id: string }) => {
        setNotifications((prev) => {
          const next =
            id === 'all'
              ? []
              : id === 'general_chat'
              ? prev.filter((n) => n.targetType !== 'general_chat')
              : id === 'announcements'
              ? prev.filter((n) => n.targetType === 'general_chat')
              : prev.filter((n) => n.id !== id);
          try {
            localStorage.setItem(LOCAL_STORAGE_NOTIFS_KEY, JSON.stringify(next));
          } catch {}
          return next;
        });
      });
    } catch (e) {}

    const handleStorageEvent = (e: StorageEvent) => {
      if (e.key === LOCAL_STORAGE_NOTIFS_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) {
            updateNotificationsState(parsed, true);
          }
        } catch {}
      }
    };
    window.addEventListener('storage', handleStorageEvent);

    return () => {
      clearInterval(interval);
      if (socket) socket.disconnect();
      window.removeEventListener('storage', handleStorageEvent);
    };
  }, [fetchNotifications, triggerIncomingNotificationToast, updateNotificationsState]);

  // Sync Web Push subscription silently on login/mount & handle deep-links from push notification clicks
  useEffect(() => {
    if (!activeUser.id) return;

    if (isMuted) {
      setServerPushMuted({ userId: activeUser.id, muted: true }).catch(() => {});
    } else if (isWebPushSupported() && getNotificationPermissionState() === 'granted') {
      syncPushSubscription({
        userId: activeUser.id,
        username: activeUser.username,
        role: activeUser.role,
        muted: false,
        requestPermission: false,
      })
        .then(() => setPushPermission(getNotificationPermissionState()))
        .catch(() => {});
    }

    // Handle ?openBell=general_chat|announcements from background push click
    try {
      const params = new URLSearchParams(window.location.search);
      const openBellParam = params.get('openBell');
      if (openBellParam === 'general_chat' || openBellParam === 'announcements') {
        setIsOpen(true);
        if (openBellParam === 'general_chat') {
          setActiveFilter('general_chat');
          if (isSupervisor) setTargetType('general_chat');
        } else {
          setActiveFilter('all');
        }
        params.delete('openBell');
        const nextSearch = params.toString();
        const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
        window.history.replaceState({}, '', nextUrl);
      }
    } catch {}

    // Listen for Service Worker postMessage when user taps a push notification while app is in background
    const handleSwMessage = (event: MessageEvent) => {
      if (event.data?.type === 'TAHBEER_OPEN_BELL') {
        setIsOpen(true);
        if (event.data.channel === 'general_chat') {
          setActiveFilter('general_chat');
          if (isSupervisor) setTargetType('general_chat');
        } else {
          setActiveFilter('all');
          if (isSupervisor) setTargetType('all');
        }
        fetchNotifications(false);
      }
    };

    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', handleSwMessage);
    }

    return () => {
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', handleSwMessage);
      }
      if (noticeTimeoutRef.current) clearTimeout(noticeTimeoutRef.current);
    };
  }, [activeUser.id, activeUser.username, activeUser.role, isMuted, isSupervisor, fetchNotifications]);

  // All selectable recipients (Teachers + Supervisors)
  const allRecipientsList = useMemo(() => {
    const list: Array<{
      id: string;
      fullName: string;
      role: 'teacher' | 'supervisor';
      period?: string;
      specialization?: string;
    }> = [];

    const seenIds = new Set<string>();
    teachers.forEach((t) => {
      if (!t || !t.id || seenIds.has(t.id)) return;
      seenIds.add(t.id);
      list.push({
        id: t.id,
        fullName: t.fullName || 'معلم بدون اسم',
        role: t.role === 'supervisor' ? 'supervisor' : 'teacher',
        period: t.period,
        specialization: t.specialization
      });
    });

    return list;
  }, [teachers]);

  const filteredRecipientsForPicker = useMemo(() => {
    const q = recipientSearch.trim().toLowerCase();
    if (!q) return allRecipientsList;
    return allRecipientsList.filter(
      (r) =>
        r.fullName.toLowerCase().includes(q) ||
        (r.period && r.period.toLowerCase().includes(q)) ||
        (r.specialization && r.specialization.toLowerCase().includes(q))
    );
  }, [allRecipientsList, recipientSearch]);

  // Visible notifications for current user (split cleanly into Announcements vs General Chat)
  const myNotifications = useMemo(() => {
    return notifications.filter((n) => {
      if (isSupervisor) return true;
      return isNotificationForCurrentUser(n);
    });
  }, [notifications, isSupervisor, isNotificationForCurrentUser]);

  const announcementMessages = useMemo(() => {
    return myNotifications.filter((n) => n.targetType !== 'general_chat');
  }, [myNotifications]);

  const generalChatMessages = useMemo(() => {
    return notifications.filter((n) => n.targetType === 'general_chat');
  }, [notifications]);

  // Unread announcements vs unread general chat
  const unreadAnnouncements = useMemo(() => {
    const myId = String(activeUser.id || '');
    return announcementMessages.filter((n) => {
      if (!isNotificationForCurrentUser(n)) return false;
      const readList = Array.isArray(n.readBy) ? n.readBy.map(String) : [];
      return !readList.includes(myId);
    });
  }, [announcementMessages, activeUser.id, isNotificationForCurrentUser]);

  const unreadGeneralChat = useMemo(() => {
    const myId = String(activeUser.id || '');
    return generalChatMessages.filter((n) => {
      const readList = Array.isArray(n.readBy) ? n.readBy.map(String) : [];
      return !readList.includes(myId);
    });
  }, [generalChatMessages, activeUser.id]);

  const unreadNotifications = useMemo(() => {
    return [...unreadAnnouncements, ...unreadGeneralChat];
  }, [unreadAnnouncements, unreadGeneralChat]);

  const unreadAnnouncementsCount = unreadAnnouncements.length;
  const unreadGeneralChatCount = unreadGeneralChat.length;
  const unreadCount = unreadAnnouncementsCount + unreadGeneralChatCount;

  // Sync iOS/Android/Desktop PWA Home Screen App Icon red badge with unreadCount
  useEffect(() => {
    syncAppIconBadge(unreadCount);
  }, [unreadCount]);

  const isGeneralChatView = activeFilter === 'general_chat';

  // Filtered messages inside the active view (chronological: oldest first -> newest at bottom like WhatsApp)
  const chronologicalMessages = useMemo(() => {
    const myId = String(activeUser.id || '');
    const sourceList = isGeneralChatView ? generalChatMessages : announcementMessages;
    const filtered = sourceList.filter((n) => {
      if (isGeneralChatView) return true;
      if (activeFilter === 'unread') {
        const readList = Array.isArray(n.readBy) ? n.readBy.map(String) : [];
        return !readList.includes(myId);
      }
      if (activeFilter === 'specific') {
        return n.targetType === 'specific';
      }
      if (activeFilter === 'general') {
        return n.targetType !== 'specific';
      }
      return true;
    });

    return [...filtered].sort(
      (a, b) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime()
    );
  }, [announcementMessages, generalChatMessages, isGeneralChatView, activeFilter, activeUser.id]);

  // Scroll to bottom when opening chat or receiving new messages
  useEffect(() => {
    if (isOpen && chatScrollRef.current) {
      const el = chatScrollRef.current;
      requestAnimationFrame(() => {
        el.scrollTop = el.scrollHeight;
      });
    }
  }, [isOpen, chronologicalMessages.length, activeFilter]);

  // Mark notifications as read
  const markNotificationsAsRead = useCallback(
    async (ids?: string[]) => {
      const myId = String(activeUser.id || '');
      if (!myId) return;

      const targetIds = ids || unreadNotifications.map((n) => n.id);
      if (targetIds.length === 0) return;

      const idSet = new Set(targetIds);
      setNotifications((prev) => {
        const next = prev.map((n) => {
          if (idSet.has(n.id)) {
            const readList = Array.isArray(n.readBy) ? [...n.readBy] : [];
            if (!readList.includes(myId)) {
              return { ...n, readBy: [...readList, myId] };
            }
          }
          return n;
        });
        try {
          localStorage.setItem(LOCAL_STORAGE_NOTIFS_KEY, JSON.stringify(next));
        } catch {}
        return next;
      });

      try {
        await apiFetch('/api/notifications/read', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: myId, notificationIds: targetIds })
        });
      } catch {}
    },
    [activeUser.id, unreadNotifications]
  );

  // Automatically mark unread messages in the CURRENTLY ACTIVE section as read shortly after opening
  useEffect(() => {
    if (!isOpen) return;
    const activeUnread = isGeneralChatView ? unreadGeneralChat : unreadAnnouncements;
    if (activeUnread.length > 0) {
      const timer = setTimeout(() => {
        markNotificationsAsRead(activeUnread.map((n) => n.id));
      }, 1200);
      return () => clearTimeout(timer);
    }
  }, [isOpen, isGeneralChatView, unreadGeneralChat, unreadAnnouncements, markNotificationsAsRead]);

  const handleEnableBackgroundPush = useCallback(async () => {
    const result = await syncPushSubscription({
      userId: activeUser.id,
      username: activeUser.username,
      role: activeUser.role,
      muted: false,
      requestPermission: true,
    });
    setPushPermission(getNotificationPermissionState());
    if (result.status === 'subscribed') {
      showTemporaryPushNotice('تم تفعيل إشعارات الجوال في الخلفية بنجاح.');
    } else if (result.status === 'denied') {
      showTemporaryPushNotice('تم حظر إذن الإشعارات من المتصفح — يمكنك تفعيله من إعدادات الموقع.');
    } else if (result.status === 'ios_needs_pwa') {
      showTemporaryPushNotice('لتفعيل إشعارات الخلفية على آيفون، أضف تحبير إلى الشاشة الرئيسية أولاً.');
    }
  }, [activeUser.id, activeUser.username, activeUser.role, showTemporaryPushNotice]);

  // Top Sound Button: controls BOTH in-app notification sound AND background Web Push notifications
  const toggleMute = async () => {
    const next = !isMuted;
    setIsMuted(next);
    localStorage.setItem(LOCAL_STORAGE_SOUND_MUTED_KEY, String(next));

    if (!next) {
      playNotificationChime('normal');
      const result = await syncPushSubscription({
        userId: activeUser.id,
        username: activeUser.username,
        role: activeUser.role,
        muted: false,
        requestPermission: true,
      });
      setPushPermission(getNotificationPermissionState());
      if (result.status === 'subscribed') {
        showTemporaryPushNotice('تم تفعيل الصوت وإشعارات الخلفية.');
      } else if (result.status === 'denied') {
        showTemporaryPushNotice('تم تفعيل الصوت (إشعارات المتصفح محظورة من الإعدادات).');
      } else if (result.status === 'ios_needs_pwa') {
        showTemporaryPushNotice('تم تفعيل الصوت — لإشعارات الخلفية على آيفون أضف الموقع للشاشة الرئيسية.');
      } else {
        showTemporaryPushNotice('تم تفعيل الصوت داخل الموقع.');
      }
    } else {
      await setServerPushMuted({ userId: activeUser.id, muted: true });
      showTemporaryPushNotice('تم كتم الصوت وإيقاف إشعارات الخلفية.');
    }
  };

  const toggleRecipientSelection = (id: string) => {
    setSelectedRecipientIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAllFilteredRecipients = () => {
    const filteredIds = filteredRecipientsForPicker.map((r) => r.id);
    const allSelected =
      filteredIds.length > 0 && filteredIds.every((id) => selectedRecipientIds.includes(id));

    if (allSelected) {
      setSelectedRecipientIds((prev) => prev.filter((id) => !filteredIds.includes(id)));
    } else {
      setSelectedRecipientIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
    }
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanText = messageContent.trim();
    if (!cleanText) return;

    const effectiveTargetType: SiteNotificationMessage['targetType'] = isSupervisor
      ? targetType
      : 'general_chat';

    if (isSupervisor && effectiveTargetType === 'specific' && selectedRecipientIds.length === 0) {
      setShowRecipientDrawer(true);
      setSendFeedback('⚠️ اختر معلماً واحداً على الأقل لإرسال الرسالة الخاصة.');
      setTimeout(() => setSendFeedback(null), 3500);
      return;
    }

    setIsSending(true);
    setSendFeedback(null);

    const recipientNames =
      effectiveTargetType === 'specific'
        ? allRecipientsList
            .filter((r) => selectedRecipientIds.includes(r.id))
            .map((r) => r.fullName)
        : [];

    const payload = {
      senderId: activeUser.id || 'admin',
      senderDeviceId: getOrCreatePushDeviceId(),
      senderName: activeUser.fullName || (isSupervisor ? 'المشرف العام' : 'معلم'),
      senderRole: activeUser.role || 'supervisor',
      targetType: effectiveTargetType,
      recipientIds: effectiveTargetType === 'specific' ? selectedRecipientIds : [],
      recipientNames,
      title: '',
      content: cleanText,
      priority: effectiveTargetType === 'general_chat' ? 'normal' : priority
    };

    try {
      const res = await apiFetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const data = await res.json();
        if (data?.notification) {
          triggerIncomingNotificationToast(data.notification);
        }
        if (Array.isArray(data?.notifications)) {
          updateNotificationsState(data.notifications, false);
        }
      } else {
        const errData = await res.json().catch(() => null);
        if (res.status === 403 && errData?.error) {
          setSendFeedback(errData.error);
          setTimeout(() => setSendFeedback(null), 3500);
          return;
        }
        throw new Error('Fallback to local');
      }
    } catch {
      const fallbackNotif: SiteNotificationMessage = {
        id: `NOTIF-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        ...payload,
        createdAt: new Date().toISOString(),
        readBy: [String(activeUser.id || 'admin')]
      };
      const updated = [fallbackNotif, ...notifications];
      updateNotificationsState(updated, false);
      triggerIncomingNotificationToast(fallbackNotif);
    } finally {
      setIsSending(false);
      setMessageContent('');
      setShowRecipientDrawer(false);
      setShowTemplatesDrawer(false);
    }
  };

  const handleDeleteNotification = async (id: string) => {
    setNotifications((prev) => {
      const next =
        id === 'all'
          ? []
          : id === 'general_chat'
          ? prev.filter((n) => n.targetType !== 'general_chat')
          : id === 'announcements'
          ? prev.filter((n) => n.targetType === 'general_chat')
          : prev.filter((n) => n.id !== id);
      try {
        localStorage.setItem(LOCAL_STORAGE_NOTIFS_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
    try {
      const qs = activeUser.id ? `?userId=${encodeURIComponent(activeUser.id)}` : '';
      await apiFetch(`/api/notifications/${id}${qs}`, { method: 'DELETE' });
    } catch {}
  };

  const formatChatTime = (isoStr: string) => {
    if (!isoStr) return '';
    try {
      const d = new Date(isoStr);
      const now = new Date();
      const isToday =
        d.getDate() === now.getDate() &&
        d.getMonth() === now.getMonth() &&
        d.getFullYear() === now.getFullYear();

      const timePart = d.toLocaleTimeString('ar-SA', {
        hour: '2-digit',
        minute: '2-digit'
      });

      if (isToday) return timePart;
      const datePart = d.toLocaleDateString('ar-SA', {
        month: 'short',
        day: 'numeric'
      });
      return `${datePart} • ${timePart}`;
    } catch {
      return '';
    }
  };

  const getTargetBadgeInfo = (notif: SiteNotificationMessage) => {
    if (notif.targetType === 'general_chat') {
      const isTeacherSender = String(notif.senderRole || '').toLowerCase() === 'teacher';
      return {
        label: isTeacherSender ? 'معلم' : 'مشرف',
        shortLabel: 'الشات العام',
        className: isTeacherSender
          ? 'bg-sky-50 text-sky-800 border-sky-200/80'
          : 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
        icon: <MessagesSquare size={11} />
      };
    }
    if (notif.targetType === 'all') {
      return {
        label: 'للجميع (معلمين وإداريين)',
        shortLabel: 'تعميم للجميع',
        className: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
        icon: <Globe size={11} />
      };
    }
    if (notif.targetType === 'teachers') {
      return {
        label: 'لجميع المعلمين',
        shortLabel: 'للمعلمين',
        className: 'bg-teal-50 text-teal-800 border-teal-200/80',
        icon: <Users size={11} />
      };
    }
    if (notif.targetType === 'supervisors') {
      return {
        label: 'للمشرفين والإداريين',
        shortLabel: 'للإداريين',
        className: 'bg-amber-50 text-amber-800 border-amber-200/80',
        icon: <Shield size={11} />
      };
    }
    const names =
      Array.isArray(notif.recipientNames) && notif.recipientNames.length > 0
        ? notif.recipientNames.join('، ')
        : 'أشخاص محددين';
    const isMeIncluded =
      Array.isArray(notif.recipientIds) &&
      notif.recipientIds.map(String).includes(String(activeUser.id));

    return {
      label: isSupervisor ? `مخصصة لـ: ${names}` : isMeIncluded ? 'رسالة خاصة لك' : `مخصصة لـ: ${names}`,
      shortLabel: isMeIncluded && !isSupervisor ? 'رسالة خاصة لك' : `خاص (${notif.recipientNames?.length || 1})`,
      className: 'bg-purple-50 text-purple-800 border-purple-200/80',
      icon: <UserCheck size={11} />
    };
  };

  const quickTemplates = [
    'يرجى سرعة رصد الحضور والتسميع اليومي للطلاب قبل انتهاء الفترة.',
    'تذكير هام: يوجد اجتماع للمعلمين والمشرفين اليوم بعد انتهاء الحلقات.',
    'شكر وتقدير لجميع المعلمين على جهودكم المباركة وانضباط الحلقات اليوم.',
    'يرجى مراجعة وتحديث خطط الطلاب الأسبوعية والتأكد من اكتمال الرصد.'
  ];

  // Portal content (Toasts + Left-Anchored Compact WhatsApp-Style Chat Window)
  const portalOverlays =
    typeof document !== 'undefined'
      ? createPortal(
          <>
            {/* 🚨 Floating 5-Second Auto-Dismissing Notification Toasts (Top-Left) */}
            <div
              className="fixed top-3 left-3 right-3 sm:right-auto sm:left-5 z-[10000] flex flex-col gap-2 sm:w-[360px] pointer-events-none"
              dir="rtl"
            >
              <AnimatePresence>
                {activeToasts.map((toast) => {
                  const targetInfo = getTargetBadgeInfo(toast);
                  const isUrgent = toast.priority === 'urgent';
                  const isImportant = toast.priority === 'important';

                  return (
                    <motion.div
                      key={toast.id}
                      initial={{ opacity: 0, y: -24, scale: 0.92 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -16, scale: 0.92 }}
                      transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                      onClick={() => {
                        setActiveToasts((prev) => prev.filter((t) => t.id !== toast.id));
                        if (toast.targetType === 'general_chat') {
                          setActiveFilter('general_chat');
                          if (isSupervisor) setTargetType('general_chat');
                        } else {
                          setActiveFilter('all');
                          if (isSupervisor && targetType === 'general_chat') setTargetType('all');
                        }
                        setIsOpen(true);
                        markNotificationsAsRead([toast.id]);
                      }}
                      className={`pointer-events-auto cursor-pointer relative overflow-hidden rounded-2xl border shadow-2xl backdrop-blur-md p-3 transition-all ${
                        isUrgent
                          ? 'bg-rose-950/95 text-white border-rose-500/80 shadow-rose-950/30'
                          : isImportant
                          ? 'bg-slate-900/95 text-white border-amber-400/80 shadow-slate-950/30'
                          : 'bg-[#075e54]/95 text-white border-emerald-400/40 shadow-emerald-950/30'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                            isUrgent
                              ? 'bg-rose-600 text-white'
                              : isImportant
                              ? 'bg-amber-500 text-slate-950'
                              : 'bg-[#25d366] text-slate-950'
                          }`}
                        >
                          <BellRing size={18} className="animate-bounce" />
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1.5 mb-0.5">
                            <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                              <span className="text-xs font-black text-white truncate">
                                {toast.senderName || 'المشرف العام'}
                              </span>
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-white/15 text-emerald-100 border border-white/15">
                                {targetInfo.icon}
                                <span>{targetInfo.shortLabel}</span>
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveToasts((prev) => prev.filter((t) => t.id !== toast.id));
                              }}
                              className="p-1 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors"
                            >
                              <X size={13} />
                            </button>
                          </div>

                          <p className="text-xs font-semibold text-white/95 leading-snug line-clamp-2">
                            {toast.content}
                          </p>

                          <div className="mt-1.5 flex items-center justify-between text-[10px] font-bold text-emerald-200/90">
                            <span>اضغط لفتح الشات والاطلاع على الرسالة</span>
                            <span>5 ثوانٍ</span>
                          </div>
                        </div>
                      </div>

                      {/* 5-Second Visual Countdown Progress Bar */}
                      <motion.div
                        initial={{ width: '100%' }}
                        animate={{ width: '0%' }}
                        transition={{ duration: 5, ease: 'linear' }}
                        className={`absolute bottom-0 right-0 h-1 ${
                          isUrgent ? 'bg-rose-400' : isImportant ? 'bg-amber-400' : 'bg-[#25d366]'
                        }`}
                      />
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>

            {/* 💬 Compact Left-Aligned WhatsApp-Style Chat Window */}
            <AnimatePresence>
              {isOpen && (
                <>
                  {/* Transparent click-outside backdrop on desktop, subtle dim on mobile */}
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => setIsOpen(false)}
                    className="fixed inset-0 z-[9997] bg-slate-950/25 sm:bg-transparent"
                  />

                  <motion.div
                    initial={{ opacity: 0, y: -12, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -12, scale: 0.95 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                    dir="rtl"
                    className="fixed top-14 left-2.5 right-2.5 sm:right-auto sm:top-16 sm:left-5 z-[9998] sm:w-[380px] md:w-[400px] h-[78dvh] sm:h-[560px] max-h-[calc(100dvh-4.5rem)] rounded-2xl shadow-2xl border border-slate-300/80 flex flex-col overflow-hidden bg-[#efeae2]"
                  >
                    {/* WhatsApp-Style Dark Emerald Header */}
                    <div className="bg-[#075e54] text-white px-3.5 py-2.5 flex items-center justify-between gap-2 shrink-0 shadow-sm">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="relative shrink-0">
                          <div className="w-9 h-9 rounded-full bg-emerald-700/80 border border-emerald-400/40 flex items-center justify-center text-white font-black text-xs">
                            <MessageSquare size={17} />
                          </div>
                          <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#25d366] border-2 border-[#075e54]" />
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <h3 className="text-xs sm:text-sm font-black truncate">
                              {isGeneralChatView
                                ? 'الشات العام للمعلمين والمشرفين'
                                : isSupervisor
                                ? 'شات المشرفين والتعميمات'
                                : 'شات التعميمات والإدارة'}
                            </h3>
                            {unreadCount > 0 && (
                              <span className="px-1.5 py-0.5 rounded-full bg-[#25d366] text-slate-950 text-[10px] font-black">
                                {unreadCount}
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-emerald-100/85 font-semibold truncate">
                            {isGeneralChatView
                              ? 'محادثة جماعية مباشرة بين جميع المعلمين والمشرفين'
                              : isSupervisor
                              ? `متصل • إرسال للجميع أو لمعلمين محددين (${allRecipientsList.length})`
                              : 'جميع التعاميم والرسائل الإدارية محفوظة هنا للرجوع إليها'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={toggleMute}
                          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                            isMuted
                              ? 'bg-rose-500/25 text-rose-200 hover:bg-rose-500/35'
                              : 'bg-white/10 text-emerald-100 hover:bg-white/20'
                          }`}
                          title={
                            isMuted
                              ? 'تفعيل الصوت وإشعارات الخلفية'
                              : 'كتم الصوت وإيقاف إشعارات الخلفية'
                          }
                          aria-label={
                            isMuted
                              ? 'تفعيل الصوت وإشعارات الخلفية'
                              : 'كتم الصوت وإيقاف إشعارات الخلفية'
                          }
                        >
                          {isMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
                        </button>

                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={() => markNotificationsAsRead()}
                            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-emerald-100 transition-colors cursor-pointer"
                            title="تحديد الكل كمقروء"
                          >
                            <CheckCheck size={15} />
                          </button>
                        )}

                        {isSupervisor &&
                          (isGeneralChatView
                            ? generalChatMessages.length > 0
                            : announcementMessages.length > 0) && (
                            <button
                              type="button"
                              onClick={() =>
                                handleDeleteNotification(
                                  isGeneralChatView ? 'general_chat' : 'announcements'
                                )
                              }
                              className="p-1.5 rounded-lg bg-white/10 hover:bg-rose-500/40 text-emerald-100 hover:text-white transition-colors cursor-pointer"
                              title={isGeneralChatView ? 'مسح سجل الشات العام' : 'مسح سجل التعميمات'}
                            >
                              <Trash2 size={14} />
                            </button>
                          )}

                        <button
                          type="button"
                          onClick={() => setIsOpen(false)}
                          className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                          title="إغلاق"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    </div>

                    {/* Channel Switcher + Minimal Announcements Filter */}
                    <div className="bg-[#f0f2f5] border-b border-slate-200/90 px-3 py-2 space-y-1.5 shrink-0">
                      {/* Primary 2-Way Segmented Switcher: Announcements vs General Chat */}
                      <div className="grid grid-cols-2 gap-1 bg-slate-200/80 p-1 rounded-xl">
                        <button
                          type="button"
                          onClick={() => {
                            if (isGeneralChatView) {
                              setActiveFilter('all');
                            }
                            if (isSupervisor && targetType === 'general_chat') {
                              setTargetType('all');
                            }
                          }}
                          className={`py-1.5 px-2.5 rounded-lg text-xs font-extrabold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                            !isGeneralChatView
                              ? 'bg-[#075e54] text-white shadow-xs'
                              : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                          }`}
                        >
                          <Bell size={13} />
                          <span>التعاميم</span>
                          <span
                            className={`px-1.5 py-0.2 rounded-md text-[10px] font-black ${
                              unreadAnnouncementsCount > 0
                                ? 'bg-rose-600 text-white'
                                : !isGeneralChatView
                                ? 'bg-white/20 text-emerald-50'
                                : 'bg-slate-300/80 text-slate-700'
                            }`}
                          >
                            {unreadAnnouncementsCount > 0
                              ? unreadAnnouncementsCount
                              : announcementMessages.length}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setActiveFilter('general_chat');
                            if (isSupervisor) {
                              setTargetType('general_chat');
                              setShowRecipientDrawer(false);
                              setShowTemplatesDrawer(false);
                            }
                          }}
                          className={`py-1.5 px-2.5 rounded-lg text-xs font-extrabold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                            isGeneralChatView
                              ? 'bg-[#075e54] text-white shadow-xs'
                              : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                          }`}
                        >
                          <MessagesSquare size={13} />
                          <span>الشات العام</span>
                          <span
                            className={`px-1.5 py-0.2 rounded-md text-[10px] font-black ${
                              unreadGeneralChatCount > 0
                                ? 'bg-rose-600 text-white'
                                : isGeneralChatView
                                ? 'bg-white/20 text-emerald-50'
                                : 'bg-slate-300/80 text-slate-700'
                            }`}
                          >
                            {unreadGeneralChatCount > 0
                              ? unreadGeneralChatCount
                              : generalChatMessages.length}
                          </span>
                        </button>
                      </div>

                      {/* Secondary Announcements Sub-Filters (Shown only when on Announcements tab) */}
                      {!isGeneralChatView && (
                        <div className="flex items-center justify-between gap-1 pt-0.5">
                          <div className="flex items-center gap-1 w-full">
                            {(isSupervisor
                              ? [
                                  { id: 'all', label: 'الكل' },
                                  { id: 'general', label: 'تعميمات عامة' },
                                  { id: 'specific', label: 'رسائل مخصصة' },
                                  ...(unreadAnnouncementsCount > 0
                                    ? [{ id: 'unread', label: `غير مقروء (${unreadAnnouncementsCount})` }]
                                    : []),
                                ]
                              : [
                                  { id: 'all', label: 'كل التعاميم' },
                                  { id: 'specific', label: 'خاصة بي' },
                                  ...(unreadAnnouncementsCount > 0
                                    ? [{ id: 'unread', label: `غير مقروء (${unreadAnnouncementsCount})` }]
                                    : []),
                                ]
                            ).map((tab) => (
                              <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveFilter(tab.id as any)}
                                className={`flex-1 py-1 px-2 rounded-lg text-[10px] font-extrabold transition-all text-center whitespace-nowrap cursor-pointer border ${
                                  activeFilter === tab.id
                                    ? 'bg-white text-[#075e54] border-emerald-600/40 shadow-2xs'
                                    : 'bg-transparent text-slate-500 border-transparent hover:bg-white/60 hover:text-slate-700'
                                }`}
                              >
                                {tab.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* One-Tap Mobile Background Push Activation Strip (Only when unmuted & permission not yet granted) */}
                    {!isMuted && isWebPushSupported() && pushPermission === 'default' && (
                      <div className="bg-emerald-50 border-b border-emerald-200/80 px-3 py-1.5 flex items-center justify-between gap-2 shrink-0">
                        <span className="text-[10px] font-bold text-emerald-950">
                          فعّل تنبيهات الجوال لتصلك الرسائل حتى والموقع مغلق
                        </span>
                        <button
                          type="button"
                          onClick={handleEnableBackgroundPush}
                          className="px-2.5 py-1 rounded-lg bg-[#075e54] hover:bg-[#064e46] text-white text-[10px] font-extrabold whitespace-nowrap cursor-pointer transition-colors"
                        >
                          تفعيل الآن
                        </button>
                      </div>
                    )}

                    {/* Temporary Mute / Push Status Feedback Strip */}
                    {pushStatusNotice && (
                      <div className="bg-slate-900 text-emerald-100 px-3 py-1.5 text-[10px] font-bold text-center shrink-0">
                        {pushStatusNotice}
                      </div>
                    )}

                    {/* WhatsApp-Style Chat Messages Feed */}
                    <div
                      ref={chatScrollRef}
                      className="flex-1 overflow-y-auto px-3 py-3 space-y-2.5 custom-scrollbar relative"
                    >
                      {/* Top Info Notice Banner (WhatsApp Encryption-style yellow pill) */}
                      <div className="flex justify-center mb-2">
                        <div className="bg-[#ffeecd] text-slate-700 border border-amber-200/80 rounded-xl px-3 py-1.5 text-[10px] font-bold text-center shadow-2xs max-w-[92%]">
                          {isGeneralChatView
                            ? '💬 الشات العام مفتوح لجميع المعلمين والمشرفين — يمكنك إيقاف الصوت وإشعارات الخلفية من زر الصوت بالأعلى.'
                            : '🔔 الرسائل المرسلة هنا تظهر كإشعار فوري وتبقى محفوظة للرجوع إليها؛ كتم زر الصوت بالأعلى يوقف الصوت وإشعارات الخلفية معاً.'}
                        </div>
                      </div>

                      {chronologicalMessages.length === 0 ? (
                        <div className="h-[220px] flex flex-col items-center justify-center text-center p-4">
                          <div className="w-12 h-12 rounded-full bg-white/80 border border-slate-200 flex items-center justify-center mb-2 text-[#075e54] shadow-xs">
                            {isGeneralChatView ? <MessagesSquare size={22} /> : <MessageSquare size={22} />}
                          </div>
                          <p className="text-xs font-black text-slate-700 mb-0.5">
                            {isGeneralChatView ? 'لا توجد رسائل في الشات العام بعد' : 'لا توجد رسائل في هذا القسم'}
                          </p>
                          <p className="text-[11px] font-semibold text-slate-500 max-w-[240px]">
                            {isGeneralChatView
                              ? 'ابدأ المحادثة بكتابة أول رسالة بالأسفل ليراها جميع المعلمين والمشرفين.'
                              : isSupervisor
                              ? 'اكتب رسالتك بالأسفل وحدد المستلمين لإرسال تنبيه فوري.'
                              : 'ستظهر هنا كافة الرسائل والتعميمات المرسلة لك من المشرفين.'}
                          </p>
                        </div>
                      ) : (
                        chronologicalMessages.map((notif) => {
                          const myId = String(activeUser.id || '');
                          const isMine = String(notif.senderId) === myId;
                          const isRead =
                            Array.isArray(notif.readBy) && notif.readBy.map(String).includes(myId);
                          const targetInfo = getTargetBadgeInfo(notif);
                          const isUrgent = notif.priority === 'urgent';
                          const isImportant = notif.priority === 'important';
                          const readCount = Array.isArray(notif.readBy) ? notif.readBy.length : 0;

                          return (
                            <motion.div
                              key={notif.id}
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              onClick={() => {
                                if (!isRead) markNotificationsAsRead([notif.id]);
                              }}
                              className={`flex flex-col ${isMine ? 'items-start' : 'items-end'}`}
                            >
                              <div
                                className={`relative max-w-[90%] rounded-2xl px-3 py-2 shadow-xs border transition-all ${
                                  isUrgent
                                    ? 'bg-rose-50 border-rose-300'
                                    : isMine
                                    ? 'bg-[#d9fdd3] border-[#b9f0b0] rounded-tr-none'
                                    : 'bg-white border-slate-200/90 rounded-tl-none'
                                }`}
                              >
                                {/* Bubble Header: Sender + Audience Tag + Delete */}
                                <div className="flex items-center justify-between gap-2 mb-1">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="text-[11px] font-black text-[#075e54]">
                                      {notif.senderName || 'المشرف العام'}
                                    </span>

                                    <span
                                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9px] font-extrabold border ${targetInfo.className}`}
                                    >
                                      {targetInfo.icon}
                                      <span className="truncate max-w-[150px]">{targetInfo.label}</span>
                                    </span>

                                    {isUrgent && (
                                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-rose-600 text-white text-[9px] font-black">
                                        <AlertTriangle size={9} />
                                        عاجل
                                      </span>
                                    )}
                                    {isImportant && (
                                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-amber-500 text-slate-950 text-[9px] font-black">
                                        <Sparkles size={9} />
                                        هام
                                      </span>
                                    )}
                                    {!isRead && !isMine && (
                                      <span className="px-1.5 py-0.5 rounded-full bg-[#25d366] text-slate-950 text-[9px] font-black">
                                        جديد
                                      </span>
                                    )}
                                  </div>

                                  {(isSupervisor || (notif.targetType === 'general_chat' && isMine)) && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleDeleteNotification(notif.id);
                                      }}
                                      className="p-0.5 rounded text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                                      title="حذف الرسالة"
                                    >
                                      <Trash2 size={12} />
                                    </button>
                                  )}
                                </div>

                                {/* Message Content */}
                                {notif.title && (
                                  <p className="text-xs font-black text-slate-900 mb-0.5">
                                    {notif.title}
                                  </p>
                                )}
                                <p className="text-xs font-semibold text-slate-800 whitespace-pre-wrap leading-relaxed break-words">
                                  {notif.content}
                                </p>

                                {/* Bubble Footer: Time + WhatsApp Double Checkmarks */}
                                <div className="mt-1 flex items-center justify-end gap-1.5 text-[10px] font-bold text-slate-500">
                                  <span>{formatChatTime(notif.createdAt)}</span>
                                  {isSupervisor && (
                                    <span
                                      className="inline-flex items-center gap-0.5 text-[9px] text-sky-600 font-extrabold"
                                      title={`تمت القراءة بواسطة ${readCount}`}
                                    >
                                      <CheckCheck size={13} className="text-sky-500" />
                                      <span>{readCount}</span>
                                    </span>
                                  )}
                                  {!isSupervisor && (
                                    <CheckCheck
                                      size={13}
                                      className={isRead ? 'text-sky-500' : 'text-slate-400'}
                                    />
                                  )}
                                </div>
                              </div>
                            </motion.div>
                          );
                        })
                      )}
                    </div>

                    {/* ✍️ Supervisor WhatsApp-Style Bottom Compose Bar & Collapsible Drawers */}
                    {isSupervisor ? (
                      <div className="bg-[#f0f2f5] border-t border-slate-300/80 relative shrink-0">
                        {/* Collapsible Drawer: Specific Recipients Multi-Select */}
                        <AnimatePresence>
                          {showRecipientDrawer && targetType === 'specific' && (
                            <motion.div
                              initial={{ opacity: 0, y: 12 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: 12 }}
                              className="absolute bottom-full left-0 right-0 bg-white border-t border-slate-200 shadow-xl rounded-t-2xl p-2.5 z-20 max-h-[230px] flex flex-col"
                            >
                              <div className="flex items-center justify-between gap-1.5 mb-2">
                                <div className="relative flex-1">
                                  <Search
                                    size={13}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                                  />
                                  <input
                                    type="text"
                                    value={recipientSearch}
                                    onChange={(e) => setRecipientSearch(e.target.value)}
                                    placeholder="ابحث باسم المعلم أو الفترة..."
                                    className="w-full pr-7 pl-2 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-bold text-slate-800 focus:outline-none focus:border-[#075e54]"
                                  />
                                </div>
                                <button
                                  type="button"
                                  onClick={handleSelectAllFilteredRecipients}
                                  className="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#075e54] border border-emerald-200 text-[10px] font-black whitespace-nowrap cursor-pointer"
                                >
                                  تحديد الكل ({filteredRecipientsForPicker.length})
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setShowRecipientDrawer(false)}
                                  className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
                                >
                                  <ChevronDown size={14} />
                                </button>
                              </div>

                              <div className="overflow-y-auto grid grid-cols-1 gap-1 pr-0.5 custom-scrollbar">
                                {filteredRecipientsForPicker.map((rec) => {
                                  const isChecked = selectedRecipientIds.includes(rec.id);
                                  return (
                                    <button
                                      key={rec.id}
                                      type="button"
                                      onClick={() => toggleRecipientSelection(rec.id)}
                                      className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-right transition-all cursor-pointer ${
                                        isChecked
                                          ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                                          : 'bg-white border-slate-200/80 text-slate-700 hover:bg-slate-50'
                                      }`}
                                    >
                                      <div className="flex items-center gap-2 min-w-0">
                                        <div
                                          className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                                            isChecked
                                              ? 'bg-[#075e54] border-[#075e54] text-white'
                                              : 'border-slate-300 bg-white'
                                          }`}
                                        >
                                          {isChecked && <Check size={11} strokeWidth={3} />}
                                        </div>
                                        <span className="text-[11px] font-extrabold truncate">
                                          {rec.fullName}
                                        </span>
                                      </div>
                                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">
                                        {rec.role === 'supervisor' ? 'مشرف' : rec.period || 'معلم'}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>

                        {/* Collapsible Drawer: Quick Templates */}
                        <AnimatePresence>
                          {showTemplatesDrawer && (
                            <motion.div
                              initial={{ opacity: 0, y: 12 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: 12 }}
                              className="absolute bottom-full left-0 right-0 bg-white border-t border-slate-200 shadow-xl rounded-t-2xl p-2.5 z-20 space-y-1.5"
                            >
                              <div className="flex items-center justify-between text-[11px] font-black text-slate-700 px-1">
                                <span>⚡ قوالب رسائل سريعة للمشرفين:</span>
                                <button
                                  type="button"
                                  onClick={() => setShowTemplatesDrawer(false)}
                                  className="p-0.5 rounded hover:bg-slate-100 text-slate-500"
                                >
                                  <X size={13} />
                                </button>
                              </div>
                              {quickTemplates.map((tpl, idx) => (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => {
                                    setMessageContent(tpl);
                                    setShowTemplatesDrawer(false);
                                  }}
                                  className="w-full text-right px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-emerald-50 hover:text-emerald-900 border border-slate-200/80 text-[11px] font-bold text-slate-700 transition-colors cursor-pointer"
                                >
                                  {tpl}
                                </button>
                              ))}
                            </motion.div>
                          )}
                        </AnimatePresence>

                        {/* Compact Audience & Priority Strip */}
                        <div className="px-2.5 pt-2 pb-1 flex items-center justify-between gap-1 flex-wrap">
                          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                            {[
                              { id: 'all', label: 'للجميع', icon: <Globe size={11} /> },
                              { id: 'teachers', label: 'المعلمين', icon: <Users size={11} /> },
                              { id: 'supervisors', label: 'الإداريين', icon: <Shield size={11} /> },
                              {
                                id: 'specific',
                                label:
                                  selectedRecipientIds.length > 0
                                    ? `محدد (${selectedRecipientIds.length})`
                                    : 'تحديد أشخاص',
                                icon: <UserCheck size={11} />
                              },
                              {
                                id: 'general_chat',
                                label: 'الشات العام',
                                icon: <MessagesSquare size={11} />
                              }
                            ].map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => {
                                  setTargetType(opt.id as any);
                                  if (opt.id === 'general_chat') {
                                    setActiveFilter('general_chat');
                                    setShowRecipientDrawer(false);
                                    setShowTemplatesDrawer(false);
                                  } else {
                                    if (activeFilter === 'general_chat') {
                                      setActiveFilter('all');
                                    }
                                    if (opt.id === 'specific') {
                                      setShowRecipientDrawer((prev) =>
                                        targetType === 'specific' ? !prev : true
                                      );
                                      setShowTemplatesDrawer(false);
                                    } else {
                                      setShowRecipientDrawer(false);
                                    }
                                  }
                                }}
                                className={`px-2 py-1 rounded-lg text-[10px] font-extrabold flex items-center gap-1 border transition-all whitespace-nowrap cursor-pointer ${
                                  targetType === opt.id
                                    ? 'bg-[#075e54] text-white border-[#075e54]'
                                    : opt.id === 'general_chat'
                                    ? 'bg-emerald-50 text-emerald-900 border-emerald-300/80 hover:bg-emerald-100'
                                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                                }`}
                              >
                                {opt.icon}
                                <span>{opt.label}</span>
                              </button>
                            ))}
                          </div>

                          {/* Priority & Templates Mini Buttons (Announcements only) */}
                          {targetType !== 'general_chat' && (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  setPriority((p) =>
                                    p === 'normal' ? 'important' : p === 'important' ? 'urgent' : 'normal'
                                  )
                                }
                                className={`px-2 py-1 rounded-lg text-[10px] font-black border cursor-pointer transition-all ${
                                  priority === 'urgent'
                                    ? 'bg-rose-600 text-white border-rose-600'
                                    : priority === 'important'
                                    ? 'bg-amber-500 text-slate-950 border-amber-500'
                                    : 'bg-white text-slate-600 border-slate-200'
                                }`}
                                title="تغيير أهمية الرسالة"
                              >
                                {priority === 'urgent'
                                  ? '🚨 عاجل'
                                  : priority === 'important'
                                  ? '⭐ هام'
                                  : 'عادي'}
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setShowTemplatesDrawer((prev) => !prev);
                                  setShowRecipientDrawer(false);
                                }}
                                className={`p-1 rounded-lg border transition-colors cursor-pointer ${
                                  showTemplatesDrawer
                                    ? 'bg-amber-100 text-amber-900 border-amber-300'
                                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                                }`}
                                title="قوالب رسائل جاهزة"
                              >
                                <Zap size={13} />
                              </button>
                            </div>
                          )}
                        </div>

                        {sendFeedback && (
                          <div className="px-3 py-1 text-[10px] font-black text-amber-800 bg-amber-50 border-t border-amber-200">
                            {sendFeedback}
                          </div>
                        )}

                        {/* WhatsApp Message Input + Send Button */}
                        <form
                          onSubmit={handleSendMessage}
                          className="p-2 flex items-end gap-1.5"
                        >
                          <textarea
                            rows={1}
                            value={messageContent}
                            onChange={(e) => setMessageContent(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                handleSendMessage();
                              }
                            }}
                            placeholder={
                              targetType === 'general_chat'
                                ? 'اكتب رسالة في الشات العام...'
                                : targetType === 'specific'
                                ? 'اكتب رسالة للمعلمين المحددين...'
                                : 'اكتب رسالة أو تعميماً...'
                            }
                            className="flex-1 px-3 py-2 rounded-2xl bg-white border border-slate-200 text-xs font-bold text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#075e54] resize-none max-h-24"
                          />

                          <button
                            type="submit"
                            disabled={isSending || !messageContent.trim()}
                            className="w-9 h-9 rounded-full bg-[#075e54] hover:bg-[#064e46] disabled:opacity-45 text-white flex items-center justify-center shadow-sm transition-all shrink-0 cursor-pointer"
                            title="إرسال"
                          >
                            <Send size={15} />
                          </button>
                        </form>
                      </div>
                    ) : isGeneralChatView ? (
                      <div className="bg-[#f0f2f5] border-t border-slate-300/80 relative shrink-0">
                        {sendFeedback && (
                          <div className="px-3 py-1 text-[10px] font-black text-amber-800 bg-amber-50 border-b border-amber-200">
                            {sendFeedback}
                          </div>
                        )}
                        <form
                          onSubmit={handleSendMessage}
                          className="p-2 flex items-end gap-1.5"
                        >
                          <textarea
                            rows={1}
                            value={messageContent}
                            onChange={(e) => setMessageContent(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                handleSendMessage();
                              }
                            }}
                            placeholder="اكتب رسالتك في الشات العام..."
                            className="flex-1 px-3 py-2 rounded-2xl bg-white border border-slate-200 text-xs font-bold text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#075e54] resize-none max-h-24"
                          />

                          <button
                            type="submit"
                            disabled={isSending || !messageContent.trim()}
                            className="w-9 h-9 rounded-full bg-[#075e54] hover:bg-[#064e46] disabled:opacity-45 text-white flex items-center justify-center shadow-sm transition-all shrink-0 cursor-pointer"
                            title="إرسال في الشات العام"
                          >
                            <Send size={15} />
                          </button>
                        </form>
                      </div>
                    ) : (
                      <div className="bg-[#f0f2f5] border-t border-slate-200 px-3 py-2 flex items-center justify-between gap-2 shrink-0">
                        <span className="text-[11px] font-bold text-slate-500 truncate">
                          💬 التعاميم للعرض فقط
                        </span>
                        <button
                          type="button"
                          onClick={() => setActiveFilter('general_chat')}
                          className="px-2.5 py-1 rounded-lg bg-[#075e54] hover:bg-[#064e46] text-white text-[10px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors"
                        >
                          <MessagesSquare size={12} />
                          <span>فتح الشات العام</span>
                          {unreadGeneralChatCount > 0 && (
                            <span className="px-1 rounded-full bg-[#25d366] text-slate-950 text-[9px] font-black">
                              {unreadGeneralChatCount}
                            </span>
                          )}
                        </button>
                      </div>
                    )}
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </>,
          document.body
        )
      : null;

  return (
    <>
      {/* 🔔 Header Bell Icon Button */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className={`p-1.5 sm:p-2 rounded-xl transition-all relative border cursor-pointer flex items-center justify-center ${
            isOpen
              ? 'bg-[#075e54] text-white border-[#075e54] shadow-md shadow-emerald-900/20'
              : unreadCount > 0
              ? 'bg-rose-50 text-rose-600 border-rose-200 hover:bg-rose-100 shadow-xs'
              : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100 hover:text-slate-800'
          }`}
          title="فتح شات الإشعارات والرسائل"
        >
          {unreadCount > 0 ? (
            <BellRing size={20} className="animate-bounce" />
          ) : (
            <Bell size={20} />
          )}

          {/* Unread Counter Badge */}
          {unreadCount > 0 ? (
            <span className="absolute -top-1.5 -right-1.5 min-w-[19px] h-[19px] px-1 bg-rose-600 text-white text-[10px] font-black rounded-full flex items-center justify-center border-2 border-white shadow-xs">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          ) : (
            <span className="absolute top-1.5 right-1.5 sm:top-2 sm:right-2 w-2 h-2 bg-emerald-500 rounded-full border border-white" />
          )}
        </button>
      </div>

      {portalOverlays}
    </>
  );
};
