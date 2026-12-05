// bot-gemini.js — Telegram + Gemini avto-javob boti (bepul variant)
// O'rnatish: npm install node-telegram-bot-api @google/genai
// Ishga tushirish (Git Bash):
//   TELEGRAM_TOKEN=... GEMINI_API_KEY=... OWNER_NAME="Ismingiz" node bot-gemini.js

const TB = require("node-telegram-bot-api");
const TelegramBot = TB.default || TB;
const { GoogleGenAI } = require("@google/genai");

const bot = new TelegramBot(process.env.TELEGRAM_TOKEN, { polling: true });
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const OWNER = process.env.OWNER_NAME || "egam";

const SYSTEM = `Sen ${OWNER}ning shaxsiy yordamchisisan va u band bo'lgani uchun uning nomidan javob berasan.
Qisqa, samimiy va aniq yoz. Foydalanuvchi qaysi tilda yozsa, shu tilda javob ber.
Bilmagan narsangni o'ylab topma. Pul, parol yoki shaxsiy ma'lumot so'ralsa, "${OWNER} o'zi javob beradi" de.`;

// Har bir chat uchun oxirgi xabarlar tarixi
const history = new Map();
const MAX_MESSAGES = 20;

bot.on("message", async (msg) => {
  if (!msg.text) return;
  const chatId = msg.chat.id;

  const previous = history.get(chatId) || [];
  const contents = [
    ...previous,
    { role: "user", parts: [{ text: msg.text }] },
  ];

  try {
    await bot.sendChatAction(chatId, "typing");

    const response = await ai.models.generateContent({
      model: "gemini-flash-latest",
      contents,
      config: { systemInstruction: SYSTEM },
    });

    const reply = response.text || "Kechirasiz, javob topa olmadim.";

    history.set(
      chatId,
      [...contents, { role: "model", parts: [{ text: reply }] }].slice(
        -MAX_MESSAGES
      )
    );

    await bot.sendMessage(chatId, reply);
  } catch (err) {
    console.error("Xatolik:", err);
    await bot.sendMessage(chatId, "Kechirasiz, hozir javob bera olmayapman.");
  }
});

console.log("Bot ishga tushdi...");
