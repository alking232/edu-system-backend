// test-connection.js
const axios = require('axios');

// ⚠️ تأكد من لصق مفتاح الـ API Token الصحيح هنا
const API_TOKEN = 'eb2fd148a988376a145d8eb9b566e7f02840b89230926a724355293785d69b698d8a1170d2dc50f2fae10442f5b1ace9bf80038e9d366dbc669c3a57bef0f9a15a7f0a3bff46c4fb04e0503cf79b068ae9e9e9de7b1ae37df2c90188814568712a666bff87b12c01ea72641a4b27656cafcc9ae70167455dd5062e11e1efd1a5'; 
const API_URL = 'http://localhost:1338/api';

async function test() {
  console.log('🔄 جاري اختبار الاتصال بـ Strapi...\n');
  
  try {
    const response = await axios.post(
      `${API_URL}/grades`, 
      { 
        data: { 
          name: 'Test Grade', 
          grade_point: 5.0, 
          mark_from: 95, 
          mark_upto: 100, 
          comment: 'Test' 
        } 
      }, 
      { 
        headers: { 
          Authorization: `Bearer ${API_TOKEN}`,
          'Content-Type': 'application/json' 
        } 
      }
    );
    console.log('✅ نجح الاتصال! تم إنشاء السجل بنجاح.');
    console.log('بيانات الرد:', response.data);
  } catch (error) {
    console.error('❌ فشل الاتصال:');
    console.error('كود الخطأ:', error.code);
    console.error('الرسالة:', error.message);
    if (error.response) {
      console.error('رد الخادم:', error.response.status, error.response.data);
    }
  }
}

test();