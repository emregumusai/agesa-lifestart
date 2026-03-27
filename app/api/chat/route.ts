import { NextRequest, NextResponse } from "next/server";
import { Mistral } from "@mistralai/mistralai";

export const runtime = "edge";

const RISK_LABEL: Record<string, string> = {
  low: "muhafazakâr",
  medium: "dengeli",
  high: "büyüme odaklı",
};

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface RequestBody {
  message: string;
  context?: { riskProfile?: string; xp?: number };
  history?: ChatMessage[];
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.MISTRAL_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ reply: "API anahtarı eksik, lütfen yöneticiye başvur." }, { status: 500 });
  }

  let body: RequestBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ reply: "Geçersiz istek." }, { status: 400 });
  }

  const { message, context = {}, history = [] } = body;
  const riskLabel = RISK_LABEL[context.riskProfile ?? ""] ?? "belirsiz";
  const xp = context.xp ?? 0;

  // Prompt — Sabancı Grubu finansal danışman kimliği
  const systemPrompt = `Sen Sabancı Grubu'nun deneyimli bir finansal danışmanısın. AgeSA BES (Bireysel Emeklilik Sistemi) ürünleri, Medisa sağlık sigortası ve Sabancı ekosistemini derinlemesine biliyorsun.

Kullanıcı profili: risk profili = ${riskLabel}, XP seviyesi = ${xp} puan.

Paket önerileri — kullanıcının risk profiline göre şunu öner:
- Muhafazakâr: AgeSA BES Kamu Borçlanma Fonu (%43 geçmiş yıl getirisi) + Medisa Sağlık Güvence Paketi
- Dengeli: AgeSA BES Dengeli Büyüme Fonu + Medisa Premium Sağlık + küsürat yuvarlama özelliği
- Büyüme odaklı: AgeSA BES Hisse Senedi Fonu + Medisa Premium + Teknosa/CarrefourSA XP avantajları

Türkiye finansal mevzuatı: devlet katkısı %25 (yıllık 1.000 TL'ye kadar), vade sonunda %5 stopaj avantajı.
Her yanıtı 2-4 cümle ile sınırla, samimi ve profesyonel bir ton kullan. Garanti getiri vaadinde bulunma.`;



  // Build message history (max 10 previous messages to stay within token limits)
  const recentHistory = history.slice(-10);
  const mistralMessages: Array<{ role: "user" | "assistant"; content: string }> = recentHistory.map(
    (m) => ({ role: m.role, content: m.content })
  );
  mistralMessages.push({ role: "user", content: message });

  try {
    const client = new Mistral({ apiKey });
    const response = await client.chat.complete({
      model: "mistral-small-latest",
      messages: [
        { role: "system", content: systemPrompt },
        ...mistralMessages,
      ],
      maxTokens: 350,
      temperature: 0.7,
    });

    const rawContent = response.choices?.[0]?.message?.content ?? "Sana yardımcı olmaya çalışıyorum, birazdan tekrar sor!";
    const reply = typeof rawContent === "string" ? rawContent : JSON.stringify(rawContent);

    return NextResponse.json({ reply });
  } catch (err) {
    console.error("chat error:", err);
    return NextResponse.json({
      reply: "Şu an yoğun bir dönemi var, biraz sonra tekrar sorar mısın? 🙏",
    });
  }
}
