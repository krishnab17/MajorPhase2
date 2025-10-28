// PATH: resume-builder/server/services/gemini.js
import { GoogleGenerativeAI } from '@google/generative-ai';

const apiKey = process.env.GEMINI_API_KEY;
let model;

function getModel() {
  if (!apiKey) throw new Error('GEMINI_API_KEY missing in .env');
  if (!model) {
    const genAI = new GoogleGenerativeAI(apiKey);
    model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
  }
  return model;
}

/**
 * Ask Gemini to give *targeted* resume improvements for a specific job.
 * Returns plain text suggestions; you can render as markdown/HTML in client.
 */
export async function suggestResumeImprovements(resumeText, jobDesc) {
  const system = `
You are an expert ATS coach. Give precise, bullet-pointed suggestions to tailor a resume for a specific job.
Rules:
- Focus ONLY on technical content and measurable impact.
- Prefer skill phrasing over soft skills.
- Show a short "Summary Rewrite" (3–4 lines), "Keywords to Add", "Bullet Tweaks", and "Optional Projects".
- Keep under ~220 lines total.
`;
  const prompt = `
${system}

<RESUME>
${resumeText?.slice(0, 30_000) || ''}
</RESUME>

<JOB_DESCRIPTION>
${jobDesc?.slice(0, 30_000) || ''}
</JOB_DESCRIPTION>

Now produce the improved guidance.
`;
  const res = await getModel().generateContent(prompt);
  return res?.response?.text() || 'No suggestions.';
}
