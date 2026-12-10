const { db, admin } = require('./firebase-config');
const { sendMessage } = require('./evolution-api');
const { sleep, getRandomDelay, addSpintax } = require('./anti-ban');

let isProcessing = false;

const processQueue = async () => {
    if (isProcessing) return; // منع التداخل إذا كان الطابور قيد المعالجة بالفعل
    isProcessing = true;

    try {
        // سحب الرسائل المعلقة (بحد أقصى 15 رسالة في الدفعة الواحدة)
        const snapshot = await db.collection('whatsapp_messages_queue')
            .where('status', '==', 'pending')
            .orderBy('createdAt', 'asc')
            .limit(15)
            .get();

        if (snapshot.empty) {
            isProcessing = false;
            return;
        }

        console.log(`\n📦 [Queue] Found ${snapshot.size} pending messages.`);

        for (const doc of snapshot.docs) {
            const message = doc.data();
            
            // 1. تغيير الحالة إلى قيد المعالجة
            await doc.ref.update({ status: 'processing' });
            console.log(`⚙️ [Processing] Sending message to ${message.recipientPhone}...`);
            
            try {
                // 2. تحديد الجلسة المستخدمة للإرسال
                let sessionName = message.assignedSession;

                if (!sessionName || sessionName === 'auto') {
                    const connSnapshot = await db.collection('whatsapp_connections')
                        .where('complexId', '==', message.complexId)
                        .where('status', '==', 'connected')
                        .limit(1)
                        .get();

                    if (connSnapshot.empty) {
                        throw new Error(`No connected WhatsApp session found for complex: ${message.complexId}`);
                    }

                    sessionName = connSnapshot.docs[0].data().sessionName;
                }

                // 3. تطبيق الحماية وتغيير النص قليلاً
                const finalMessage = addSpintax(message.messageText);
                
                // 4. إرسال الرسالة عبر البوابة
                await sendMessage(sessionName, message.recipientPhone, finalMessage);
                
                // 5. تحديث الحالة إلى تم الإرسال
                await doc.ref.update({
                    status: 'sent',
                    processedAt: admin.firestore.FieldValue.serverTimestamp()
                });
                
                console.log(`✅ [Success] Delivered to ${message.recipientPhone}`);
                
            } catch (error) {
                // 5. في حال الفشل، زيادة العداد
                const retryCount = (message.retryCount || 0) + 1;
                const status = retryCount >= 3 ? 'failed' : 'pending'; // 3 محاولات كحد أقصى
                
                await doc.ref.update({
                    status: status,
                    retryCount: retryCount,
                    errorDetail: error.message,
                    updatedAt: admin.firestore.FieldValue.serverTimestamp()
                });
                console.log(`❌ [Error] Failed to send to ${message.recipientPhone}. Retry: ${retryCount}/3`);
            }

            // 6. تأخير عشوائي بين كل رسالة وأخرى (Anti-Ban)
            const delay = getRandomDelay(8000, 22000);
            console.log(`⏳ [Anti-Ban] Sleeping for ${(delay / 1000).toFixed(1)} seconds...`);
            await sleep(delay);
        }
        
        // 7. إذا تمت معالجة دفعة كاملة (15 رسالة)، نأخذ استراحة أطول
        if (snapshot.size === 15) {
            console.log(`🛑 [Anti-Ban] Batch complete. Taking a 3 minute break...`);
            await sleep(180000); // 3 دقائق
            // استدعاء الدالة مجدداً لمعالجة الدفعة التالية بعد الاستراحة
            processQueue();
        }

    } catch (error) {
        console.error('🔥 [Queue Error]', error);
    } finally {
        isProcessing = false;
    }
};

module.exports = { processQueue };
