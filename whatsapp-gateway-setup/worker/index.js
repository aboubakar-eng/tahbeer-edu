

// const { db, admin } = require('./firebase-config');
// const { processQueue } = require('./queue-processor');
// const { createInstance, connectInstance } = require('./evolution-api');
// require('dotenv').config();

// console.log('=============================================');
// console.log('🚀 Starting WhatsApp Local Worker (Multi-Complex)...');
// console.log('=============================================\n');

// // 1. نظام نبض الحياة (Heartbeat) - لإعلام لوحة التحكم أن السيرفر يعمل
// const updateHeartbeat = async () => {
//     try {
//         await db.collection('system_metrics').doc('gateway_status').set({
//             isOnline: true,
//             lastPing: admin.firestore.FieldValue.serverTimestamp()
//         }, { merge: true });
//         console.log('💓 [Heartbeat] Ping sent to Firebase.');
//     } catch (error) {
//         console.error('❌ Heartbeat error:', error.message);
//     }
// };

// updateHeartbeat();
// const heartbeatInterval = parseInt(process.env.HEARTBEAT_INTERVAL_MS || '60000');
// setInterval(updateHeartbeat, heartbeatInterval);

// // 2. مستمع طلبات الباركود (Connections Listener)
// const startConnectionsListener = () => {
//     console.log('📡 Listening for new WhatsApp connection requests...');
    
//     db.collection('whatsapp_connections')
//         .where('status', '==', 'pending')
//         .onSnapshot(async (snapshot) => {
//             if (snapshot.empty) return;

//             for (const change of snapshot.docChanges()) {
//                 if (change.type === 'added' || change.type === 'modified') {
//                     const connDoc = change.doc;
//                     const connData = connDoc.data();
                    
//                     console.log(`\n🔄 [Connection] Found pending request for complex: ${connData.complexId || 'unknown'}`);
                    
//                     try {
//                         // 1. إنشاء الجلسة في Evolution API
//                         await createInstance(connData.sessionName);
                        
//                         // 2. جلب الباركود
//                         const connectData = await connectInstance(connData.sessionName);
                        
//                         if (connectData && connectData.base64) {
//                             // 3. رفع الباركود لفايربيس (مع الحفاظ على complexId)
//                             await connDoc.ref.update({
//                                 status: 'qr_ready',
//                                 qrCode: connectData.base64,
//                                 updatedAt: admin.firestore.FieldValue.serverTimestamp()
//                             });
//                             console.log(`✅ [Connection] QR Code generated and uploaded to Firebase!`);
//                         }
//                     } catch (error) {
//                         console.error(`❌ [Connection] Failed to process connection:`, error.message);
//                         await connDoc.ref.update({
//                             status: 'error',
//                             errorDetail: error.message
//                         });
//                     }
//                 }
//             }
//         });
// };

// // 3. مستمع الطابور (Queue Listener)
// const startQueueListener = () => {
//     console.log('📡 Listening for new messages in Firestore queue...');
    
//     db.collection('whatsapp_messages_queue')
//         .where('status', '==', 'pending')
//         .onSnapshot(snapshot => {
//             if (!snapshot.empty) {
//                 processQueue();
//             }
//         }, err => {
//             console.error(`❌ Encountered error in queue listener: ${err}`);
//         });
// };

// // تشغيل المستمعين
// startConnectionsListener();
// startQueueListener();

const { db, admin } = require('./firebase-config');
const { processQueue } = require('./queue-processor');
// لاحظ هنا أننا استدعينا الدالة الجديدة checkConnectionState
const { createInstance, connectInstance, checkConnectionState } = require('./evolution-api');
require('dotenv').config();

console.log('=============================================');
console.log('🚀 Starting WhatsApp Local Worker (Multi-Complex)...');
console.log('=============================================\n');

// 1. نظام نبض الحياة (Heartbeat)
const updateHeartbeat = async () => {
    try {
        await db.collection('system_metrics').doc('gateway_status').set({
            isOnline: true,
            lastPing: admin.firestore.FieldValue.serverTimestamp()
        }, { merge: true });
    } catch (error) {}
};

updateHeartbeat();
setInterval(updateHeartbeat, parseInt(process.env.HEARTBEAT_INTERVAL_MS || '60000'));

// 2. مستمع طلبات الباركود
const startConnectionsListener = () => {
    console.log('📡 Listening for new WhatsApp connection requests...');
    
    db.collection('whatsapp_connections')
        .where('status', '==', 'pending')
        .onSnapshot(async (snapshot) => {
            if (snapshot.empty) return;

            for (const change of snapshot.docChanges()) {
                if (change.type === 'added' || change.type === 'modified') {
                    const connDoc = change.doc;
                    const connData = connDoc.data();
                    
                    try {
                        await createInstance(connData.sessionName);
                        const connectData = await connectInstance(connData.sessionName);
                        
                        if (connectData && connectData.base64) {
                            await connDoc.ref.update({
                                status: 'qr_ready',
                                qrCode: connectData.base64,
                                updatedAt: admin.firestore.FieldValue.serverTimestamp()
                            });
                            console.log(`✅ [Connection] QR Code generated for ${connData.sessionName}`);
                        }
                    } catch (error) {
                        console.error(`❌ [Connection] Failed:`, error.message);
                        await connDoc.ref.update({ status: 'error', errorDetail: error.message });
                    }
                }
            }
        });
};

// 3. مراقب حالة الباركود (الجديد - لتحديث الحالة بعد المسح)
const startStatusChecker = () => {
    // يفحص كل 5 ثواني
    setInterval(async () => {
        try {
            // نبحث عن أي جهاز حالته "بانتظار المسح"
            const snapshot = await db.collection('whatsapp_connections')
                .where('status', '==', 'qr_ready')
                .get();

            if (snapshot.empty) return;

            for (const doc of snapshot.docs) {
                const connData = doc.data();
                
                // نسأل سيرفر الواتساب: هل تم المسح؟
                const stateData = await checkConnectionState(connData.sessionName);
                
                // في Evolution API، حالة "open" تعني متصل بنجاح
                if (stateData && stateData.instance && stateData.instance.state === 'open') {
                    console.log(`🎉 [Connection] Session ${connData.sessionName} is now CONNECTED!`);
                    
                    // نُحدث الحالة في فايربيس إلى متصل، ونحذف صورة الباركود الطويلة
                    await doc.ref.update({
                        status: 'connected',
                        qrCode: admin.firestore.FieldValue.delete(), 
                        updatedAt: admin.firestore.FieldValue.serverTimestamp()
                    });
                }
            }
        } catch (error) {
            // تجاهل أخطاء الشبكة المؤقتة
        }
    }, 5000);
};

// 4. مستمع طابور الرسائل
const startQueueListener = () => {
    console.log('📡 Listening for new messages in Firestore queue...');
    
    db.collection('whatsapp_messages_queue')
        .where('status', '==', 'pending')
        .onSnapshot(snapshot => {
            if (!snapshot.empty) {
                processQueue();
            }
        }, err => {});
};

// تشغيل كل المستمعين
startConnectionsListener();
startStatusChecker();
startQueueListener();