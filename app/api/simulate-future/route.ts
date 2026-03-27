import { NextRequest, NextResponse } from "next/server";
import { Mistral } from "@mistralai/mistralai";

export const runtime = "edge";

const client = new Mistral({ apiKey: process.env.MISTRAL_API_KEY! });

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Slider simülasyon modu — monthlyContribution + years + totalAmount
    if (body.monthlyContribution !== undefined && body.years !== undefined) {
      const { monthlyContribution, years, totalAmount, riskProfile } = body;

      const prompt = `Sen AgeSA CodeNight projesinde kullanıcının geleceğini planlayan bir finans rehberisin.
Kullanıcının belirlediği güncel durum:
- Aylık Katkı Payı: ${monthlyContribution} TL
- Hedeflenen Süre: ${years} Yıl
- Ulaşılacak Tahmini Toplam Birikim: ${Math.round(totalAmount).toLocaleString("tr-TR")} TL
- Risk Profili: ${riskProfile === "low" ? "Muhafazakâr" : riskProfile === "medium" ? "Dengeli" : "Büyüme Odaklı"}

Görev: Kullanıcının bu güncel 'Aylık Katkı Payı' miktarını ve ulaşacağı 'Toplam Birikimi' göz önünde bulundurarak, ona bu yatırımın gücünü (bileşik getiri etkisini) vurgulayan en fazla 2 cümlelik motive edici ve vizyoner bir geri bildirim ver.`;

      const response = await client.chat.complete({
        model: "mistral-small-latest",
        messages: [{ role: "user", content: prompt }],
        maxTokens: 150,
        temperature: 0.7,
      });
      const rawContent = response.choices?.[0]?.message?.content ?? "Harika bir yatırım planı! 💪";
      const message = typeof rawContent === "string" ? rawContent : JSON.stringify(rawContent);
      return NextResponse.json({ message, savedMonths: 0, progressPct: 0 });
    }

    // Standart hedef modu
    const { goalName, targetAmount, savedAmount, riskProfile, annualReturnPct, stateContribution } = body;

    // Basit projeksiyon hesabı (arka planda sunuyoruz, Mistral'e context olarak veriyoruz)
    const remainingAmount = Math.max(0, targetAmount - savedAmount);
    const progressPct = Math.min(100, Math.round((savedAmount / targetAmount) * 100));
    const effectiveReturn = annualReturnPct / 100;
    // Aylık birikim varsayımı: kalan tutarı kaç ayda kapatır
    const monthlyEstimate = 500; // demo sabit değeri
    const monthsWithoutBES = remainingAmount / monthlyEstimate;
    const monthsWithBES =
      remainingAmount / (monthlyEstimate * (1 + effectiveReturn / 12) * stateContribution);
    const savedMonths = Math.max(0, Math.round(monthsWithoutBES - monthsWithBES));

    const prompt = `Sen AgeSA'nın finansal koç yapay zekasısın. Türkiye'deki bir kullanıcı için kısa, motive edici ve somut bir mesaj yaz.

Kullanıcı bilgileri:
- Hayali: "${goalName}"
- Hedef tutar: ${targetAmount.toLocaleString("tr-TR")} TL
- Şu an biriktirilen: ${savedAmount.toLocaleString("tr-TR")} TL (%${progressPct} tamamlandı)
- Kalan: ${remainingAmount.toLocaleString("tr-TR")} TL
- Risk profili: ${riskProfile === "low" ? "Düşük Riskli" : riskProfile === "medium" ? "Orta Riskli" : "Yüksek Riskli"}
- Yıllık fon getirisi: %${annualReturnPct}
- Devlet katkısı: %${Math.round((stateContribution - 1) * 100)}
- BES sayesinde hedefe ~${savedMonths} ay daha erken ulaşması bekleniyor

Şunları içeren 2-3 cümlelik bir mesaj yaz (Prompt 2, 3, 5, 11 birleştirme):
1. Mevcut ilerlemeyi ödüllendiren samimi bir yorum
2. BES + devlet katkısı avantajını somut sayıyla vurgula
3. "${goalName}" hedefine ne kadar kaldığını heyecan verici şekilde belirt

SADECE mesajı yaz, başka bir şey ekleme.`;

    const response = await client.chat.complete({
      model: "mistral-small-latest",
      messages: [{ role: "user", content: prompt }],
      maxTokens: 200,
      temperature: 0.7,
    });

    const replyRaw = response.choices?.[0]?.message?.content ?? "Harika ilerliyorsun! Hedefe yaklaşıyorsun.";
    const reply = typeof replyRaw === "string" ? replyRaw : JSON.stringify(replyRaw);

    return NextResponse.json({ message: reply, savedMonths, progressPct });
  } catch (err) {
    console.error("simulate-future error:", err);
    return NextResponse.json(
      { message: "AI şu an meşgul, ama sen doğru yoldasın! 💪", savedMonths: 0, progressPct: 0 },
      { status: 200 }
    );
  }
}
