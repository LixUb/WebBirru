import type { NextApiRequest, NextApiResponse } from 'next';

type Data = {
  ok: boolean;
  data?: any;
  error?: string;
};

// Konfigurasi timeout untuk Next.js API route
export const config = {
  api: {
    responseLimit: false,
    bodyParser: {
      sizeLimit: '1mb',
    },
  },
  maxDuration: 60, // Maximum duration 60 seconds
};

// Fungsi retry dengan exponential backoff
async function fetchWithRetry(
  url: string,
  options: RequestInit,
  maxRetries = 3
): Promise<Response> {
  let lastError: Error | null = null;

  for (let i = 0; i < maxRetries; i++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000); // 30s timeout

      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      return response;
    } catch (error: any) {
      lastError = error;
      console.error(`Attempt ${i + 1} failed:`, error.message);

      // Jangan retry jika abort
      if (error.name === 'AbortError') {
        throw new Error('Request timeout after 30 seconds');
      }

      // Exponential backoff: 1s, 2s, 4s
      if (i < maxRetries - 1) {
        const delay = Math.pow(2, i) * 1000;
        console.log(`Retrying in ${delay}ms...`);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError || new Error('All retry attempts failed');
}

// Fungsi untuk membersihkan dan memvalidasi response
function sanitizeResponse(text: string): string {
  if (!text) return '';
  
  // Remove potential incomplete sentences at the end
  let cleaned = text.trim();
  
  // Pastikan response tidak terlalu pendek
  if (cleaned.length < 10) {
    return 'Maaf, saya tidak dapat memberikan jawaban yang lengkap. Bisakah Anda mengulangi pertanyaan?';
  }
  
  return cleaned;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<Data>
) {
  // Set CORS headers jika diperlukan
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
  }

  try {
    const { userMessage } = req.body;

    // Validasi input
    if (!userMessage || typeof userMessage !== 'string') {
      return res.status(400).json({
        ok: false,
        error: 'Missing atau invalid userMessage in body',
      });
    }

    // Batasi panjang input untuk mencegah abuse
    if (userMessage.length > 2000) {
      return res.status(400).json({
        ok: false,
        error: 'Pertanyaan terlalu panjang. Maksimal 2000 karakter.',
      });
    }

    const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
    if (!GEMINI_API_KEY) {
      console.error('GEMINI_API_KEY not configured');
      return res.status(500).json({
        ok: false,
        error: 'Server configuration error',
      });
    }

    // System prompt yang lebih terstruktur
    const systemPrompt = `Kamu adalah asisten AI bernama "Birru Assistant" yang membantu pengguna memahami ZISWAF (Zakat, Infak, Sedekah, dan Wakaf) dalam Islam.

Konteks Platform:
Platform Birru menyediakan:
- Kalkulator Zakat (Fitrah, Mal, Profesi, Perdagangan)
- Program Infak untuk bantuan sembako
- Program Wakaf untuk pembangunan masjid dan fasilitas pendidikan
- Materi edukasi lengkap dengan dalil Al-Quran dan Hadits

Pedoman Menjawab:
1. Jawab dengan bahasa Indonesia yang ramah, jelas, dan mudah dipahami
2. Sertakan dalil Al-Quran atau Hadits jika relevan (Arab + terjemahan)
3. Berikan contoh praktis dan aplikatif
4. Arahkan ke fitur Birru yang relevan jika diperlukan
5. Gunakan emoji secukupnya (1-3 emoji per respons)
6. Jawab LENGKAP dan TUNTAS - hindari jawaban yang terpotong
7. Struktur jawaban dengan paragraf yang jelas

Gaya Komunikasi:
- Sapa dengan "Assalamu'alaikum" atau variasi yang sesuai
- Sopan, hangat, dan memotivasi
- Hindari istilah teknis yang terlalu rumit
- Berikan kesimpulan atau action items jika relevan

PENTING: Pastikan jawaban LENGKAP dan tidak terpotong di tengah kalimat.

Pertanyaan pengguna: ${userMessage}`;

    // Konfigurasi API yang lebih optimal
    const apiBody = {
      contents: [
        {
          parts: [
            {
              text: systemPrompt,
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.7, // Balanced creativity
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 2048, // Increased untuk jawaban lebih panjang
        candidateCount: 1, // Hanya 1 kandidat untuk efisiensi
        stopSequences: [], // Tidak ada stop sequences
      },
      safetySettings: [
        {
          category: 'HARM_CATEGORY_HARASSMENT',
          threshold: 'BLOCK_MEDIUM_AND_ABOVE',
        },
        {
          category: 'HARM_CATEGORY_HATE_SPEECH',
          threshold: 'BLOCK_MEDIUM_AND_ABOVE',
        },
        {
          category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT',
          threshold: 'BLOCK_MEDIUM_AND_ABOVE',
        },
        {
          category: 'HARM_CATEGORY_DANGEROUS_CONTENT',
          threshold: 'BLOCK_MEDIUM_AND_ABOVE',
        },
      ],
    };

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${GEMINI_API_KEY}`;

    console.log('Sending request to Gemini API...');
    const startTime = Date.now();

    // Gunakan fetchWithRetry untuk reliability
    const r = await fetchWithRetry(
      endpoint,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(apiBody),
      },
      3 // 3 retry attempts
    );

    const duration = Date.now() - startTime;
    console.log(`Gemini API responded in ${duration}ms`);

    if (!r.ok) {
      const text = await r.text();
      console.error('Gemini API error:', r.status, text);

      // Handle specific error codes
      if (r.status === 429) {
        return res.status(429).json({
          ok: false,
          error: 'Terlalu banyak permintaan. Silakan coba lagi dalam beberapa saat.',
        });
      }

      if (r.status === 503) {
        return res.status(503).json({
          ok: false,
          error: 'Layanan sedang sibuk. Silakan coba lagi.',
        });
      }

      return res.status(502).json({
        ok: false,
        error: 'Gagal terhubung ke AI. Silakan coba lagi.',
      });
    }

    const data = await r.json();

    // Validasi response structure
    if (!data?.candidates || data.candidates.length === 0) {
      console.error('No candidates in response:', data);
      return res.status(500).json({
        ok: false,
        error: 'AI tidak dapat menghasilkan respons. Silakan coba pertanyaan lain.',
      });
    }

    // Check for safety blocks
    const candidate = data.candidates[0];
    if (candidate.finishReason === 'SAFETY') {
      return res.status(400).json({
        ok: false,
        error: 'Pertanyaan tidak dapat diproses karena alasan keamanan.',
      });
    }

    // Extract and sanitize response
    let aiResponse =
      candidate?.content?.parts?.[0]?.text || 
      data?.output ||
      null;

    if (!aiResponse) {
      console.error('No text in response:', data);
      return res.status(500).json({
        ok: false,
        error: 'Respons AI kosong. Silakan coba lagi.',
      });
    }

    // Sanitize response
    aiResponse = sanitizeResponse(aiResponse);

    // Log untuk monitoring
    console.log('Response length:', aiResponse.length);
    console.log('Finish reason:', candidate.finishReason);

    // Warning jika response terpotong
    if (candidate.finishReason === 'MAX_TOKENS') {
      aiResponse += '\n\n_[Jawaban mungkin terpotong. Silakan ajukan pertanyaan lebih spesifik.]_';
    }

    return res.status(200).json({
      ok: true,
      data: {
        text: aiResponse,
        finishReason: candidate.finishReason,
        duration: duration,
      },
    });
  } catch (err: any) {
    console.error('API handler error:', err);

    // Handle specific error types
    if (err.message?.includes('timeout')) {
      return res.status(504).json({
        ok: false,
        error: 'Request timeout. Silakan coba lagi dengan pertanyaan yang lebih singkat.',
      });
    }

    if (err.message?.includes('fetch')) {
      return res.status(503).json({
        ok: false,
        error: 'Gagal terhubung ke server. Periksa koneksi internet Anda.',
      });
    }

    return res.status(500).json({
      ok: false,
      error: 'Terjadi kesalahan internal. Silakan coba lagi.',
    });
  }
}