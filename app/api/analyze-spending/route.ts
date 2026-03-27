import { NextRequest, NextResponse } from "next/server";
import { Mistral } from "@mistralai/mistralai";

export const runtime = "edge";

const client = new Mistral({ apiKey: process.env.MISTRAL_API_KEY! });

export async function POST(req: NextRequest) {
  try {
    const { spendings, triggerMessage, riskProfile, totalRounding } = await req.json();

    // Harcama özeti
    const discretionary = spendings.filter((s: { type: string }) => s.type === "discretionary");
    const essential = spendings.filter((s: { type: string }) => s.type === "essential");
    const totalDiscretionary = discretionary.reduce((sum: number, s: { amount: number }) => sum + s.amount, 0);
    const totalEssential = essential.reduce((sum: number, s: { amount: number }) => sum + s.amount, 0);

    // Kategori bazlı üst harcama
    const categoryMap: Record<string, number> = {};
    for (const s of discretionary) {
      categoryMap[s.category] = (categoryMap[s.category] ?? 0) + s.amount;
    }
    const topCategory = Object.entries(categoryMap).sort((a, b) => b[1] - a[1])[0];

    const prompt = `Sen AgeSA'nın finansal koç yapay zekasısın. Aşağıdaki kullanıcı harcama verilerine göre 4 ayrı, kısa ve motive edici mesaj üret. JSON formatında yanıt ver.

Kullanıcı verileri:
- Risk profili: ${riskProfile === "low" ? "Düşük Riskli" : riskProfile === "medium" ? "Orta Riskli" : "Yüksek Riskli"}
- Bu haftaki keyfi harcama: ${totalDiscretionary.toLocaleString("tr-TR")} TL
- Bu haftaki zorunlu harcama: ${totalEssential.toLocaleString("tr-TR")} TL
- En yüksek keyfi kategori: ${topCategory ? `${topCategory[0]} (${topCategory[1].toLocaleString("tr-TR")} TL)` : "Yok"}
- Birikmiş küsürat: ${totalRounding.toLocaleString("tr-TR")} TL
- AgeSA tetikleyici mesajı: "${triggerMessage}"

Şu 4 mesajı JSON olarak üret:
{
  "profil_yorumu": "Bu hafta ${topCategory?.[0] ?? 'harcamalar'} kategorisine yüklendin. Kısa, samimi 1 cümle.",
  "limit_uyarisi": "Keyfi harcama limitine yaklaşıyor musun? Uyarıcı ama teşvik edici 1 cümle.",
  "gunluk_gorev": "Kullanıcıya bugün için somut küçük bir tasarruf görevi ver. 1 cümle.",
  "yuvarlama_mesaji": "${totalRounding} TL küsürat birikti. Bunu BES'e atmanın faydasını vurgula. 1 cümle."
}

SADECE geçerli JSON döndür, başka açıklama ekleme.`;

    const response = await client.chat.complete({
      model: "mistral-small-latest",
      messages: [{ role: "user", content: prompt }],
      maxTokens: 350,
      temperature: 0.6,
      responseFormat: { type: "json_object" },
    });

    const rawContent = response.choices?.[0]?.message?.content ?? "{}";
    const raw = typeof rawContent === "string" ? rawContent : JSON.stringify(rawContent);
    let parsed: Record<string, string>;
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = {
        profil_yorumu: "Bu haftaki harcamalarına iyi bak!",
        limit_uyarisi: "Keyfi harcama limitini aşmamaya dikkat et.",
        gunluk_gorev: "Bugün dışarıdan kahve alma, evde yap!",
        yuvarlama_mesaji: "Küsüratlarını BES'e at, devlet %20 üstüne koyar!",
      };
    }

    return NextResponse.json(parsed);
  } catch (err) {
    console.error("analyze-spending error:", err);
    return NextResponse.json({
      profil_yorumu: "Harcamalarını analiz ettik, iyileştirebileceğin alanlar var!",
      limit_uyarisi: "Keyfi harcama limitine yaklaşıyorsun, dikkatli ol.",
      gunluk_gorev: "Bugünkü görevin: dışarıdan yemek sipariş etme!",
      yuvarlama_mesaji: "Küçük küsüratlar büyük hayallere köprü olur!",
    });
  }
}
