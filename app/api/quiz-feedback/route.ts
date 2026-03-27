import { NextRequest, NextResponse } from "next/server";
import { Mistral } from "@mistralai/mistralai";

export const runtime = "edge";

interface RequestBody {
  questionText: string;
  selectedOptionText: string;
  correctOptionText: string;
  explanation: string;
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.MISTRAL_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ feedback: "API anahtarı eksik." }, { status: 500 });
  }

  let body: RequestBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ feedback: "Geçersiz istek." }, { status: 400 });
  }

  const { questionText, selectedOptionText, correctOptionText, explanation } = body;

  const prompt = `Sen gençlere finansal okuryazarlık kazandıran samimi bir rehbersin.
Soru: '${questionText}'
Kullanıcının seçimi: '${selectedOptionText}'
Doğru cevap: '${correctOptionText}'
Bağlam (Konu Açıklaması): '${explanation}'

Görev: Yukarıdaki 'Bağlam' bilgisini kullanarak, kullanıcının seçtiği '${selectedOptionText}' seçeneğinin spesifik olarak NEDEN doğru veya yanlış olduğunu en fazla 2 cümleyle, dostça açıkla. Halüsinasyon görme, sadece verilen bağlama sadık kal.`;

  try {
    const client = new Mistral({ apiKey });
    const response = await client.chat.complete({
      model: "mistral-small-latest",
      messages: [{ role: "user", content: prompt }],
      maxTokens: 120,
      temperature: 0.5,
    });

    const rawContent = response.choices?.[0]?.message?.content ?? "";
    const feedback = typeof rawContent === "string" ? rawContent : JSON.stringify(rawContent);
    return NextResponse.json({ feedback });
  } catch (err) {
    console.error("quiz-feedback error:", err);
    return NextResponse.json({
      feedback: "Bu konuda daha fazla bilgi edinmek için içeriği tekrar okuyabilirsin! 📚",
    });
  }
}
