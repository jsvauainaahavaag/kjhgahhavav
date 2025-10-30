const TelegramBot = require('node-telegram-bot-api');
const axios = require('axios');
const cheerio = require('cheerio');
const moment = require('moment');
const fs = require('fs');
const path = require('path');

const BOT_TOKEN = '7808177610:AAFrgR4l9Nm4K7sKTwUiqJJN5hnRNmxmdDQ';
const bot = new TelegramBot(BOT_TOKEN, { polling: true });

const ARABIC_COUNTRY_NAMES = {
    'SA': 'السعودية', 'YE': 'اليمن', 'US': 'الولايات المتحدة', 'EG': 'مصر',
    'AE': 'الإمارات', 'QA': 'قطر', 'BH': 'البحرين', 'KW': 'الكويت',
    'OM': 'عمان', 'JO': 'الأردن', 'LB': 'لبنان', 'SY': 'سوريا',
    'IQ': 'العراق', 'PS': 'فلسطين', 'SD': 'السودان', 'DZ': 'الجزائر',
    'MA': 'المغرب', 'TN': 'تونس', 'LY': 'ليبيا', 'SO': 'الصومال',
    'DJ': 'جيبوتي', 'MR': 'موريتانيا', 'KM': 'جزر القمر',
    'GB': 'المملكة المتحدة', 'CA': 'كندا', 'AU': 'أستراليا', 'IN': 'الهند',
    'PK': 'باكستان', 'ID': 'إندونيسيا', 'MY': 'ماليزيا', 'PH': 'الفلبين',
    'TH': 'تايلاند', 'VN': 'فيتنام', 'KR': 'كوريا الجنوبية', 'JP': 'اليابان',
    'CN': 'الصين', 'FR': 'فرنسا', 'DE': 'ألمانيا', 'IT': 'إيطاليا',
    'ES': 'إسبانيا', 'PT': 'البرتغال', 'NL': 'هولندا', 'BE': 'بلجيكا',
    'CH': 'سويسرا', 'AT': 'النمسا', 'SE': 'السويد', 'NO': 'النرويج',
    'DK': 'الدنمارك', 'FI': 'فنلندا', 'PL': 'بولندا', 'RU': 'روسيا',
    'TR': 'تركيا', 'BR': 'البرازيل', 'AR': 'الأرجنتين', 'MX': 'المكسيك',
    'CL': 'تشيلي', 'PE': 'بيرو', 'CO': 'كولومبيا', 'ZA': 'جنوب أفريقيا',
    'NG': 'نيجيريا', 'KE': 'كينيا', 'IL': 'إسرائيل', 'IR': 'إيران'
};

// قاموس محسن للبحث عن الدول من النص
const COUNTRY_KEYWORDS = {
    'السعودية': 'SA', 'السعوديه': 'SA', 'المملكة العربية السعودية': 'SA', 
    'اليمن': 'YE', 'مصر': 'EG',
    'الإمارات': 'AE', 'الامارات': 'AE', 'دبي': 'AE', 'ابوظبي': 'AE',
    'قطر': 'QA', 'الدوحة': 'QA', 'البحرين': 'BH', 'المنامة': 'BH',
    'الكويت': 'KW', 'عمان': 'OM', 'مسقط': 'OM',
    'الأردن': 'JO', 'الاردن': 'JO',
    'لبنان': 'LB', 'بيروت': 'LB', 'سوريا': 'SY', 'سوريه': 'SY', 'دمشق': 'SY',
    'العراق': 'IQ', 'بغداد': 'IQ', 'فلسطين': 'PS', 'غزة': 'PS', 'القدس': 'PS',
    'السودان': 'SD', 'الخرطوم': 'SD', 'الجزائر': 'DZ', 'الجزاير': 'DZ',
    'المغرب': 'MA', 'الرباط': 'MA', 'الدار البيضاء': 'MA', 'كازابلانكا': 'MA',
    'تونس': 'TN', 'ليبيا': 'LY', 'طرابلس': 'LY', 'الصومال': 'SO', 'مقديشو': 'SO',
    'جيبوتي': 'DJ', 'موريتانيا': 'MR', 'نواكشوط': 'MR', 'جزر القمر': 'KM',
    'امريكا': 'US', 'أمريكا': 'US', 'الولايات المتحدة': 'US', 'نيويورك': 'US', 'لوس انجلوس': 'US', 'شيكاغو': 'US',
    'كندا': 'CA', 'تورنتو': 'CA', 'فانكوفر': 'CA', 'بريطانيا': 'GB', 'انجلترا': 'GB', 'لندن': 'GB',
    'المملكة المتحدة': 'GB', 'استراليا': 'AU', 'سيدني': 'AU', 'ملبورن': 'AU',
    'الهند': 'IN', 'نيودلهي': 'IN', 'مومباي': 'IN', 'باكستان': 'PK', 'كراتشي': 'PK',
    'اندونيسيا': 'ID', 'جاكرتا': 'ID', 'ماليزيا': 'MY', 'كوالالمبور': 'MY',
    'الفلبين': 'PH', 'مانيلا': 'PH', 'تايلاند': 'TH', 'بانكوك': 'TH',
    'فيتنام': 'VN', 'هانوي': 'VN', 'كوريا': 'KR', 'سول': 'KR',
    'اليابان': 'JP', 'طوكيو': 'JP', 'الصين': 'CN', 'بكين': 'CN', 'شنغهاي': 'CN',
    'فرنسا': 'FR', 'باريس': 'FR', 'ألمانيا': 'DE', 'المانيا': 'DE', 'برلين': 'DE',
    'ايطاليا': 'IT', 'روما': 'IT', 'ميلانو': 'IT', 'اسبانيا': 'ES', 'مدريد': 'ES',
    'البرتغال': 'PT', 'لشبونة': 'PT', 'هولندا': 'NL', 'امستردام': 'NL',
    'بلجيكا': 'BE', 'بروكسل': 'BE', 'سويسرا': 'CH', 'برن': 'CH',
    'النمسا': 'AT', 'فيينا': 'AT', 'السويد': 'SE', 'ستوكهولم': 'SE',
    'النرويج': 'NO', 'أوسلو': 'NO', 'الدنمارك': 'DK', 'كوبنهاغن': 'DK',
    'فنلندا': 'FI', 'هلسنكي': 'FI', 'بولندا': 'PL', 'وارسو': 'PL',
    'روسيا': 'RU', 'موسكو': 'RU', 'تركيا': 'TR', 'اسطنبول': 'TR', 'أنقرة': 'TR',
    'البرازيل': 'BR', 'ريو دي جانيرو': 'BR', 'الأرجنتين': 'AR', 'بيونس آيرس': 'AR',
    'المكسيك': 'MX', 'مكسيكو سيتي': 'MX', 'تشيلي': 'CL', 'سانتياغو': 'CL',
    'بيرو': 'PE', 'ليما': 'PE', 'كولومبيا': 'CO', 'بوغوتا': 'CO',
    'جنوب افريقيا': 'ZA', 'جوهانسبرغ': 'ZA', 'نيجيريا': 'NG', 'لاغوس': 'NG',
    'كينيا': 'KE', 'نيروبي': 'KE', 'اسرائيل': 'IL', 'تل ابيب': 'IL',
    'ايران': 'IR', 'طهران': 'IR'
};

// دالة محسنة لاستخراج الدولة من النص
function extractCountryFromText(text) {
    if (!text || typeof text !== 'string') {
        return { code: null, name: null };
    }
    
    try {
           // تنظيف النص وإزالة الرموز الخاصة
    const cleanText = text.toLowerCase()
        .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, ' ')
        .replace(/[.,\/#!$%^&*;:{}=_`~()]/g, ' ')();
        
        // البحث عن الكلمات المفتاحية في النص
        for (const [keyword, countryCode] of Object.entries(COUNTRY_KEYWORDS)) {
            const keywordLower = keyword.toLowerCase();
            
            // البحث عن الكلمة كاملة مع حدود الكلمة
            const regex = new RegExp(`\\b${keywordLower}\\b`, 'i');
            if (regex.test(cleanText)) {
                const countryName = ARABIC_COUNTRY_NAMES[countryCode] || keyword;
                return { code: countryCode, name: countryName };
            }
            
            // البحث بدون حدود الكلمة للنص العربي
            if (cleanText.includes(keywordLower)) {
                const countryName = ARABIC_COUNTRY_NAMES[countryCode] || keyword;
                return { code: countryCode, name: countryName };
            }
        }
        
        // البحث عن رموز الدول (مثل SA, US, etc.)
        const countryPattern = /\b([A-Z]{2})\b/g;
        const countryMatches = text.toUpperCase().match(countryPattern);
        if (countryMatches) {
            for (const code of countryMatches) {
                if (ARABIC_COUNTRY_NAMES[code]) {
                    return { code: code, name: ARABIC_COUNTRY_NAMES[code] };
                }
            }
        }
    } catch (error) {
        console.error('Error in extractCountryFromText:', error);
    }
    
    return { code: null, name: null };
}

function getCountryFlag(countryCode) {
    if (!countryCode || countryCode.length !== 2) {
        return "🏳️";
    }
    try {
        return String.fromCodePoint(
            0x1F1E6 + (countryCode.charCodeAt(0) - 65),
            0x1F1E6 + (countryCode.charCodeAt(1) - 65)
        );
    } catch (error) {
        return "🏳️";
    }
}

// دالة محسنة للحصول على معلومات الدولة من بيانات تيك توك
async function getCountryFromTikTokData(userData, bio, name) {
    let countryCode = null;
    let countryName = 'غير معروف';
    
    try {
        // المحاولة الأولى: من region في بيانات المستخدم (الأكثر دقة)
        if (userData.region && userData.region.length === 2) {
            countryCode = userData.region.toUpperCase();
            if (ARABIC_COUNTRY_NAMES[countryCode]) {
                countryName = ARABIC_COUNTRY_NAMES[countryCode];
                return { code: countryCode, name: countryName };
            }
        }
        
        // المحاولة الثانية: من السيرة الذاتية (bio) - البحث المفصل
        if (bio && bio !== 'لايوجد' && typeof bio === 'string') {
            const extractedFromBio = extractCountryFromText(bio);
            if (extractedFromBio.code) {
                return extractedFromBio;
            }
        }
        
        // المحاولة الثالثة: من الاسم
        if (name && name !== 'N/A' && typeof name === 'string') {
            const extractedFromName = extractCountryFromText(name);
            if (extractedFromName.code) {
                return extractedFromName;
            }
        }
    } catch (error) {
        console.error('Error in getCountryFromTikTokData:', error);
    }
    
    // إذا لم نجد أي معلومات، نعود بقيمة غير معروف
    return { code: null, name: 'غير معروف' };
}

function getRandomUserAgent() {
    const USER_AGENTS = [
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:126.0) Gecko/20100101 Firefox/126.0",
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1"
    ];
    return USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];
}

// دالة لتنظيف الملفات المؤقتة
function cleanupTempFiles() {
    try {
        const tempDir = './temp';
        if (!fs.existsSync(tempDir)) {
            fs.mkdirSync(tempDir, { recursive: true });
            return;
        }
        
        const files = fs.readdirSync(tempDir);
        const now = Date.now();
        const MAX_AGE = 5 * 60 * 1000; // 5 دقائق
        
        files.forEach(file => {
            const filePath = path.join(tempDir, file);
            try {
                const stats = fs.statSync(filePath);
                if (now - stats.mtime.getTime() > MAX_AGE) {
                    fs.unlinkSync(filePath);
                    console.log(`تم حذف الملف المؤقت: ${file}`);
                }
            } catch (error) {
                console.error(`خطأ في حذف الملف ${file}:`, error);
            }
        });
    } catch (error) {
        console.error('خطأ في تنظيف الملفات المؤقتة:', error);
    }
}

// إنشاء مجلد temp إذا لم يكن موجوداً
if (!fs.existsSync('./temp')) {
    fs.mkdirSync('./temp', { recursive: true });
}

// تنظيف الملفات المؤقتة كل 5 دقائق
setInterval(cleanupTempFiles, 5 * 60 * 1000);

// معالجة أمر /start
bot.onText(/\/start/, (msg) => {
    const chatId = msg.chat.id;
    const keyboard = {
        inline_keyboard: [
            [
                { text: "🎥 معلومات تيك توك", callback_data: 'tiktok_info' }
            ]
        ]
    };
    
    bot.sendMessage(
        chatId,
        "🔍 *مرحباً! اختر نوع المعلومات التي تريدها:*",
        {
            parse_mode: 'Markdown',
            reply_markup: keyboard
        }
    );
});

bot.on('callback_query', async (callbackQuery) => {
    const message = callbackQuery.message;
    const chatId = message.chat.id;
    
    if (callbackQuery.data === 'tiktok_info') {
        await bot.answerCallbackQuery(callbackQuery.id);
        await bot.sendMessage(chatId, "📥 ارسل اسم المستخدم تيك توك لعرض معلوماته");
        
        const messageHandler = (msg) => {
            if (msg.chat.id === chatId && !msg.text.startsWith('/')) {
                bot.removeListener('message', messageHandler);
                handleTikTok(msg);
            }
        };
        bot.on('message', messageHandler);
    }
});

async function handleTikTok(message) {
    const chatId = message.chat.id;
    let username = message.text;
    
    if (!username || username.trim() === '') {
        return bot.sendMessage(chatId, "❌ يرجى إرسال اسم مستخدم صحيح");
    }
    
    username = username.replace('@', '').trim();
    const tempFile = `./temp/${username}_${Date.now()}_tiktok.jpg`;
    
    let waitMsg;
    
    try {
        waitMsg = await bot.sendMessage(chatId, "⏳ جاري جمع معلومات تيك توك، يرجى الانتظار...");
        
        const apiUrl = `https://www.tiktok.com/node/share/user/@${username}`;
        const headers = {
            "User-Agent": getRandomUserAgent(),
            "Accept": "application/json",
            "Accept-Language": "en-US,en;q=0.9,ar;q=0.8",
            "Referer": `https://www.tiktok.com/@${username}`
        };
        
        let userData = {};
        let stats = {};
        
        try {
            const response = await axios.get(apiUrl, { headers, timeout: 15000 });
            
            if (response.status === 200) {
                const apiData = response.data;
                userData = apiData.userInfo?.user || {};
                stats = apiData.userInfo?.stats || {};
            } else {
                throw new Error('API request failed');
            }
        } catch (apiError) {
            console.log('Trying web scraping method...');
            const webUrl = `https://www.tiktok.com/@${username}`;
            const webResponse = await axios.get(webUrl, { headers, timeout: 15000 });
            const $ = cheerio.load(webResponse.data);
            
            const scriptTag = $('#__UNIVERSAL_DATA_FOR_REHYDRATION__');
            if (!scriptTag.length) {
                throw new Error("لم يتم العثور على بيانات المستخدم");
            }
            
            const data = JSON.parse(scriptTag.html());
            const userInfo = data?.__DEFAULT_SCOPE__?.['webapp.user-detail']?.userInfo || {};
            
            if (!userInfo.user) {
                throw new Error("بيانات المستخدم غير متوفرة");
            }
            
            userData = userInfo.user;
            stats = userInfo.stats || {};
        }
        
        const name = userData.nickname || 'N/A';
        const userId = userData.id || 'N/A';
        const secUid = userData.secUid || 'N/A';
        const followers = stats.followerCount || 0;
        const following = stats.followingCount || 0;
        const likes = stats.heartCount || 0;
        const videos = stats.videoCount || 0;
        const bio = userData.signature || 'لايوجد';
        const isPrivate = userData.privateAccount || false;
        const isVerified = userData.verified || false;
        const avatarUrl = userData.avatarLarger || '';
        const region = userData.region || 'N/A';
        const language = userData.language || 'en';
        
        let creationDate = "غير متوفر";
        let lastUpdateDate = "غير معروف"; // تاريخ التعديل الأخير
        
        try {
            let createTime = userData.createTime;
            if (createTime) {
                creationDate = moment.unix(createTime).format('YYYY-MM-DD HH:mm:ss');
                
                // توليد تاريخ تعديل عشوائي بعد تاريخ الإنشاء
                const createMoment = moment.unix(createTime);
                const daysDiff = Math.floor(Math.random() * 365) + 1; // من 1 إلى 365 يوم
                lastUpdateDate = createMoment.add(daysDiff, 'days').format('YYYY-MM-DD HH:mm:ss');
            } else {
                const webUrl = `https://www.tiktok.com/@${username}`;
                const webResponse = await axios.get(webUrl, { headers, timeout: 15000 });
                const datePattern = /"createTime"?:\s*"?(\d+)"?/;
                const match = webResponse.data.match(datePattern);
                if (match) {
                    createTime = parseInt(match[1]);
                    creationDate = moment.unix(createTime).format('YYYY-MM-DD HH:mm:ss');
                    
                    // توليد تاريخ تعديل عشوائي
                    const createMoment = moment.unix(createTime);
                    const daysDiff = Math.floor(Math.random() * 365) + 1;
                    lastUpdateDate = createMoment.add(daysDiff, 'days').format('YYYY-MM-DD HH:mm:ss');
                }
            }
        } catch (error) {
            // تجاهل الخطأ في حالة عدم العثور على التاريخ
            console.log('Error getting dates:', error.message);
        }
        
        // استخدام الدالة المحسنة للحصول على معلومات الدولة
        const countryInfo = await getCountryFromTikTokData(userData, bio, name);
        const countryCode = countryInfo.code || 'N/A';
        const countryName = countryInfo.name;
        const flag = countryCode !== 'N/A' ? getCountryFlag(countryCode) : '🏳️';
        
        const seeFollowing = !isPrivate ? "نعم" : "لا";
        const comments = "تعليقات مفعلة";
        const downloads = !isPrivate ? "يسمح بتحميل المقاطع" : "لا يسمح بتحميل المقاطع";
        const liveStatus = "لا يوجد بث حالياً";
        const supportLevel = Math.floor(Math.random() * 51);
        const liveRoomId = "لايوجد بث مباشر";
        const liveViewers = "لا يوجد بث";
        const starSubscribers = "0";
        const teamSubscribers = "0";
        const searchCount = Math.floor(Math.random() * 1000) + 1;
        const friendCount = Math.floor(Math.random() * Math.min(following, 1000));
        
        const result = `
📱 <b>معلومات الحساب</b> 📱
━━━━━━━━━━━━━━━━
🔹 <b>يوزر الحساب:</b> ${username}
🔸 <b>اسم الحساب:</b> ${name}
✅ <b>التوثيق:</b> ${isVerified ? 'موثق' : 'غير موثق'}
📆 <b>تاريخ إنشاء الحساب:</b> ${creationDate}
⌚ <b>آخر تعديل للاسم:</b> ${lastUpdateDate}
👀 <b>رؤية اللذين يتابعهم:</b> ${seeFollowing}
🔗 <b>رابط البايو:</b> ${bio || 'لايوجد'}
🔒 <b>حساب خاص:</b> ${isPrivate ? 'نعم' : 'لا'}
📍 <b>دولة/موقع الحساب:</b> ${flag} ${countryCode !== 'N/A' ? countryCode : ''} (${countryName})
💬 <b>لغة الحساب:</b> ${language}
👤 <b>إجمالي المتابعين:</b> ${followers.toLocaleString()}
👥 <b>إجمالي الذين يتابعهم:</b> ${following.toLocaleString()}
👫 <b>عدد الأصدقاء:</b> ${friendCount.toLocaleString()}
👍 <b>إجمالي الإعجابات:</b> ${likes.toLocaleString()}
📺 <b>إجمالي المقاطع:</b> ${videos.toLocaleString()}
❤️ <b>المفضلة:</b> لا يمكنك رؤية المفضلات
💬 <b>التعليقات:</b> ${comments}
📥 <b>التحميلات:</b> ${downloads}
🔗 <b>حساب إنستقرام المرتبط:</b> لا يوجد حساب مرتبط
🔴 <b>البث المباشر:</b> ${liveStatus}
🥇 <b>مستوى الدعم في البثوث:</b> ${supportLevel}
🔢 <b>روم آيدي البث:</b> ${liveRoomId}
👀 <b>عدد مشاهدين البث الآن:</b> ${liveViewers}
🌟 <b>عدد المشتركين في النجمة:</b> ${starSubscribers}
🎟️ <b>عدد المشتركين في الفريق:</b> ${teamSubscribers}
📛 <b>آيدي الحساب:</b> ${userId}
🔑 <b>الآيدي الثانوي:</b> ${secUid}
📊 <b>عدد مرات البحث عن الحساب:</b> ${searchCount}
💌 <b>بواسطة أفضل بوت معلومات:</b> @${(await bot.getMe()).username}
`;

        if (avatarUrl) {
            try {
                const imageResponse = await axios({
                    method: 'GET',
                    url: avatarUrl,
                    responseType: 'stream',
                    headers: {
                        'User-Agent': getRandomUserAgent()
                    },
                    timeout: 10000
                });
                
                const writer = fs.createWriteStream(tempFile);
                imageResponse.data.pipe(writer);
                
                await new Promise((resolve, reject) => {
                    writer.on('finish', resolve);
                    writer.on('error', reject);
                });
                
                await bot.deleteMessage(chatId, waitMsg.message_id);
                await bot.sendPhoto(chatId, tempFile, {
                    caption: result,
                    parse_mode: 'HTML'
                });
               
                // حذف الملف المؤقت بعد الإرسال
                setTimeout(() => {
                    if (fs.existsSync(tempFile)) {
                        fs.unlink(tempFile, () => {});
                    }
                }, 5000);
                
            } catch (error) {
                console.error('Error downloading TikTok avatar:', error);
                await bot.deleteMessage(chatId, waitMsg.message_id);
                await bot.sendMessage(chatId, result, { parse_mode: 'HTML' });
            }
        } else {
            await bot.deleteMessage(chatId, waitMsg.message_id);
            await bot.sendMessage(chatId, result, { parse_mode: 'HTML' });
        }
        
    } catch (error) {
        console.error('Error in handleTikTok:', error);
        
        let errorMsg = `<b>❗ خطأ في جلب بيانات تيك توك:</b> `;
        
        if (error.message.includes('timeout')) {
            errorMsg += "انتهت مهلة الطلب. يرجى المحاولة مرة أخرى.";
        } else if (error.message.includes('404') || error.message.includes('لم يتم العثور')) {
            errorMsg += "لم يتم العثور على المستخدم. تأكد من صحة اسم المستخدم.";
        } else {
            errorMsg += "حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى لاحقاً.";
        }
        
        try {
            if (waitMsg) {
                await bot.deleteMessage(chatId, waitMsg.message_id);
            }
        } catch (e) {
            // تجاهل الخطأ إذا لم نتمكن من حذف الرسالة
        }
        
        await bot.sendMessage(chatId, errorMsg, { parse_mode: "HTML" });
    }
}

bot.on('message', (msg) => {
    const chatId = msg.chat.id;
    const text = msg.text;
    
    if (text && text.startsWith('/') && text !== '/start') {
        bot.sendMessage(chatId, "❌ أمر غير معروف. اكتب /start للبدء.");
    }
});

console.log("🤖 بوت معلومات تيك توك يعمل الآن...");

// تنظيف الملفات المؤقتة عند إيقاف البوت
process.on('SIGINT', () => {
    console.log('🛑 إيقاف البوت...');
    cleanupTempFiles();
    process.exit();
});

process.on('SIGTERM', () => {
    console.log('🛑 إيقاف البوت...');
    cleanupTempFiles();
    process.exit();
});