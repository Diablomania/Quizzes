"use client";

import { useEffect, useId, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { saveQuiz } from "@/actions/quizzes";
import { LANGS, LANGUAGES, pick, type Lang, type Text } from "@/lib/i18n/config";
import type { Key } from "@/lib/i18n/translate";
import type { QuizDraft } from "@/lib/types";
import { useLang, useT } from "./i18n";
import { useToast } from "./toast";

// While typing, a number can be an unfinished "-", so the editor keeps numbers as text.
type Answer = { id: string; text: Text; score: string };
type Question = { id: string; text: Text; answers: Answer[] };
type LevelRow = { id: string; min: string; title: Text; text: Text };
type Draft = Omit<QuizDraft, "questions" | "levels"> & { questions: Question[]; levels: LevelRow[] };

const newAnswer = (score = "-1"): Answer => ({ id: crypto.randomUUID(), text: {}, score });

function toDraft(quiz: QuizDraft): Draft {
  return {
    ...quiz,
    levels: quiz.levels.map((level, index) => ({ ...level, id: String(index), min: String(level.min) })),
    questions: quiz.questions.map((question) => ({
      ...question,
      answers: question.answers.map((answer) => ({ ...answer, score: String(answer.score) })),
    })),
  };
}

const toNumber = (value: string) => (value.trim() ? Number(value) : NaN);

function toQuiz(draft: Draft): QuizDraft {
  return {
    ...draft,
    levels: draft.levels.map(({ min, title, text }) => ({ min: toNumber(min), title, text })),
    questions: draft.questions.map((question) => ({
      ...question,
      answers: question.answers.map((answer) => ({ ...answer, score: toNumber(answer.score) })),
    })),
  };
}

/**
 * Props of a field that edits one language of a text. An empty field shows the
 * text in another language as a hint, and is required only if there is none.
 */
function textField(text: Text, lang: Lang, onChange: (text: Text) => void, hint = "") {
  return {
    lang,
    value: text[lang] ?? "",
    placeholder: pick(text, lang) || hint,
    onChange: (event: { target: { value: string } }) => onChange({ ...text, [lang]: event.target.value }),
  };
}

/** The whole quiz is edited in the browser and saved with one button. */
export function QuizEditor({
  quiz,
  categories,
  isNew = false,
}: {
  quiz: QuizDraft;
  categories: Text[];
  isNew?: boolean;
}) {
  const t = useT();
  const [lang, setLang] = useState(useLang());
  const [draft, setDraft] = useState(() => toDraft(quiz));
  const [saved, setSaved] = useState(draft);
  const [error, setError] = useState<Key | null>(null);
  const [pending, startTransition] = useTransition();
  const categoryList = useId();
  const router = useRouter();
  const toast = useToast();

  const changed = useMemo(() => JSON.stringify(draft) !== JSON.stringify(saved), [draft, saved]);

  useEffect(() => {
    if (!changed) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changed]);

  const set = (change: Partial<Draft>) => setDraft((current) => ({ ...current, ...change }));

  const setQuestions = (change: (questions: Question[]) => Question[]) =>
    setDraft((current) => ({ ...current, questions: change(current.questions) }));

  const setQuestion = (id: string, change: Partial<Question>) =>
    setQuestions((all) => all.map((question) => (question.id === id ? { ...question, ...change } : question)));

  const setLevel = (id: string, change: Partial<LevelRow>) =>
    set({ levels: draft.levels.map((level) => (level.id === id ? { ...level, ...change } : level)) });

  const move = (from: number, to: number) =>
    setQuestions((all) => {
      const next = [...all];
      next.splice(to, 0, ...next.splice(from, 1));
      return next;
    });

  /**
   * Keeps the translations of a category together: the name of an existing one
   * brings them along, a new name leaves those of the previous category behind.
   */
  function withCategory(current: Draft): Draft {
    const typed = current.subject[lang]?.trim();
    if (!typed) return current;
    const isName = (category: Text) => pick(category, lang).toLowerCase() === typed.toLowerCase();
    const replaced = (category: Text) =>
      category[lang] && LANGS.every((code) => code === lang || category[code] === current.subject[code]);

    const subject = categories.find(isName) ?? (categories.some(replaced) ? { [lang]: typed } : current.subject);
    return JSON.stringify(subject) === JSON.stringify(current.subject) ? current : { ...current, subject };
  }

  function save(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      try {
        const complete = withCategory(draft);
        const result = await saveQuiz(toQuiz(complete));
        if (!result.ok) return setError(result.error);
        setDraft((current) => (current === draft ? complete : current));
        setSaved(complete);
        toast(t(isNew ? "edit.created" : "edit.saved"));
        if (isNew) router.replace(`/quizzes/${draft.id}/edit`);
      } catch {
        setError("error.offlineSave");
      }
    });
  }

  return (
    <form onSubmit={save}>
      <fieldset className="mb-6">
        <legend className="mb-1.5 font-semibold">{t("edit.language")}</legend>
        <div className="flex flex-wrap gap-2">
          {LANGS.map((code) => (
            <label key={code} className="cursor-pointer">
              <input
                type="radio"
                name="text-language"
                className="peer sr-only"
                checked={lang === code}
                onChange={() => setLang(code)}
              />
              <span className="flex min-h-11 items-center rounded-md border border-line bg-paper px-4 font-semibold text-violet peer-checked:border-pencil peer-checked:bg-pencil peer-checked:text-paper peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-violet">
                {LANGUAGES[code].name}
              </span>
            </label>
          ))}
        </div>
        <p className="mt-2 max-w-prose text-muted">{t("edit.language.hint")}</p>
      </fieldset>

      <div className="sheet grid gap-5 px-4 py-6 sm:grid-cols-2 sm:px-6">
        <label className="space-y-1.5">
          <span className="font-semibold">{t("edit.field.title")}</span>
          <input
            className="field"
            required={!pick(draft.title, lang)}
            maxLength={120}
            {...textField(draft.title, lang, (title) => set({ title }))}
          />
        </label>
        <label className="space-y-1.5">
          <span className="font-semibold">{t("edit.field.subject")}</span>
          <input
            className="field"
            maxLength={120}
            list={categoryList}
            autoComplete="off"
            onBlur={() => setDraft(withCategory)}
            {...textField(draft.subject, lang, (subject) => set({ subject }), t("edit.field.subject.hint"))}
          />
        </label>
        <datalist id={categoryList}>
          {[...new Set(categories.map((category) => pick(category, lang)))].map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
        <label className="space-y-1.5 sm:col-span-2">
          <span className="font-semibold">{t("edit.field.about")}</span>
          <textarea
            className="field field-sizing-content"
            rows={2}
            maxLength={1000}
            {...textField(draft.about, lang, (about) => set({ about }))}
          />
        </label>
      </div>

      <h2 className="mt-10 text-3xl">{t("edit.questions")}</h2>
      <p className="mt-1 mb-5 max-w-prose text-muted">{t("edit.questions.hint")}</p>

      <ol className="space-y-5">
        {draft.questions.map((question, index) => (
          <li key={question.id} className="sheet px-4 py-5 sm:px-6">
            <div className="mb-2 flex flex-wrap items-center justify-between">
              <h3 className="text-xl">{t("edit.question", { n: index + 1 })}</h3>
              <div className="-mr-3 flex">
                <button
                  type="button"
                  className="btn btn-quiet"
                  disabled={index === 0}
                  aria-label={t("edit.up.label", { n: index + 1 })}
                  onClick={() => move(index, index - 1)}
                >
                  {t("edit.up")}
                </button>
                <button
                  type="button"
                  className="btn btn-quiet"
                  disabled={index === draft.questions.length - 1}
                  aria-label={t("edit.down.label", { n: index + 1 })}
                  onClick={() => move(index, index + 1)}
                >
                  {t("edit.down")}
                </button>
                <button
                  type="button"
                  className="btn btn-quiet text-danger"
                  aria-label={t("edit.remove.label", { n: index + 1 })}
                  onClick={() => setQuestions((all) => all.filter((item) => item.id !== question.id))}
                >
                  {t("edit.remove")}
                </button>
              </div>
            </div>
            <textarea
              className="field field-sizing-content"
              aria-label={t("edit.question.label", { n: index + 1 })}
              rows={1}
              required={!pick(question.text, lang)}
              maxLength={1000}
              {...textField(
                question.text,
                lang,
                (text) => setQuestion(question.id, { text }),
                t("edit.question.placeholder"),
              )}
            />
            <AnswerFields
              answers={question.answers}
              lang={lang}
              onChange={(answers) => setQuestion(question.id, { answers })}
            />
          </li>
        ))}
      </ol>

      <button
        type="button"
        className="btn btn-outline mt-5"
        onClick={() =>
          setQuestions((all) => [
            ...all,
            { id: crypto.randomUUID(), text: {}, answers: [newAnswer("1"), newAnswer()] },
          ])
        }
      >
        {t("edit.addQuestion")}
      </button>

      <h2 className="mt-10 text-3xl">{t("edit.levels")}</h2>
      <p className="mt-1 mb-5 max-w-prose text-muted">{t("edit.levels.hint")}</p>

      {draft.levels.length > 0 && (
        <ul className="sheet mb-5 divide-y divide-line">
          {draft.levels.map((level, index) => (
            <li key={level.id} className="flex flex-wrap items-start gap-2 px-4 py-4 sm:px-6">
              <label className="w-24 space-y-1.5">
                <span className="font-semibold">{t("edit.level.from")}</span>
                <input
                  type="number"
                  className="field tabular-nums"
                  required
                  min={0}
                  max={100}
                  step="any"
                  value={level.min}
                  onChange={(event) => setLevel(level.id, { min: event.target.value })}
                />
              </label>
              <label className="flex-1 basis-40 space-y-1.5">
                <span className="font-semibold">{t("edit.level.title")}</span>
                <input
                  className="field"
                  required={!pick(level.title, lang)}
                  maxLength={60}
                  {...textField(level.title, lang, (title) => setLevel(level.id, { title }))}
                />
              </label>
              <label className="grow-[2] basis-64 space-y-1.5">
                <span className="font-semibold">{t("edit.level.text")}</span>
                <textarea
                  className="field field-sizing-content"
                  rows={1}
                  maxLength={500}
                  {...textField(level.text, lang, (text) => setLevel(level.id, { text }))}
                />
              </label>
              <button
                type="button"
                className="btn btn-quiet mt-7.5 w-11 px-0 text-2xl"
                aria-label={t("edit.level.remove", { n: index + 1 })}
                onClick={() => set({ levels: draft.levels.filter((item) => item.id !== level.id) })}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        className="btn btn-outline"
        disabled={draft.levels.length >= 12}
        onClick={() =>
          set({
            levels: [
              ...draft.levels,
              { id: crypto.randomUUID(), min: draft.levels.length ? "" : "0", title: {}, text: {} },
            ],
          })
        }
      >
        {t("edit.addLevel")}
      </button>

      <div className="sticky bottom-0 -mx-4 mt-8 border-t border-line bg-paper px-4 py-3 sm:mx-0 sm:border-x sm:px-6">
        {error && (
          <p role="alert" className="mb-2 font-semibold text-danger">
            {t(error)}
          </p>
        )}
        <div className="flex items-center gap-2">
          <button className="btn btn-primary min-w-24" disabled={pending || !changed}>
            {t(pending ? "edit.saving" : "edit.save")}
          </button>
          {!isNew && (
            <Link href={`/quizzes/${draft.id}`} className="btn btn-quiet">
              {t("edit.tryIt")}
            </Link>
          )}
          <span className="ml-auto text-right text-muted">
            {changed ? t("edit.unsaved") : !isNew && t("edit.allSaved")}
          </span>
        </div>
      </div>
    </form>
  );
}

function AnswerFields({
  answers,
  lang,
  onChange,
}: {
  answers: Answer[];
  lang: Lang;
  onChange: (answers: Answer[]) => void;
}) {
  const t = useT();
  const change = (id: string, part: Partial<Answer>) =>
    onChange(answers.map((answer) => (answer.id === id ? { ...answer, ...part } : answer)));

  return (
    <fieldset className="mt-5">
      <div className="mb-1.5 flex gap-2 font-semibold" aria-hidden>
        <span className="flex-1">{t("edit.answers")}</span>
        <span className="w-20">{t("edit.score")}</span>
        <span className="w-11" />
      </div>
      <ul className="space-y-2">
        {answers.map((answer, index) => (
          <li key={answer.id} className="flex gap-2">
            <input
              className="field min-w-0 flex-1"
              aria-label={t("edit.answer.label", { n: index + 1 })}
              required={!pick(answer.text, lang)}
              maxLength={500}
              {...textField(answer.text, lang, (text) => change(answer.id, { text }))}
            />
            <input
              type="number"
              className={`field w-20! font-semibold tabular-nums ${Number(answer.score) > 0 ? "text-pass" : ""}`}
              aria-label={t("edit.answer.score", { n: index + 1 })}
              required
              min={-1000}
              max={1000}
              step={1}
              value={answer.score}
              onChange={(event) => change(answer.id, { score: event.target.value })}
            />
            <button
              type="button"
              className="btn btn-quiet w-11 px-0 text-2xl"
              aria-label={t("edit.answer.remove", { n: index + 1 })}
              disabled={answers.length <= 2}
              onClick={() => onChange(answers.filter((item) => item.id !== answer.id))}
            >
              ×
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="btn btn-quiet mt-2 -ml-3"
        disabled={answers.length >= 20}
        onClick={() => onChange([...answers, newAnswer()])}
      >
        {t("edit.addAnswer")}
      </button>
    </fieldset>
  );
}
