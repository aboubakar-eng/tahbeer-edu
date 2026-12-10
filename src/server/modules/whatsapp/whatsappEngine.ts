/**
 * @module src/server/modules/whatsapp/whatsappEngine
 * محرك إدارة جلسات واتساب متعددة المستخدمين، الجدولة الذكية (Smart Pooling)، والطابور المتسلسل مع أولوية المشرف.
 */

import fs from 'fs';
import path from 'path';
import qrcode from 'qrcode';
import { Server as SocketIOServer } from 'socket.io';
import { isValidTeacherId, isAdminTeacher, sanitizeString, parseSpintax } from '../../security';
import { maskAccount, maskQueueArray, maskHistoryArray } from './whatsappMasking';
import {
  WhatsAppSettings,
  loadRegisteredAccountsFromDisk,
  saveRegisteredAccountsToDisk,
  loadQueuesFromDisk,
  saveQueuesToDisk,
  loadWhatsAppSettingsFromDisk,
  saveWhatsAppSettingsToDisk
} from './whatsappStorage';

let Client: any = null;
let LocalAuth: any = null;
try {
  const pkg = require('whatsapp-web.js');
  Client = pkg.Client;
  LocalAuth = pkg.LocalAuth;
} catch (err) {
  console.warn('[WhatsApp] whatsapp-web.js optional load notice:', (err as any)?.message);
}

const promiseWithTimeout = <T>(
  promise: Promise<T>,
  timeoutMs: number,
  errorMessage = 'Timeout exceeded'
): Promise<T> => {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(errorMessage));
    }, timeoutMs);
    promise.then(
      (res) => {
        clearTimeout(timer);
        resolve(res);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
};

export interface WhatsAppManager {
  clients: Map<string, any>;
  whatsappStatuses: Map<string, string>;
  qrCodes: Map<string, string>;
  queues: Map<string, any[]>;
  isProcessingMap: Map<string, boolean>;
  sendingHistory: Map<string, any[]>;
  registeredAccounts: Map<string, { pushname: string; number: string }>;
  getSettings: () => WhatsAppSettings;
  saveSettings: () => void;
  saveQueues: () => void;
  loadQueues: () => void;
  saveRegisteredAccounts: () => void;
  reclaimIdleBrowserSlotIfNeeded: (requestingTeacherId: string) => Promise<void>;
  createWhatsAppClient: (teacherId: string) => Promise<any>;
  destroyWhatsAppClientAndClean: (teacherId: string) => Promise<void>;
  triggerOnDemandClient: (teacherId: string) => Promise<void>;
  bootRecoveryCheck: () => void;
}

/**
 * ينشئ مدير جلسات واتساب متعدد المستخدمين ويربطه بأحداث Socket.IO.
 */
export function createWhatsAppManager(io: SocketIOServer): WhatsAppManager {
  const clients = new Map<string, any>();
  const whatsappStatuses = new Map<string, string>();
  const qrCodes = new Map<string, string>();
  const queues = new Map<string, any[]>();
  const isProcessingMap = new Map<string, boolean>();
  const sendingHistory = new Map<string, any[]>();
  const registeredAccounts = new Map<string, { pushname: string; number: string }>();
  const gracePeriodTimeouts = new Map<string, NodeJS.Timeout>();
  const bootTimeouts = new Map<string, NodeJS.Timeout>();
  const processListeners = new Map<string, Array<{ event: string; handler: any }>>();
  const pairingCodeRequests = new Map<string, string>();

  let settings = loadWhatsAppSettingsFromDisk();
  loadRegisteredAccountsFromDisk(registeredAccounts);

  const saveRegisteredAccounts = () => saveRegisteredAccountsToDisk(registeredAccounts);
  const saveQueues = () => saveQueuesToDisk(queues);
  const loadQueues = () => loadQueuesFromDisk(queues);
  const saveSettings = () => saveWhatsAppSettingsToDisk(settings);

  let triggerNextPendingTeacherQueue: () => void;
  let triggerOnDemandClient: (teacherId: string) => Promise<void>;
  let destroyWhatsAppClientAndClean: (teacherId: string) => Promise<void>;
  let processQueue: (teacherId: string) => Promise<void>;
  let createWhatsAppClient: (teacherId: string) => Promise<any>;

  io.on('connection', (socket) => {
    whatsappStatuses.forEach((status, teacherId) => {
      socket.emit('whatsapp-status-update', {
        teacherId,
        status,
        qr: qrCodes.get(teacherId),
        account: maskAccount(registeredAccounts.get(teacherId))
      });
    });

    socket.on('request_pairing_code', async (data) => {
      const currentTeacherId = data?.teacherId;
      try {
        const { phoneNumber } = data;
        const teacherId = currentTeacherId;
        if (!isValidTeacherId(teacherId)) return;

        let rawPhone = phoneNumber.replace(/[^0-9]/g, '');
        if (rawPhone.startsWith('05') && rawPhone.length === 10) {
          rawPhone = '966' + rawPhone.slice(1);
        } else if (rawPhone.startsWith('5') && rawPhone.length === 9) {
          rawPhone = '966' + rawPhone;
        }

        if (!rawPhone || rawPhone.length < 8) {
          socket.emit('whatsapp-status-update', { teacherId, status: 'failure', message: 'رقم الهاتف غير صالح' });
          return;
        }

        let client = clients.get(teacherId);
        if (
          !client ||
          whatsappStatuses.get(teacherId) === 'failure' ||
          whatsappStatuses.get(teacherId) === 'disconnected'
        ) {
          pairingCodeRequests.set(teacherId, rawPhone);
          whatsappStatuses.set(teacherId, 'initializing');
          io.emit('whatsapp-status-update', {
            teacherId,
            status: 'initializing',
            message: 'جاري تهيئة المتصفح لتوليد كود الربط...'
          });
          client = await createWhatsAppClient(teacherId);
        } else {
          const status = whatsappStatuses.get(teacherId);
          if (status === 'qr') {
            const code = await client.requestPairingCode(rawPhone);
            io.emit('pairing_code', { teacherId, code });
          } else {
            pairingCodeRequests.set(teacherId, rawPhone);
          }
        }
      } catch (err: any) {
        if (currentTeacherId) {
          socket.emit('whatsapp-status-update', {
            teacherId: currentTeacherId,
            status: 'failure',
            message: 'خطأ أثناء طلب كود الربط: ' + (err.message || 'غير معروف')
          });
        }
      }
    });
  });

  let isInitializingGlobal = false;
  const initQueue: (() => Promise<void>)[] = [];

  createWhatsAppClient = async (teacherId: string) => {
    if (!isValidTeacherId(teacherId)) return;

    if (isInitializingGlobal) {
      return new Promise((resolve, reject) => {
        initQueue.push(async () => {
          try {
            const res = await createWhatsAppClient(teacherId);
            resolve(res);
          } catch (e) {
            reject(e);
          }
        });
      });
    }

    isInitializingGlobal = true;
    let lockReleased = false;
    const releaseLock = () => {
      if (lockReleased) return;
      lockReleased = true;
      isInitializingGlobal = false;
      const next = initQueue.shift();
      if (next) {
        next().catch((err) => console.error('Error running next queued init:', err));
      }
    };

    const safetyQueueTimeout = setTimeout(() => {
      releaseLock();
    }, 45000);

    try {
      const existingStatus = whatsappStatuses.get(teacherId);
      if (existingStatus === 'disconnected') {
        clearTimeout(safetyQueueTimeout);
        releaseLock();
        return;
      }

      if (clients.has(teacherId) && existingStatus && !['failure', 'disconnected'].includes(existingStatus)) {
        clearTimeout(safetyQueueTimeout);
        releaseLock();
        return clients.get(teacherId);
      }

      if (clients.has(teacherId) || existingStatus === 'failure') {
        try {
          const oldClient = clients.get(teacherId);
          if (oldClient) {
            await oldClient.destroy();
            await new Promise((r) => setTimeout(r, 3000));
          }
        } catch (e) {}
        clients.delete(teacherId);
        whatsappStatuses.delete(teacherId);
        qrCodes.delete(teacherId);
      }

      try {
        const pathsToClean = [
          path.join(process.cwd(), 'whatsapp_sessions', `session-teacher_${teacherId}`),
          path.join(process.cwd(), '.wwebjs_auth', `session-teacher_${teacherId}`)
        ];
        const filesToRemove = ['SingletonLock', 'SingletonCookie', 'SingletonSocket', 'lock'];
        for (const sessionDir of pathsToClean) {
          if (!fs.existsSync(sessionDir)) continue;
          for (const file of filesToRemove) {
            const lockFile1 = path.join(sessionDir, file);
            const lockFile2 = path.join(sessionDir, 'Default', file);
            if (fs.existsSync(lockFile1)) {
              try {
                fs.unlinkSync(lockFile1);
              } catch (e) {}
            }
            if (fs.existsSync(lockFile2)) {
              try {
                fs.unlinkSync(lockFile2);
              } catch (e) {}
            }
          }
        }
      } catch (e) {}

      await new Promise((resolve) => setTimeout(resolve, 800));

      const sessionPath = path.join(process.cwd(), '.wwebjs_auth');
      if (!fs.existsSync(sessionPath)) {
        fs.mkdirSync(sessionPath, { recursive: true });
      }

      if (!Client || !LocalAuth) {
        clearTimeout(safetyQueueTimeout);
        releaseLock();
        return;
      }

      const client = new Client({
        authStrategy: new LocalAuth({
          clientId: `teacher_${teacherId}`,
          dataPath: sessionPath
        }),
        authTimeoutMs: 240000,
        webVersionCache: {
          type: 'remote',
          remotePath:
            'https://raw.githubusercontent.com/wppconnect-team/wa-version/main/html/2.3000.1012133691-alpha.html'
        },
        puppeteer: {
          userDataDir: path.join(process.cwd(), '.wwebjs_auth', `session-teacher_${teacherId}`),
          args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-gpu',
            '--no-zygote',
            '--single-process',
            '--disable-extensions',
            '--disable-software-rasterizer',
            '--remote-debugging-port=0',
            '--disable-features=IsolateOrigins,site-per-process',
            '--disable-web-security',
            '--no-first-run',
            '--disable-notifications',
            '--no-default-browser-check',
            '--disable-background-networking',
            '--disable-background-timer-throttling',
            '--disable-backgrounding-occluded-windows',
            '--disable-breakpad',
            '--disable-component-update',
            '--js-flags="--max-old-space-size=512"',
            '--user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
          ],
          headless: true,
          timeout: 180000
        }
      });

      const sigintHandler = async () => {
        try {
          await client.destroy();
        } catch (e) {}
      };
      const sigtermHandler = async () => {
        try {
          await client.destroy();
        } catch (e) {}
      };
      process.on('SIGINT', sigintHandler);
      process.on('SIGTERM', sigtermHandler);
      processListeners.set(teacherId, [
        { event: 'SIGINT', handler: sigintHandler },
        { event: 'SIGTERM', handler: sigtermHandler }
      ]);

      clients.set(teacherId, client);
      whatsappStatuses.set(teacherId, 'initializing');
      io.emit('whatsapp-status-update', { teacherId, status: 'initializing', message: 'جاري تشغيل المتصفح...' });

      const initTimeout = setTimeout(async () => {
        const status = whatsappStatuses.get(teacherId);
        if (status === 'initializing' || status === 'loading') {
          whatsappStatuses.set(teacherId, 'failure');
          io.emit('whatsapp-status-update', {
            teacherId,
            status: 'failure',
            message: 'انتهت مهلة التشغيل. يرجى التأكد من استقرار الإنترنت والمحاولة مرة أخرى.'
          });
          await destroyWhatsAppClientAndClean(teacherId).catch(() => {});
        }
      }, 120000);

      client.on('qr', async (qr: string) => {
        const activeBootTimeout = bootTimeouts.get(teacherId);
        if (activeBootTimeout) {
          clearTimeout(activeBootTimeout);
          bootTimeouts.delete(teacherId);
        }
        clearTimeout(initTimeout);
        clearTimeout(safetyQueueTimeout);
        releaseLock();
        whatsappStatuses.set(teacherId, 'qr');
        const qrData = await qrcode.toDataURL(qr);
        qrCodes.set(teacherId, qrData);
        io.emit('whatsapp-status-update', { teacherId, status: 'qr', qr: qrData, message: 'امسح الرمز للربط' });

        if (pairingCodeRequests.has(teacherId)) {
          const phone = pairingCodeRequests.get(teacherId);
          pairingCodeRequests.delete(teacherId);
          if (phone) {
            try {
              const code = await client.requestPairingCode(phone);
              io.emit('pairing_code', { teacherId, code });
            } catch (e: any) {
              io.emit('whatsapp-status-update', {
                teacherId,
                status: 'failure',
                message: 'فشل استخراج كود الربط، تحقق من الرقم.'
              });
            }
          }
        }
      });

      client.on('loading_screen', (percent: number) => {
        whatsappStatuses.set(teacherId, 'loading_page');
        io.emit('whatsapp-status-update', {
          teacherId,
          status: 'loading_page',
          percent,
          message: `جاري التحميل: ${percent}%`
        });
      });

      client.on('ready', () => {
        const activeBootTimeout = bootTimeouts.get(teacherId);
        if (activeBootTimeout) {
          clearTimeout(activeBootTimeout);
          bootTimeouts.delete(teacherId);
        }
        clearTimeout(initTimeout);
        clearTimeout(safetyQueueTimeout);
        releaseLock();
        whatsappStatuses.set(teacherId, 'ready');
        qrCodes.delete(teacherId);

        if (client.info) {
          registeredAccounts.set(teacherId, {
            pushname: sanitizeString(client.info.pushname, 100),
            number: sanitizeString(client.info.wid.user, 30)
          });
          saveRegisteredAccounts();
        }

        io.emit('whatsapp-status-update', {
          teacherId,
          status: 'ready',
          account: maskAccount(registeredAccounts.get(teacherId))
        });

        const queue = queues.get(teacherId) || [];
        const hasPending = queue.some((i) => i.status === 'pending');
        if (hasPending) {
          processQueue(teacherId);
        } else {
          setTimeout(() => {
            destroyWhatsAppClientAndClean(teacherId).catch(() => {});
          }, 5000);
        }
      });

      client.on('authenticated', () => {
        clearTimeout(initTimeout);
        whatsappStatuses.set(teacherId, 'authenticated');
        io.emit('whatsapp-status-update', {
          teacherId,
          status: 'authenticated',
          message: 'تمت المصادقة بنجاح، جاري المزامنة...'
        });
      });

      client.on('auth_failure', (msg: string) => {
        const activeBootTimeout = bootTimeouts.get(teacherId);
        if (activeBootTimeout) {
          clearTimeout(activeBootTimeout);
          bootTimeouts.delete(teacherId);
        }
        clearTimeout(initTimeout);
        clearTimeout(safetyQueueTimeout);
        releaseLock();
        registeredAccounts.delete(teacherId);
        saveRegisteredAccounts();
        whatsappStatuses.set(teacherId, 'failure');
        io.emit('whatsapp-status-update', {
          teacherId,
          status: 'failure',
          message: sanitizeString(msg, 200),
          account: null
        });
      });

      client.on('disconnected', (reason: string) => {
        whatsappStatuses.set(teacherId, 'disconnected');
        let accountValue = maskAccount(registeredAccounts.get(teacherId));
        if (reason === 'LOGOUT') {
          registeredAccounts.delete(teacherId);
          saveRegisteredAccounts();
          accountValue = null;
          setTimeout(() => {
            const paths = [
              path.join(process.cwd(), '.wwebjs_auth', `session-teacher_${teacherId}`),
              path.join(process.cwd(), '.wwebjs_auth', `teacher_${teacherId}`)
            ];
            paths.forEach((p) => {
              if (fs.existsSync(p)) {
                try {
                  fs.rmSync(p, { recursive: true, force: true });
                } catch (e) {}
              }
            });
          }, 5000);
        }

        io.emit('whatsapp-status-update', {
          teacherId,
          status: 'disconnected',
          reason: sanitizeString(reason, 200),
          account: accountValue
        });
      });

      await new Promise((resolve) => setTimeout(resolve, 3000));
      whatsappStatuses.set(teacherId, 'connecting');
      io.emit('whatsapp-status-update', {
        teacherId,
        status: 'connecting',
        message: 'جاري تشغيل المتصفح والاتصال...'
      });

      client
        .initialize()
        .then(() => {})
        .catch(async (err: any) => {
          const activeBootTimeout = bootTimeouts.get(teacherId);
          if (activeBootTimeout) {
            clearTimeout(activeBootTimeout);
            bootTimeouts.delete(teacherId);
          }
          clearTimeout(safetyQueueTimeout);
          releaseLock();
          if (whatsappStatuses.get(teacherId) === 'disconnected') return;

          await destroyWhatsAppClientAndClean(teacherId).catch(() => {});
          whatsappStatuses.set(teacherId, 'failure');
          io.emit('whatsapp-status-update', {
            teacherId,
            status: 'failure',
            message: sanitizeString(
              err.message || 'فشلت عملية تهيئة المتصفح والاتصال بالخادم الرئيسي لقنوات الواتساب.',
              200
            )
          });
        });
    } catch (error) {
      clearTimeout(safetyQueueTimeout);
      releaseLock();
      throw error;
    }
  };

  const isAnyAdminPending = (): boolean => {
    for (const [tid, queue] of queues.entries()) {
      if (isAdminTeacher(tid) && queue.some((item) => item.status === 'pending')) {
        return true;
      }
    }
    return false;
  };

  const resumeAllQueues = () => {
    for (const [tid, queue] of queues.entries()) {
      if (!isAdminTeacher(tid) && queue.some((item) => item.status === 'pending')) {
        if (whatsappStatuses.get(tid) === 'ready') {
          processQueue(tid).catch(() => {});
        } else {
          triggerOnDemandClient(tid);
        }
      }
    }
  };

  const clearGracePeriodTimeout = (teacherId: string) => {
    const timeout = gracePeriodTimeouts.get(teacherId);
    if (timeout) {
      clearTimeout(timeout);
      gracePeriodTimeouts.delete(teacherId);
    }
  };

  const startGracePeriodTimeout = (teacherId: string) => {
    clearGracePeriodTimeout(teacherId);
    const currentStatus = whatsappStatuses.get(teacherId);
    if (!clients.has(teacherId) || currentStatus === 'disconnected') return;

    const timeout = setTimeout(async () => {
      const queue = queues.get(teacherId) || [];
      const hasPending = queue.some((item) => item.status === 'pending');
      if (!hasPending) {
        try {
          await destroyWhatsAppClientAndClean(teacherId);
        } catch (e) {}
      }
    }, 300000);
    gracePeriodTimeouts.set(teacherId, timeout);
  };

  destroyWhatsAppClientAndClean = async (teacherId: string) => {
    clearGracePeriodTimeout(teacherId);

    const listeners = processListeners.get(teacherId);
    if (listeners) {
      for (const item of listeners) {
        process.off(item.event, item.handler);
      }
      processListeners.delete(teacherId);
    }

    const activeBootTimeout = bootTimeouts.get(teacherId);
    if (activeBootTimeout) {
      clearTimeout(activeBootTimeout);
      bootTimeouts.delete(teacherId);
    }

    const client = clients.get(teacherId);
    if (client) {
      try {
        await promiseWithTimeout(
          client.destroy(),
          10000,
          'Device destruction sequence stalled on whatsapp-web.js'
        ).catch(() => {});
      } catch (e) {}
      clients.delete(teacherId);
    }

    if (registeredAccounts.has(teacherId)) {
      whatsappStatuses.set(teacherId, 'ready');
    } else {
      whatsappStatuses.set(teacherId, 'disconnected');
    }
    qrCodes.delete(teacherId);
    isProcessingMap.delete(teacherId);

    io.emit('whatsapp-status-update', {
      teacherId,
      status: whatsappStatuses.get(teacherId) || 'ready',
      message: 'تم إغلاق متصفح المعلم فوراً لتوفير مساحة الذاكرة (RAM)',
      account: maskAccount(registeredAccounts.get(teacherId))
    });

    setTimeout(() => {
      triggerNextPendingTeacherQueue();
    }, 1000);
  };

  const reclaimIdleBrowserSlotIfNeeded = async (requestingTeacherId: string) => {
    if (clients.size < 3) return;

    for (const [tid] of clients.entries()) {
      if (tid === requestingTeacherId) continue;
      const isProcessing = isProcessingMap.get(tid) || false;
      const teacherQueue = queues.get(tid) || [];
      const hasPending = teacherQueue.some((i) => i.status === 'pending');

      if (!isProcessing && !hasPending) {
        try {
          await destroyWhatsAppClientAndClean(tid);
        } catch (e) {}
        break;
      }
    }
  };

  triggerOnDemandClient = async (teacherId: string) => {
    if (!isValidTeacherId(teacherId)) return;
    const queue = queues.get(teacherId) || [];
    const hasPending = queue.some((item) => item.status === 'pending');
    if (!hasPending) return;

    if (isAnyAdminPending() && !isAdminTeacher(teacherId)) {
      return;
    }

    const currentStatus = whatsappStatuses.get(teacherId);
    const isClientActive =
      clients.has(teacherId) && currentStatus && !['failure', 'disconnected'].includes(currentStatus);

    if (!isClientActive) {
      await reclaimIdleBrowserSlotIfNeeded(teacherId);

      const activeCount = clients.size;
      if (activeCount >= 3) {
        const prevStatus = whatsappStatuses.get(teacherId);
        if (prevStatus !== 'queue_waiting') {
          whatsappStatuses.set(teacherId, 'queue_waiting');
          io.emit('whatsapp-status-update', {
            teacherId,
            status: 'queue_waiting',
            message: 'في قائمة الانتظار للمتصفح (السيرفر بكامل طاقته 3/3). سيتم الإرسال تلقائياً فور توفر منفذ...'
          });
        }
        return;
      }

      whatsappStatuses.set(teacherId, 'starting');
      io.emit('whatsapp-status-update', {
        teacherId,
        status: 'starting',
        message: 'جاري تشغيل المتصفح تلقائياً لخدمة الطابور...'
      });

      const oldBootTimeout = bootTimeouts.get(teacherId);
      if (oldBootTimeout) clearTimeout(oldBootTimeout);

      const bootTimeout = setTimeout(async () => {
        const lastStatus = whatsappStatuses.get(teacherId);
        if (lastStatus && !['ready', 'qr', 'failure', 'disconnected'].includes(lastStatus)) {
          const teacherQueue = queues.get(teacherId) || [];
          const pendingItem = teacherQueue.find((i) => i.status === 'pending');
          if (pendingItem) {
            pendingItem.status = 'failed';
            pendingItem.error =
              'انتهت مهلة تشغيل المتصفح دون استجابة (60 ثانية). يرجى التأكد من استقرار الإنترنت وإعادة المحاولة.';
            pendingItem.failedAt = new Date().toISOString();

            if (!sendingHistory.has(teacherId)) sendingHistory.set(teacherId, []);
            const history = sendingHistory.get(teacherId) || [];
            history.unshift({ ...pendingItem });
            if (history.length > 500) history.pop();
            sendingHistory.set(teacherId, history);

            saveQueues();
            io.emit('queue-update', { teacherId, queue: maskQueueArray(teacherQueue) });
            io.emit('history-update', { teacherId, history: maskHistoryArray(history) });
          }

          try {
            await destroyWhatsAppClientAndClean(teacherId);
          } catch (err) {}

          setTimeout(() => {
            triggerNextPendingTeacherQueue();
          }, 3000);
        }
      }, 60000);

      bootTimeouts.set(teacherId, bootTimeout);

      createWhatsAppClient(teacherId).catch((err) => {
        clearTimeout(bootTimeout);
        bootTimeouts.delete(teacherId);
        whatsappStatuses.set(teacherId, 'failure');
        io.emit('whatsapp-status-update', { teacherId, status: 'failure', message: sanitizeString(err.message, 200) });
      });
    } else if (currentStatus === 'ready') {
      processQueue(teacherId).catch(() => {});
    }
  };

  triggerNextPendingTeacherQueue = () => {
    for (const [, processing] of isProcessingMap.entries()) {
      if (processing) return;
    }

    const pendingTeachers: string[] = [];
    for (const [tid, q] of queues.entries()) {
      if (q.some((item) => item.status === 'pending')) {
        pendingTeachers.push(tid);
      }
    }

    if (pendingTeachers.length === 0) return;

    const activeCount = clients.size;
    const readyTeachersWithPending = pendingTeachers.filter(
      (tid) => clients.has(tid) && whatsappStatuses.get(tid) === 'ready'
    );

    let nextTeacherId: string | undefined;
    if (readyTeachersWithPending.length > 0) {
      nextTeacherId = readyTeachersWithPending.find((tid) => isAdminTeacher(tid)) || readyTeachersWithPending[0];
    } else if (activeCount < 3) {
      nextTeacherId = pendingTeachers.find((tid) => isAdminTeacher(tid)) || pendingTeachers[0];
    } else {
      pendingTeachers.forEach((tid) => {
        if (!clients.has(tid)) {
          const prevStatus = whatsappStatuses.get(tid);
          if (prevStatus !== 'queue_waiting') {
            whatsappStatuses.set(tid, 'queue_waiting');
            io.emit('whatsapp-status-update', {
              teacherId: tid,
              status: 'queue_waiting',
              message: 'في قائمة الانتظار للمتصفح (السيرفر بكامل طاقته 3/3). سيتم الإرسال تلقائياً فور توفر منفذ...'
            });
          }
        }
      });
      return;
    }

    if (nextTeacherId) {
      triggerOnDemandClient(nextTeacherId);
    }
  };

  processQueue = async (teacherId: string) => {
    if (!isValidTeacherId(teacherId)) return;

    for (const [tid, processing] of isProcessingMap.entries()) {
      if (processing && tid !== teacherId) return;
    }

    if (isAnyAdminPending() && !isAdminTeacher(teacherId)) {
      io.emit('whatsapp-status-update', {
        teacherId,
        status: whatsappStatuses.get(teacherId) || 'ready',
        message: 'موقوف مؤقتاً لإعطاء الأولوية لرسائل الإدارة'
      });
      return;
    }

    if (isProcessingMap.get(teacherId)) return;
    const queue = queues.get(teacherId) || [];
    if (queue.filter((item) => item.status === 'pending').length === 0) {
      destroyWhatsAppClientAndClean(teacherId).catch(() => {});
      return;
    }

    clearGracePeriodTimeout(teacherId);
    isProcessingMap.set(teacherId, true);
    const client = clients.get(teacherId);
    if (!sendingHistory.has(teacherId)) sendingHistory.set(teacherId, []);

    let sentInBatch = 0;

    try {
      while (true) {
        if (isAnyAdminPending() && !isAdminTeacher(teacherId)) {
          isProcessingMap.set(teacherId, false);
          io.emit('whatsapp-status-update', {
            teacherId,
            status: whatsappStatuses.get(teacherId) || 'ready',
            message: 'موقوف مؤقتاً لإعطاء الأولوية لرسائل الإدارة'
          });
          return;
        }

        const currentQueue = queues.get(teacherId) || [];
        const item = currentQueue.find((i) => i.status === 'pending');
        if (!item || !client || whatsappStatuses.get(teacherId) !== 'ready') break;

        item.status = 'sending';
        saveQueues();
        io.emit('queue-update', { teacherId, queue: maskQueueArray(currentQueue) });

        try {
          const mainPhone = item.phone.split('@')[0];
          let cleanPhone = mainPhone.replace(/[^0-9]/g, '');
          if (cleanPhone.startsWith('05') && cleanPhone.length === 10) {
            cleanPhone = '966' + cleanPhone.slice(1);
          } else if (cleanPhone.startsWith('5') && cleanPhone.length === 9) {
            cleanPhone = '966' + cleanPhone;
          }

          const chatId = `${cleanPhone}@c.us`;
          const parsedMessage = parseSpintax(item.message);
          item.message = parsedMessage;

          try {
            const isRegistered = await promiseWithTimeout(
              client.isRegisteredUser(chatId),
              8000,
              'WhatsApp registration check stalled'
            );
            if (!isRegistered) {
              throw new Error('الرقم غير مسجل في واتساب أو ليس لديه حساب نشط');
            }
          } catch (regErr: any) {
            if (regErr.message !== 'WhatsApp registration check stalled') {
              throw new Error(
                regErr.message.includes('غير مسجل') ? regErr.message : `فشل التحقق من تسجيل الرقم: ${regErr.message}`
              );
            }
          }

          try {
            const chat = (await promiseWithTimeout(client.getChatById(chatId), 5000, 'Chat lookup stalled')) as any;
            if (chat) {
              await promiseWithTimeout(chat.sendSeen(), 4000, 'Send seen status stalled').catch(() => {});
              await promiseWithTimeout(chat.sendStateTyping(), 4000, 'Typing state status stalled').catch(() => {});
              const typingDelay = Math.min(3000, Math.max(1500, Math.floor(parsedMessage.length * 15)));
              await new Promise((resolve) => setTimeout(resolve, typingDelay));
            }
          } catch (simErr: any) {}

          await promiseWithTimeout(
            client.sendMessage(chatId, parsedMessage),
            15000,
            'WhatsApp message send stalled (15s timeout)'
          );
          item.status = 'sent';
          item.sentAt = new Date().toISOString();
          const history = sendingHistory.get(teacherId) || [];
          history.unshift({ ...item });
          if (history.length > 500) history.pop();
          sendingHistory.set(teacherId, history);
        } catch (err: any) {
          item.status = 'failed';
          item.error = sanitizeString(err.message, 200);
          item.failedAt = new Date().toISOString();
          const history = sendingHistory.get(teacherId) || [];
          history.unshift({ ...item });
          if (history.length > 500) history.pop();
          sendingHistory.set(teacherId, history);
        }

        saveQueues();
        io.emit('queue-update', { teacherId, queue: maskQueueArray(currentQueue) });
        io.emit('history-update', { teacherId, history: maskHistoryArray(sendingHistory.get(teacherId)) });

        if (item.status === 'sent') {
          sentInBatch++;
        }

        if (currentQueue.some((i) => i.status === 'pending')) {
          if (sentInBatch >= 7) {
            sentInBatch = 0;
            const restDuration = 90000;
            io.emit('whatsapp-status-update', {
              teacherId,
              status: 'ready',
              message: 'استراحة مطولة لمكافحة الحظر تفادياً للرصد التلقائي من واتساب (الانتظار لمدة 90 ثانية)...'
            });
            await new Promise((resolve) => setTimeout(resolve, restDuration));
          } else {
            const delay = Math.floor(Math.random() * (45000 - 25000 + 1) + 25000);
            io.emit('whatsapp-status-update', {
              teacherId,
              status: 'ready',
              message: `انتظار آمن لتجنب حظر الواتساب (المتبقي: ${Math.ceil(delay / 1000)} ثانية)...`
            });
            await new Promise((resolve) => setTimeout(resolve, delay));
          }
        }
      }
    } finally {
      isProcessingMap.set(teacherId, false);

      if (isAdminTeacher(teacherId)) {
        const adminQueue = queues.get(teacherId) || [];
        if (!adminQueue.some((i) => i.status === 'pending')) {
          resumeAllQueues();
        }
      }

      const finalQueue = queues.get(teacherId) || [];
      if (!finalQueue.some((i) => i.status === 'pending')) {
        await new Promise((resolve) => setTimeout(resolve, 10000));
        if (isProcessingMap.get(teacherId)) return;

        const currentQueue = queues.get(teacherId) || [];
        if (!currentQueue.some((i) => i.status === 'pending' || i.status === 'sending')) {
          startGracePeriodTimeout(teacherId);
        }
      }

      setTimeout(() => {
        triggerNextPendingTeacherQueue();
      }, 3000);
    }
  };

  const bootRecoveryCheck = () => {
    loadQueues();
    const accounts = Array.from(registeredAccounts.entries());
    accounts.forEach(([teacherId]) => {
      if (isValidTeacherId(teacherId)) {
        whatsappStatuses.set(teacherId, 'disconnected');
      }
    });
    for (const [teacherId] of accounts) {
      if (isValidTeacherId(teacherId)) {
        triggerOnDemandClient(teacherId);
      }
    }
  };

  return {
    clients,
    whatsappStatuses,
    qrCodes,
    queues,
    isProcessingMap,
    sendingHistory,
    registeredAccounts,
    getSettings: () => settings,
    saveSettings,
    saveQueues,
    loadQueues,
    saveRegisteredAccounts,
    reclaimIdleBrowserSlotIfNeeded,
    createWhatsAppClient,
    destroyWhatsAppClientAndClean,
    triggerOnDemandClient,
    bootRecoveryCheck
  };
}
