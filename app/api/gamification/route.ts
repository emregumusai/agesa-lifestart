import { NextRequest, NextResponse } from "next/server";
import { Mistral } from "@mistralai/mistralai";

export const runtime = "edge";

const client = new Mistral({ apiKey: process.env.MISTRAL_API_KEY! });

export async function POST(req: NextRequest) {
  try {
    const { xp, streakDays, completedModules, totalModules } = await req.json();

    const prompt = `Sen AgeSA'nın finansal koç yapay zekasısın. Kullanıcının öğrenme gamification durumunu değerlendir ve JSON formatında 3 mesaj üret.

Kullanıcı verileri:
- Toplam XP: ${xp}
- Ardışık gün sayısı (streak): ${streakDays}
- Tamamlanan modül: ${completedModules} / ${totalModules}

Şu 3 mesajı JSON olarak üret:
{
  "streak_yorumu": "${streakDays} günlük serini yorumla. Heyecanlı, kısa, 1 cümle. 3+ günse 🔥 ekle.",
  "rozet_onerisi": "XP ve tamamlama durumuna göre bir sonraki rozetin ne olduğunu söyle. 1 cümle.",
  "motivasyon": "Genel motivasyon mesajı. Sabancı ekosisteminden (Teknosa, CarrefourSA) bir avantaja değin. 1-2 cümle."
}

SADECE geçerli JSON döndür.`;

    const response = await client.chat.complete({
      model: "mistral-small-latest",
      messages: [{ role: "user", content: prompt }],
      maxTokens: 250,
      temperature: 0.7,
      responseFormat: { type: "json_object" },
    });

    const rawContent = response.choices?.[0]?.message?.content ?? "{}";
    const raw = typeof rawContent === "string" ? rawContent : JSON.stringify(rawContent);
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = {
        streak_yorumu: `${streakDays} günlük serin var — harika! 🔥`,
        rozet_onerisi: "Bir sonraki rozete çok az kaldı, devam et!",
        motivasyon: "XP'lerin Teknosa indirimlerine dönüşebilir. Öğrenmeye devam!",
      };
    }

    return NextResponse.json(parsed);
  } catch (err) {
    console.error("gamification error:", err);
    return NextResponse.json({
      streak_yorumu: "Harika bir seri yakaladın! 🔥",
      rozet_onerisi: "Bir sonraki rozete çok az kaldı!",
      motivasyon: "XP'lerini Teknosa veya CarrefourSA indirimlerine çevir!",
    });
  }
}
