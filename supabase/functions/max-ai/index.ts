import { corsHeaders, jsonResponse } from "../_shared/cors.ts";

const GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions";

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  const apiKey = Deno.env.get("GROQ_API_KEY");
  if (!apiKey) {
    return jsonResponse({ error: "MAX AI sozlanmagan." }, 503);
  }

  let payload: { message?: unknown };
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ error: "Noto‘g‘ri so‘rov." }, 400);
  }

  const message = typeof payload.message === "string" ? payload.message.trim() : "";
  if (!message || message.length > 1000) {
    return jsonResponse({ error: "Savol 1 dan 1000 belgigacha bo‘lishi kerak." }, 400);
  }

  try {
    const groqResponse = await fetch(GROQ_CHAT_URL, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: Deno.env.get("GROQ_MODEL") || "llama-3.3-70b-versatile",
        temperature: 0.4,
        max_tokens: 350,
        messages: [
          {
            role: "system",
            content:
              "Sen MAX EDU o‘quv markazi saytining yordamchi asboranti MAX AIsan. " +
              "Faqat foydalanuvchining savoli, kurslar, testlar, uy vazifalari, coinlar, do‘kon va to‘lovlar " +
              "haqida aniq, qisqa va foydali o‘zbekcha javob ber. Kurs narxi 350 000 so‘m. " +
              "Yordam bera olmaydigan taxmin qilma."
          },
          { role: "user", content: message }
        ]
      })
    });

    if (!groqResponse.ok) {
      const detail = await groqResponse.text();
      console.error("Groq API error:", groqResponse.status, detail);
      return jsonResponse({ error: "MAX AI vaqtincha javob bera olmayapti." }, 502);
    }

    const result = await groqResponse.json();
    const answer = result?.choices?.[0]?.message?.content?.trim();
    if (!answer) {
      return jsonResponse({ error: "MAX AI bo‘sh javob qaytardi." }, 502);
    }

    return jsonResponse({ answer });
  } catch (error) {
    console.error("MAX AI proxy error:", error);
    return jsonResponse({ error: "MAX AIga ulanib bo‘lmadi." }, 502);
  }
});
