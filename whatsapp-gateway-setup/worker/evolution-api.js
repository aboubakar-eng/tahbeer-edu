

// استدعاء dotenv في أول سطر للتأكد من قراءة ملف .env
require('dotenv').config();
const axios = require('axios');

// إذا لم يجد الرابط في .env، سيستخدم الرابط الافتراضي للدوكر
const API_URL = process.env.EVOLUTION_API_URL || 'http://localhost:8080';
const API_KEY = process.env.EVOLUTION_API_KEY || 'MySuperSecretKey123';

console.log(`🔗 Connecting to Evolution API at: ${API_URL}`);

const evolutionClient = axios.create({
    baseURL: API_URL,
    headers: {
        apikey: API_KEY,
        'Content-Type': 'application/json'
    },
    timeout: 30000
});

/**
 * إنشاء WhatsApp Instance
 * @param {string} instanceName
 */
const createInstance = async (instanceName) => {
    try {
        const response = await evolutionClient.post('/instance/create', {
            instanceName,
            integration: 'WHATSAPP-BAILEYS',
            qrcode: true,
            name: instanceName
        });

        console.log(`✅ Instance created: ${instanceName}`);
        return response.data;

    } catch (error) {
        console.error(
            `❌ Create instance error [${instanceName}]:`,
            error.response?.data || error.message
        );
        throw error;
    }
};

/**
 * الحصول على QR / بيانات الاتصال
 * @param {string} instanceName
 */
const connectInstance = async (instanceName) => {
    try {
        const response = await evolutionClient.get(
            `/instance/connect/${encodeURIComponent(instanceName)}`
        );
        return response.data;
    } catch (error) {
        console.error(
            `❌ Connect instance error [${instanceName}]:`,
            error.response?.data || error.message
        );
        throw error;
    }
};

/**
 * حذف Instance
 * @param {string} instanceName
 */
const deleteInstance = async (instanceName) => {
    try {
        const response = await evolutionClient.delete(
            `/instance/delete/${encodeURIComponent(instanceName)}`
        );
        console.log(`🗑️ Instance deleted: ${instanceName}`);
        return response.data;
    } catch (error) {
        console.error(
            `❌ Delete instance error [${instanceName}]:`,
            error.response?.data || error.message
        );
        throw error;
    }
};

/**
 * إرسال رسالة نصية من Instance محدد
 * @param {string} instanceName
 * @param {string} phone
 * @param {string} text
 */
const sendMessage = async (instanceName, phone, text) => {
    try {
        const formattedPhone = phone.startsWith('+')
            ? phone.substring(1)
            : phone;

        const response = await evolutionClient.post(
            `/message/sendText/${encodeURIComponent(instanceName)}`,
            {
                number: formattedPhone,
                text
            }
        );
        return response.data;
    } catch (error) {
        console.error(
            `❌ Evolution API Error [${instanceName}]:`,
            error.response?.data || error.message
        );
        throw error;
    }
};

/**
 * التحقق من حالة اتصال Instance
 * @param {string} instanceName
 */
const checkConnectionState = async (instanceName) => {
    try {
        const response = await evolutionClient.get(
            `/instance/connectionState/${encodeURIComponent(instanceName)}`
        );
        return response.data;
    } catch (error) {
        return null;
    }
};

module.exports = {
    createInstance,
    connectInstance,
    deleteInstance,
    sendMessage,
    checkConnectionState
};
