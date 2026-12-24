import { Store, useStore } from '../lib/store.js';
import { amountText } from './amounts.js';
import { bn } from './bn.js';
import { dateText, dayText, inDigits, monthText, timeText, type Language } from './dates.js';
import { en, type TextKey } from './en.js';

const KEY = 'language';
export const TEXTS: Record<Language, Record<TextKey, string>> = { en, bn };

const kept = (): Language => (localStorage.getItem(KEY) === 'bn' ? 'bn' : 'en');

export const language = new Store<Language>(kept());

/** Tells the browser and screen readers which language the page is in. */
const tellBrowser = () => {
  document.documentElement.lang = language.get();
};
tellBrowser();

/** Changes the language and remembers it on this device. */
export function setLanguage(chosen: Language): void {
  localStorage.setItem(KEY, chosen);
  language.set(chosen);
  tellBrowser();
}

export type Blanks = Record<string, string>;

/** A text with its blanks filled in; what people typed is put in as it is. */
export const fill = (text: string, blanks: Blanks = {}): string =>
  text.replace(/\{(\w+)\}/g, (blank, name: string) => blanks[name] ?? blank);

export function wordsIn(spoken: Language) {
  return {
    language: spoken,
    t: (key: TextKey, blanks?: Blanks) => fill(TEXTS[spoken][key], blanks),
    number: (value: number) => inDigits(value, spoken),
    money: (taka: number) => amountText(taka, spoken),
    date: (moment: string) => dateText(moment, spoken),
    /** With the day of the week, such as Wed 16 Dec. */
    day: (moment: string) => dayText(moment, new Date(), spoken),
    time: (moment: string) => timeText(moment, new Date(), spoken),
    month: (month: string) => monthText(month, spoken),
  };
}
export type Words = ReturnType<typeof wordsIn>;

/** The app's words in the chosen language; the page follows when it is switched. */
export const useWords = (): Words => wordsIn(useStore(language));
