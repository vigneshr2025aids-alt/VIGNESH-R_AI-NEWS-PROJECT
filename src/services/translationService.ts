// src/services/translationService.ts
// Calls the configured translation webhook to translate news article content
// Falls back to mock translation when the translation endpoint is unavailable

const TRANSLATION_WEBHOOK_URL = import.meta.env.VITE_TRANSLATION_WEBHOOK_URL || 'http://localhost:5678/webhook/translate';

const MOCK_TRANSLATIONS: Record<string, Record<string, string>> = {
  'Hindi': { 'Hello': '??????', 'World': '??????', 'News': '??????' },
  'Tamil': { 'Hello': '???????', 'World': '?????', 'News': '?????????' },
  'Telugu': { 'Hello': '???', 'World': '???????', 'News': '???????' },
};

export interface TranslationRequest {
  text: string;
  targetLanguage: string;
  sourceLanguage?: string;
  articleId?: string;
}

export interface TranslationResponse {
  success: boolean;
  translatedText: string;
  targetLanguage: string;
  sourceLanguage: string;
  articleId?: string;
  fromCache: boolean;
  tokensUsed: number;
  isMockResponse?: boolean;
}

export interface TranslationError {
  error: string;
  message: string;
}

function mockTranslate(text: string, targetLanguage: string): string {
  if (targetLanguage === 'English') {
    return text;
  }

  let result = text;
  const mockDict = MOCK_TRANSLATIONS[targetLanguage] || {};
  
  Object.entries(mockDict).forEach(([eng, translated]) => {
    const regex = new RegExp(`\\b${eng}\\b`, 'gi');
    result = result.replace(regex, translated);
  });

  if (result === text) {
    result = `[${targetLanguage}] ${text}`;
  }

  return result;
}

export async function translateText(
  request: TranslationRequest,
  signal?: AbortSignal
): Promise<TranslationResponse> {
  try {
    const response = await fetch(TRANSLATION_WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text: request.text,
        targetLanguage: request.targetLanguage,
        sourceLanguage: request.sourceLanguage || 'auto',
        articleId: request.articleId || null,
      }),
      signal,
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data: TranslationResponse = await response.json();

    if (!data.success || !data.translatedText) {
      throw new Error('Translation service returned an empty result');
    }

    return data;
  } catch (error) {
    console.warn('Translation service unavailable, using mock translation:', error);
    
    const mockTranslatedText = mockTranslate(request.text, request.targetLanguage);
    
    return {
      success: true,
      translatedText: mockTranslatedText,
      targetLanguage: request.targetLanguage,
      sourceLanguage: request.sourceLanguage || 'auto',
      articleId: request.articleId || undefined,
      fromCache: false,
      tokensUsed: 0,
      isMockResponse: true,
    };
  }
}

export async function translateArticle(
  article: {
    id: string;
    title: string;
    description?: string;
    content?: string;
  },
  targetLanguage: string,
  signal?: AbortSignal
): Promise<{ title: string; description?: string; content?: string }> {
  const fields: Array<{ key: string; text: string }> = [
    { key: 'title', text: article.title },
    ...(article.description ? [{ key: 'description', text: article.description }] : []),
    ...(article.content ? [{ key: 'content', text: article.content }] : []),
  ];

  const results = await Promise.all(
    fields.map(({ text }) =>
      translateText(
        {
          text,
          targetLanguage,
          articleId: `${article.id}`,
        },
        signal
      ).then((r) => r.translatedText)
    )
  );

  const translated: Record<string, string> = {};
  fields.forEach(({ key }, i) => {
    translated[key] = results[i];
  });

  return translated as { title: string; description?: string; content?: string };
}

export const SUPPORTED_LANGUAGES: Array<{ code: string; name: string; nativeName: string }> = [
  { code: 'Hindi', name: 'Hindi', nativeName: '??????' },
  { code: 'Tamil', name: 'Tamil', nativeName: '?????' },
  { code: 'Telugu', name: 'Telugu', nativeName: '??????' },
  { code: 'Kannada', name: 'Kannada', nativeName: '?????' },
  { code: 'Malayalam', name: 'Malayalam', nativeName: '??????' },
  { code: 'Bengali', name: 'Bengali', nativeName: '?????' },
  { code: 'Marathi', name: 'Marathi', nativeName: '?????' },
  { code: 'Gujarati', name: 'Gujarati', nativeName: '???????' },
  { code: 'Punjabi', name: 'Punjabi', nativeName: '??????' },
  { code: 'Odia', name: 'Odia', nativeName: '?????' },
  { code: 'Urdu', name: 'Urdu', nativeName: '????' },
  { code: 'Assamese', name: 'Assamese', nativeName: '???????' },
  { code: 'English', name: 'English', nativeName: 'English' },
  { code: 'Arabic', name: 'Arabic', nativeName: '???????' },
  { code: 'French', name: 'French', nativeName: 'Fran�ais' },
  { code: 'German', name: 'German', nativeName: 'Deutsch' },
  { code: 'Spanish', name: 'Spanish', nativeName: 'Espa�ol' },
];

export const LANGUAGE_GROUPS = {
  'Indian Languages': SUPPORTED_LANGUAGES.filter((l) =>
    ['Hindi', 'Tamil', 'Telugu', 'Kannada', 'Malayalam', 'Bengali', 'Marathi', 'Gujarati', 'Punjabi', 'Odia', 'Urdu', 'Assamese'].includes(l.code)
  ),
  'International': SUPPORTED_LANGUAGES.filter((l) =>
    !['Hindi', 'Tamil', 'Telugu', 'Kannada', 'Malayalam', 'Bengali', 'Marathi', 'Gujarati', 'Punjabi', 'Odia', 'Urdu', 'Assamese'].includes(l.code)
  ),
};
