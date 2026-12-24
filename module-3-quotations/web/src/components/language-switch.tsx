import { setLanguage, useWords } from '../words/words.js';

const LANGUAGES = [
  { value: 'en', name: 'English' },
  { value: 'bn', name: 'বাংলা' },
] as const;

/** Each language is named in itself, so that anyone can find their own. */
export function LanguageSwitch() {
  const { t, language } = useWords();
  return (
    <div className="switch" role="group" aria-label={t('language')}>
      {LANGUAGES.map(({ value, name }) => (
        <button
          key={value}
          type="button"
          lang={value}
          data-testid={`language-switch-${value}`}
          aria-pressed={language === value}
          onClick={() => setLanguage(value)}
        >
          {name}
        </button>
      ))}
    </div>
  );
}
