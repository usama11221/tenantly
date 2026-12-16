export const config = {
  port: Number(process.env.PORT ?? 3000),
  jwtSecret: process.env.JWT_SECRET ?? 'dev-only-secret-change-me',
  jwtTtl: process.env.JWT_TTL ?? '8h',
  webOrigin: (process.env.WEB_ORIGIN ?? 'http://localhost:4200').split(',').map((s) => s.trim()),
  databaseUrl: process.env.DATABASE_URL,
  ai: {
    provider: (process.env.AI_PROVIDER ?? 'auto') as 'auto' | 'gemini' | 'groq' | 'demo',
    geminiKey: process.env.GEMINI_API_KEY,
    geminiModel: process.env.GEMINI_MODEL ?? 'gemini-2.5-flash',
    groqKey: process.env.GROQ_API_KEY,
    groqModel: process.env.GROQ_MODEL ?? 'llama-3.3-70b-versatile',
    monthlyQuota: Number(process.env.AI_MONTHLY_QUOTA ?? 100),
  },
};
