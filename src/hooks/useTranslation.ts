// src/hooks/useTranslation.ts
// Custom hook for article translation with loading states, error handling, and abort support

import { useState, useCallback, useRef } from 'react';
import { translateText, SUPPORTED_LANGUAGES, type TranslationRequest } from '@/services/translationService';

export type TranslationStatus = 'idle' | 'loading' | 'success' | 'error';

interface TranslationState {
  translatedText: string | null;
  status: TranslationStatus;
  error: string | null;
  fromCache: boolean;
  currentLanguage: string | null;
}

interface UseTranslationOptions {
  onSuccess?: (translatedText: string, language: string) => void;
  onError?: (error: string) => void;
}

export function useTranslation(options: UseTranslationOptions = {}) {
  const [state, setState] = useState<TranslationState>({
    translatedText: null,
    status: 'idle',
    error: null,
    fromCache: false,
    currentLanguage: null,
  });

  // Track the selected UI language (persists between translate calls)
  const [selectedLanguage, setSelectedLanguage] = useState<string>('English');

  // AbortController ref so we can cancel in-flight requests
  const abortRef = useRef<AbortController | null>(null);

  const translate = useCallback(
    async (request: TranslationRequest) => {
      // Cancel any in-flight request
      if (abortRef.current) {
        abortRef.current.abort();
      }
      abortRef.current = new AbortController();

      setState((prev) => ({
        ...prev,
        status: 'loading',
        error: null,
      }));

      try {
        const result = await translateText(request, abortRef.current.signal);

        setState({
          translatedText: result.translatedText,
          status: 'success',
          error: null,
          fromCache: result.fromCache,
          currentLanguage: result.targetLanguage,
        });

        options.onSuccess?.(result.translatedText, result.targetLanguage);
      } catch (err: unknown) {
        // Ignore abort errors — user intentionally cancelled
        if (err instanceof Error && err.name === 'AbortError') {
          setState((prev) => ({ ...prev, status: 'idle' }));
          return;
        }

        const errorMessage =
          err instanceof Error ? err.message : 'An unknown translation error occurred';

        setState((prev) => ({
          ...prev,
          status: 'error',
          error: errorMessage,
          translatedText: null,
        }));

        options.onError?.(errorMessage);
      }
    },
    [options]
  );

  const reset = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setState({
      translatedText: null,
      status: 'idle',
      error: null,
      fromCache: false,
      currentLanguage: null,
    });
  }, []);

  const isLoading = state.status === 'loading';
  const isSuccess = state.status === 'success';
  const isError = state.status === 'error';
  const isIdle = state.status === 'idle';

  return {
    // State
    translatedText: state.translatedText,
    status: state.status,
    error: state.error,
    fromCache: state.fromCache,
    currentLanguage: state.currentLanguage,
    selectedLanguage,

    // Derived booleans
    isLoading,
    isSuccess,
    isError,
    isIdle,

    // Actions
    translate,
    reset,
    setSelectedLanguage,

    // Helpers
    supportedLanguages: SUPPORTED_LANGUAGES,
  } as const;
}

// Convenience hook for translating a full news article (title + description + content)
export function useArticleTranslation(articleId: string) {
  const [translatedFields, setTranslatedFields] = useState<{
    title?: string;
    description?: string;
    content?: string;
  }>({});

  const titleHook = useTranslation();
  const descHook = useTranslation();
  const contentHook = useTranslation();

  const isTranslating =
    titleHook.isLoading || descHook.isLoading || contentHook.isLoading;

  const translateArticle = useCallback(
    async (
      article: { title: string; description?: string; content?: string },
      targetLanguage: string
    ) => {
      // Fire all translations in parallel
      const promises: Promise<void>[] = [
        titleHook.translate({ text: article.title, targetLanguage, articleId: `${articleId}-title` })
          .then(() => {}) ,
      ];

      if (article.description) {
        promises.push(
          descHook.translate({ text: article.description, targetLanguage, articleId: `${articleId}-desc` })
            .then(() => {})
        );
      }

      if (article.content) {
        promises.push(
          contentHook.translate({ text: article.content, targetLanguage, articleId: `${articleId}-content` })
            .then(() => {})
        );
      }

      await Promise.allSettled(promises);

      setTranslatedFields({
        title: titleHook.translatedText || undefined,
        description: descHook.translatedText || undefined,
        content: contentHook.translatedText || undefined,
      });
    },
    [articleId, titleHook, descHook, contentHook]
  );

  const resetAll = useCallback(() => {
    titleHook.reset();
    descHook.reset();
    contentHook.reset();
    setTranslatedFields({});
  }, [titleHook, descHook, contentHook]);

  return {
    translatedFields,
    isTranslating,
    translateArticle,
    resetAll,
    selectedLanguage: titleHook.selectedLanguage,
    setSelectedLanguage: titleHook.setSelectedLanguage,
    supportedLanguages: titleHook.supportedLanguages,
  };
}
