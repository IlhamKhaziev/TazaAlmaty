export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!process.env.OPENAI_API_KEY) return res.status(500).json({ error: 'OPENAI_API_KEY is not configured on the server' });
  const { image, language = 'ru' } = req.body || {};
  if (typeof image !== 'string' || !image.startsWith('data:image/')) return res.status(400).json({ error: 'Image is required' });
  if (image.length > 9_000_000) return res.status(413).json({ error: 'Image is too large' });
  const lang = language === 'kk' ? 'Kazakh' : language === 'en' ? 'English' : 'Russian';
  const prompt = `You are the waste-recognition module for TazaAlmaty, an ecological platform in Almaty, Kazakhstan. Analyze the main waste item visible in the image. Return ONLY valid JSON, no markdown, using this schema: {"object":"string","category":"string","recyclable":true,"disposal":"string","recommendation":"string","ecoPoints":0,"confidence":0.0}. Write object/category/disposal/recommendation in ${lang}. category should be one of: plastic, glass, paper/cardboard, metal, organic, batteries/e-waste, textile, hazardous, mixed/other, translated into ${lang}. ecoPoints is a suggested engagement score from 0 to 20, not proof that recycling occurred. confidence is 0 to 1. If uncertain, say so in recommendation and use mixed/other.`;
  try {
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'gpt-6-luna',
        input: [{ role: 'user', content: [{ type: 'input_text', text: prompt }, { type: 'input_image', image_url: image, detail: 'low' }] }],
        max_output_tokens: 350
      })
    });
    const raw = await response.json();
    if (!response.ok) return res.status(response.status).json({ error: raw?.error?.message || 'OpenAI request failed' });
    const text = raw.output_text || (raw.output || []).flatMap(x => x.content || []).find(x => x.type === 'output_text')?.text;
    if (!text) return res.status(502).json({ error: 'AI returned an empty result' });
    const cleaned = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/,'').trim();
    const result = JSON.parse(cleaned);
    return res.status(200).json({
      object: String(result.object || 'Unknown'), category: String(result.category || 'mixed/other'),
      recyclable: Boolean(result.recyclable), disposal: String(result.disposal || ''), recommendation: String(result.recommendation || ''),
      ecoPoints: Math.max(0, Math.min(20, Number(result.ecoPoints) || 0)), confidence: Math.max(0, Math.min(1, Number(result.confidence) || 0))
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'AI analysis failed' });
  }
}
