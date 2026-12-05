// bot-lite.js — Telegram + Gemini boti (faqat @google/genai kerak, Telegram kutubxonasi shart emas)
// Ishga tushirish: node --env-file=.env bot-lite.js
// .env faylida: TELEGRAM_TOKEN, GEMINI_API_KEY, OWNER_NAME

const { GoogleGenAI } = require("@google/genai");

const TOKEN = process.env.TELEGRAM_TOKEN;
const GEMINI_KEY = process.env.GEMINI_API_KEY;
const OWNER = process.env.OWNER_NAME || "egam";

if (!TOKEN || TOKEN === "yangi_token") {
  console.error("TELEGRAM_TOKEN .env faylda yo'q yoki haqiqiy token yozilmagan.");
  process.exit(1);
}
if (!GEMINI_KEY || GEMINI_KEY === "yangi_kalit") {
  console.error("GEMINI_API_KEY .env faylda yo'q yoki haqiqiy kalit yozilmagan.");
  process.exit(1);
}

const ai = new GoogleGenAI({ apiKey: GEMINI_KEY, httpOptions:{apiVersion:"v1beta"}});
const API = `https://api.telegram.org/bot${TOKEN}`;

const SYSTEM = `Sen ${OWNER}ning shaxsiy yordamchisisan va u band bo'lgani uchun uning nomidan javob berasan.
Qisqa, samimiy va aniq yoz. Foydalanuvchi qaysi tilda yozsa, shu tilda javob ber.
Bilmagan narsangni o'ylab topma. Pul, parol yoki shaxsiy ma'lumot so'ralsa, "${OWNER} o'zi javob beradi" de.`;

const history = new Map();
const MAX_MESSAGES = 20;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function tg(method, body) {
  const res = await fetch(`${API}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body || {}),
  });
  return res.json();
}

async function handle(msg) {
  const chatId = msg.chat.id;
  const previous = history.get(chatId) || [];
  const contents = [...previous, { role: "user", parts: [{ text: msg.text }] }];

  try {
    await tg("sendChatAction", { chat_id: chatId, action: "typing" });

    const response = await ai.models.generateContent({
      model: "gemini-flash-latest",
      contents,
      config: { systemInstruction: SYSTEM },
    });

    const reply = response.text || "Kechirasiz, javob topa olmadim.";

    history.set(
      chatId,
      [...contents, { role: "model", parts: [{ text: reply }] }].slice(-MAX_MESSAGES)
    );

    await tg("sendMessage", { chat_id: chatId, text: reply.slice(0, 4000) });
  } catch (err) {
    console.error("Xatolik:", err.message);
    await tg("sendMessage", {
      chat_id: chatId,
      text: "Kechirasiz, hozir javob bera olmayapman.",
    });
  }
}

async function main() {
  const me = await tg("getMe");
  if (!me.ok) {
    console.error("Telegram token noto'g'ri:", me.description);
    process.exit(1);
  }
  console.log(`Bot ishga tushdi: @${me.result.username}`);

  let offset = 0;
  while (true) {
    try {
      const data = await tg("getUpdates", { offset, timeout: 30 });
      if (!data.ok) {
        console.error("Telegram xatosi:", data.description);
        await sleep(5000);
        continue;
      }
      for (const update of data.result) {
        offset = update.update_id + 1;
        if (update.message && update.message.text) handle(update.message);
      }
    } catch (err) {
      console.error("Ulanish xatosi:", err.message);
      await sleep(5000);
    }
  }
}

main();
