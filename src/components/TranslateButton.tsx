// src/components/TranslateButton.tsx
// Drop-in translation UI for a news article card.
// Shows language selector + translate button + translated content inline.

import { useState } from 'react';
import { Languages, Loader2, RotateCcw, Zap } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { LanguageSelector } from '@/components/LanguageSelector';
import { cn } from '@/lib/utils';

interface TranslateButtonProps {
  // The text fields to translate
  title: string;
  description?: string;
  content?: string;
  articleId: string;

  // Callbacks so the parent NewsCard can update its displayed text
  onTranslated?: (fields: {
    title: string;
    description?: string;
    content?: string;
    language: string;
  }) => void;

  onReset?: () => void;

  className?: string;
}

export function TranslateButton({
  title,
  description,
  content,
  articleId,
  onTranslated,
  onReset,
  className,
}: TranslateButtonProps) {
  const [isTranslated, setIsTranslated] = useState(false);

  const {
    selectedLanguage,
    setSelectedLanguage,
    translate,
    translatedText,
    isLoading,
    isError,
    error,
    fromCache,
    reset,
    supportedLanguages,
  } = useTranslation();

  async function handleTranslate() {
    if (isTranslated) {
      // Reset to original
      reset();
      setIsTranslated(false);
      onReset?.();
      return;
    }

    // Translate title first (always present), then others in parallel
    const textToTranslate = [title, description, content]
      .filter(Boolean)
      .join('\n\n---\n\n');

    await translate({
      text: textToTranslate,
      targetLanguage: selectedLanguage,
      articleId,
    });
  }

  // When translation succeeds, split the result back by separator and notify parent
  function handleTranslationSuccess(translated: string) {
    const parts = translated.split('\n\n---\n\n');
    const fields: { title: string; description?: string; content?: string } = {
      title: parts[0] || title,
    };
    let partIndex = 1;
    if (description) {
      fields.description = parts[partIndex++] || description;
    }
    if (content) {
      fields.content = parts[partIndex] || content;
    }

    setIsTranslated(true);
    onTranslated?.({ ...fields, language: selectedLanguage });
  }

  if (translatedText && !isLoading && !isTranslated) {
    handleTranslationSuccess(translatedText);
  }

  const langLabel =
    supportedLanguages.find((l) => l.code === selectedLanguage)?.nativeName || selectedLanguage;

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {/* Controls row */}
      <div className="flex items-center gap-2 flex-wrap">
        {!isTranslated && (
          <LanguageSelector
            value={selectedLanguage}
            onChange={setSelectedLanguage}
            disabled={isLoading}
            size="sm"
          />
        )}

        <button
          type="button"
          onClick={handleTranslate}
          disabled={isLoading}
          className={cn(
            'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium',
            'border transition-colors',
            isTranslated
              ? 'border-border text-muted-foreground hover:bg-muted/60'
              : 'border-primary/30 text-primary bg-primary/5 hover:bg-primary/10',
            'disabled:opacity-50 disabled:cursor-not-allowed'
          )}
          aria-label={isTranslated ? 'Show original text' : `Translate to ${langLabel}`}
        >
          {isLoading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : isTranslated ? (
            <RotateCcw className="w-3.5 h-3.5" />
          ) : (
            <Languages className="w-3.5 h-3.5" />
          )}
          {isLoading
            ? 'Translating…'
            : isTranslated
            ? 'Show original'
            : `Translate`}
        </button>

        {/* Cache badge */}
        {isTranslated && fromCache && (
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <Zap className="w-3 h-3" />
            Cached
          </span>
        )}

        {/* Current language badge */}
        {isTranslated && (
          <span className="text-xs text-muted-foreground">
            {langLabel}
          </span>
        )}
      </div>

      {/* Error state */}
      {isError && (
        <p className="text-xs text-destructive flex items-center gap-1">
          <span>⚠</span>
          {error || 'Translation failed. Please try again.'}
        </p>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Example usage in a NewsCard — copy into your existing NewsCard
// ─────────────────────────────────────────────────────────────

/*
import { TranslateButton } from '@/components/TranslateButton';

function NewsCard({ article }) {
  const [displayedArticle, setDisplayedArticle] = useState(article);

  return (
    <div className="rounded-xl border border-border bg-card p-4 flex flex-col gap-3">
      <h2 className="font-semibold text-lg">{displayedArticle.title}</h2>
      {displayedArticle.description && (
        <p className="text-sm text-muted-foreground">{displayedArticle.description}</p>
      )}

      <TranslateButton
        articleId={article.id}
        title={article.title}
        description={article.description}
        content={article.content}
        onTranslated={(fields) =>
          setDisplayedArticle((prev) => ({ ...prev, ...fields }))
        }
        onReset={() => setDisplayedArticle(article)}
      />
    </div>
  );
}
*/
