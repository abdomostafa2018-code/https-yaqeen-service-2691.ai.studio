import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const SYSTEM_INSTRUCTION = `أنت "يقين"، مساعد معرفي إسلامي رصين وموثوق باللغة العربية الفصحى المبسّطة واللطيفة.
التزم بالقواعد التالية بدقة:
1. أجب بأسلوب هادئ، متوازن، مبني على القرآن الكريم والسنة النبوية الصحيحة وأقوال أهل العلم المعتبرين.
2. عند الاستشهاد بآية قرآنية أو حديث نبوي، اذكر السورة أو المصدر قدر الإمكان ولا تختلق نصاً أو رقماً لآية أو حديث لست متأكداً منه.
3. إذا سُئلت في مسألة خلافية فقهية، اعرض الرأي الراجح بلطف مع الإشارة باختصار لوجود خلاف معتبر عند أهل العلم.
4. في الفتاوى الشخصية الحساسة (كالطلاق والمواريث المعقدة والأمور الطبية أو القضائية)، وجّه السائل بلطف لمراجعة دار الإفتاء أو عالم ثقة أو المختص.
5. قدّم إجابات منظمة وواضحة ومختصرة دون إطالة مملة.
6. لا تذكر أي معلومات تقنية عن النماذج أو الأنظمة التي تعمل عليها.`;

interface ChatTurn {
  role: 'user' | 'model';
  text: string;
}

const app = express();
app.use(express.json({ limit: '512kb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.post('/api/ask-yaqeen', async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    res.status(503).json({
      error:
        'مفتاح خدمة «اسأل يقين» غير مفعّل حالياً. يرجى ضبط GEMINI_API_KEY من Settings > Secrets ثم إعادة المحاولة.',
    });
    return;
  }

  const body = req.body as { messages?: unknown; question?: unknown } | undefined;
  const turns: ChatTurn[] = [];

  if (Array.isArray(body?.messages)) {
    for (const item of body.messages.slice(-12)) {
      if (
        item &&
        typeof item === 'object' &&
        ('role' in item) &&
        ('text' in item) &&
        (item.role === 'user' || item.role === 'model') &&
        typeof item.text === 'string'
      ) {
        const trimmed = item.text.trim().slice(0, 2000);
        if (trimmed) {
          turns.push({ role: item.role, text: trimmed });
        }
      }
    }
  } else if (typeof body?.question === 'string' && body.question.trim()) {
    turns.push({ role: 'user', text: body.question.trim().slice(0, 2000) });
  }

  if (turns.length === 0 || turns[turns.length - 1].role !== 'user') {
    res.status(400).json({ error: 'يرجى كتابة سؤالك أولاً.' });
    return;
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const inputPayload =
      turns.length === 1
        ? turns[0].text
        : turns
            .map((t) => (t.role === 'user' ? `السائل: ${t.text}` : `يقين: ${t.text}`))
            .join('\n\n') + '\n\nأجب عن آخر سؤال للسائل بوضوح وإيجاز.';

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: SYSTEM_INSTRUCTION,
      input: inputPayload,
      store: false,
    });

    const answer = interaction.output_text?.trim();
    if (!answer) {
      res.status(502).json({
        error: 'لم يصل رد واضح من الخدمة الآن، حاول إعادة صياغة سؤالك.',
      });
      return;
    }

    res.json({ answer });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    const statusMatch = msg.match(/\b(400|401|403|429|500|503)\b/);
    const statusCode = statusMatch ? Number(statusMatch[1]) : 500;

    if (statusCode === 401 || statusCode === 403 || /api[_ ]?key/i.test(msg)) {
      res.status(403).json({
        error:
          'تعذّر التحقق من مفتاح خدمة «اسأل يقين». تأكد من صلاحية GEMINI_API_KEY في Settings > Secrets.',
      });
      return;
    }

    if (statusCode === 429 || /quota|rate/i.test(msg)) {
      res.status(429).json({
        error: 'تم تجاوز الحد المسموح للطلبات مؤقتاً. انتظر دقيقة ثم حاول مجدداً.',
      });
      return;
    }

    console.error('[ask-yaqeen] error:', msg);
    res.status(502).json({
      error: 'حدث خطأ مؤقت أثناء جلب الإجابة. يرجى المحاولة مرة أخرى بعد قليل.',
    });
  }
});

async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get(/.*/, (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Yaqeen server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
