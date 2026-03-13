import express from 'express';
import { createServer as createViteServer } from 'vite';
import { Telegraf } from 'telegraf';
import { GoogleGenAI } from '@google/genai';
import path from 'path';
import dotenv from 'dotenv';
import admin from 'firebase-admin';
import { getFirestore } from 'firebase-admin/firestore';
import firebaseConfig from './firebase-applet-config.json';

dotenv.config();

// Initialize Firebase Admin
console.log('Initializing Firebase Admin...');
console.log(`Environment Project ID: ${process.env.GOOGLE_CLOUD_PROJECT}`);
console.log(`Config Project ID: ${firebaseConfig.projectId}`);
console.log(`Targeting Firestore Database: ${firebaseConfig.firestoreDatabaseId || '(default)'}`);

let firebaseApp: admin.app.App;
try {
  // Try initializing with default credentials (best for Cloud Run)
  firebaseApp = admin.initializeApp();
} catch (e) {
  // Fallback to config if default fails (e.g. local dev)
  console.log('Default initialization failed, falling back to config...');
  firebaseApp = admin.initializeApp({
    projectId: firebaseConfig.projectId,
  });
}

// Use the specific database ID from the config if provided
const db = getFirestore(firebaseApp, firebaseConfig.firestoreDatabaseId);

const app = express();
const PORT = 3000;

// Initialize Gemini
const geminiKey = process.env.GEMINI_API_KEY;
if (!geminiKey) {
  console.error('CRITICAL: GEMINI_API_KEY is not set in the environment.');
} else {
  console.log(`GEMINI_API_KEY detected (length: ${geminiKey.length})`);
}
const ai = new GoogleGenAI({ apiKey: geminiKey || 'MISSING_KEY' });

// AI Moderation Logic
async function analyzeMessage(text: string, threshold: number) {
  try {
    if (!geminiKey || geminiKey === 'MISSING_KEY') {
      throw new Error('GEMINI_API_KEY is missing or invalid');
    }

    const prompt = `Analyze the following Telegram message for toxicity, spam, hate speech, or harassment. 
    Return a JSON object with:
    - isToxic: boolean
    - severity: number (0 to 1)
    - reason: string (short explanation)
    - action: string ("none", "delete", "warn", "ban")
    
    Message: "${text}"`;

    const response = await ai.models.generateContent({
      model: "gemini-1.5-flash", // Using a more stable model name for compatibility
      contents: prompt,
      config: {
        responseMimeType: "application/json"
      }
    });

    if (!response.text) {
      throw new Error('Empty response from Gemini');
    }

    const analysis = JSON.parse(response.text);
    return analysis;
  } catch (error: any) {
    console.error('AI Moderation Error Detail:', error);
    return { isToxic: false, severity: 0, reason: 'Analysis failed', action: 'none' };
  }
}

// Initialize Telegram Bot
const bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN || '');

// Bootstrap default settings if they don't exist
async function bootstrapSettings() {
  try {
    const settingsRef = db.collection('settings').doc('default');
    const doc = await settingsRef.get();
    if (!doc.exists) {
      console.log('Initializing default settings in Firestore...');
      await settingsRef.set({
        toxicityThreshold: 0.7,
        autoBan: false,
        welcomeMessage: 'Welcome to the group! Please follow the rules.',
        enabled: true
      });
    }
  } catch (e) {
    console.error('Bootstrap Error:', e);
  }
}

bootstrapSettings();

bot.on('text', async (ctx) => {
  const groupId = ctx.chat.id.toString();
  const text = ctx.message.text;
  
  // Fetch settings for this group
  let threshold = 0.7;
  let autoBan = false;
  let enabled = true;

  try {
    const settingsDoc = await db.collection('settings').doc('default').get();
    if (settingsDoc.exists) {
      const data = settingsDoc.data();
      threshold = data?.toxicityThreshold ?? 0.7;
      autoBan = data?.autoBan ?? false;
      enabled = data?.enabled ?? true;
    }
  } catch (e) {
    console.error('Error fetching settings:', e);
  }

  if (!enabled) return;

  const analysis = await analyzeMessage(text, threshold);

  if (analysis.isToxic && analysis.severity >= threshold) {
    try {
      await ctx.deleteMessage();
      const warningMsg = await ctx.reply(`@${ctx.from.username || ctx.from.first_name}, your message was removed. Reason: ${analysis.reason}`);
      
      // Log to Firestore
      await db.collection('logs').doc('default').collection('entries').add({
        timestamp: new Date().toISOString(),
        userId: ctx.from.id.toString(),
        username: ctx.from.username || ctx.from.first_name,
        action: (analysis.action === 'ban' && autoBan) ? 'ban' : 'delete',
        reason: analysis.reason,
        messageText: text
      });

      if (analysis.action === 'ban' && autoBan) {
        await ctx.banChatMember(ctx.from.id);
        await ctx.reply(`User @${ctx.from.username || ctx.from.first_name} has been banned for severe violations.`);
      }
    } catch (e) {
      console.error('Action Error:', e);
    }
  }
});

bot.on('new_chat_members', async (ctx) => {
  try {
    const settingsDoc = await db.collection('settings').doc('default').get();
    if (settingsDoc.exists) {
      const welcome = settingsDoc.data()?.welcomeMessage;
      if (welcome) await ctx.reply(welcome);
    }
  } catch (e) {
    console.error('Welcome Error:', e);
  }
});

// Bot Webhook / Polling
bot.launch().catch(err => console.error('Bot Launch Error:', err));

// API Routes
app.use(express.json());
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// Vite Integration
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => res.sendFile(path.join(distPath, 'index.html')));
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
