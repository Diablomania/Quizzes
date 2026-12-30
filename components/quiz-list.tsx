"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { deleteQuiz } from "@/actions/quizzes";
import { LANGUAGES } from "@/lib/i18n/config";
import type { Key } from "@/lib/i18n/translate";
import { DeleteButton } from "./delete-button";
import { useLang, useT } from "./i18n";

/** A quiz in the language of the page. */
export type QuizCard = {
  id: string;
  title: string;
  about: string;
  category: string;
  /** Stays the same in every language. */
  categoryKey: string;
  questions: number;
  /** The player's best result: in words, and in percent for sorting. */
  best: string | null;
  share: number | null;
};

const SORTS = {
  category: "list.sort.category",
  new: "list.sort.new",
  short: "list.sort.short",
  long: "list.sort.long",
  title: "list.sort.title",
  best: "list.sort.best",
} satisfies Record<string, Key>;
type Sort = keyof typeof SORTS;

/** The key finds the category again after the language has changed. */
type Category = { name: string; key: string };
type View = { category: Category | null; sort: Sort; untaken: boolean };
const ALL: View = { category: null, sort: "category", untaken: false };

/** Quizzes come from the server with the newest first. */
export function QuizList({ quizzes, isAdmin }: { quizzes: QuizCard[]; isAdmin: boolean }) {
  const t = useT();
  const lang = useLang();
  const [view, setView] = useView();

  const categories = [...new Map(quizzes.map((quiz) => [quiz.category, quiz.categoryKey]))].map(
    ([name, key]): Category => ({ name, key }),
  );
  // Nothing is chosen when the category is gone, for example after its last quiz was deleted.
  const chosen = (
    categories.find(({ name }) => name === view.category?.name) ??
    categories.find(({ key }) => key === view.category?.key)
  )?.name;

  const offered = quizzes.filter((quiz) => !view.untaken || quiz.best === null);
  const shown = offered.filter((quiz) => chosen === undefined || quiz.category === chosen);
  const compare: Record<Exclude<Sort, "category" | "new">, (a: QuizCard, b: QuizCard) => number> = {
    short: (a, b) => a.questions - b.questions,
    long: (a, b) => b.questions - a.questions,
    title: (a, b) => a.title.localeCompare(b.title, LANGUAGES[lang].locale),
    best: (a, b) => (b.share ?? -1) - (a.share ?? -1),
  };

  const sections =
    view.sort === "category"
      ? categories
          .map(({ name }) => ({ title: name, items: shown.filter((quiz) => quiz.category === name) }))
          .filter((section) => section.items.length)
      : [{ title: null, items: view.sort === "new" ? shown : shown.toSorted(compare[view.sort]) }];

  return (
    <>
      {quizzes.length > 1 && (
        <div className="mb-8 space-y-3">
          {categories.length > 1 && (
            <fieldset className="min-w-0">
              <legend className="sr-only">{t("list.category")}</legend>
              <div className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
                <CategoryOption
                  label={t("list.category.all")}
                  count={offered.length}
                  checked={chosen === undefined}
                  onChoose={() => setView({ ...view, category: null })}
                />
                {categories.map((category) => (
                  <CategoryOption
                    key={category.name}
                    label={category.name}
                    count={offered.filter((quiz) => quiz.category === category.name).length}
                    checked={chosen === category.name}
                    onChoose={() => setView({ ...view, category })}
                  />
                ))}
              </div>
            </fieldset>
          )}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
            <label className="flex items-center gap-2.5">
              <span className="text-muted">{t("list.sort")}</span>
              <select
                className="field w-auto cursor-pointer font-semibold"
                value={view.sort}
                onChange={(event) => setView({ ...view, sort: event.target.value as Sort })}
              >
                {Object.entries(SORTS).map(([sort, key]) => (
                  <option key={sort} value={sort}>
                    {t(key)}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex min-h-11 cursor-pointer items-center gap-2.5">
              <input
                type="checkbox"
                className="size-5 accent-brand"
                checked={view.untaken}
                onChange={(event) => setView({ ...view, untaken: event.target.checked })}
              />
              {t("list.untaken")}
            </label>
          </div>
          <p role="status" className="sr-only">
            {t("list.found", { n: shown.length })}
          </p>
        </div>
      )}

      {shown.length ? (
        <div className="space-y-10">
          {sections.map(({ title, items }) => (
            <section key={title ?? ""}>
              <h2 className={title === null ? "sr-only" : "mb-3 text-2xl text-muted"}>
                {title ?? chosen ?? t("list.category.all")}
              </h2>
              <ul className="sheet divide-y divide-line">
                {items.map((quiz) => (
                  <QuizRow
                    key={quiz.id}
                    quiz={quiz}
                    isAdmin={isAdmin}
                    showCategory={title === null && chosen === undefined}
                  />
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <div className="sheet space-y-5 px-4 py-8 sm:px-6">
          <p className="text-muted">{t("list.none")}</p>
          <button type="button" className="btn btn-outline" onClick={() => setView({ ...ALL, sort: view.sort })}>
            {t("list.reset")}
          </button>
        </div>
      )}
    </>
  );
}

function CategoryOption(props: { label: string; count: number; checked: boolean; onChoose: () => void }) {
  return (
    // relative: keeps the hidden input inside the row when it scrolls on a phone.
    <label className="relative shrink-0 cursor-pointer">
      <input
        type="radio"
        name="category"
        className="peer sr-only"
        checked={props.checked}
        onChange={props.onChoose}
      />
      <span className="flex min-h-11 items-center gap-2 rounded-md border border-line bg-paper px-4 font-semibold text-violet peer-checked:border-pencil peer-checked:bg-pencil peer-checked:text-paper peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-violet">
        {props.label} <span className="font-normal opacity-75">{props.count}</span>
      </span>
    </label>
  );
}

function QuizRow({ quiz, isAdmin, showCategory }: { quiz: QuizCard; isAdmin: boolean; showCategory: boolean }) {
  const t = useT();
  const { title } = quiz;
  return (
    <li className="flex flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:px-6">
      <div className="min-w-0 flex-1">
        <h3 className="text-2xl wrap-break-word">
          <Link href={`/quizzes/${quiz.id}`} className="hover:text-violet">
            {title}
          </Link>
        </h3>
        {quiz.about && <p className="mt-1 line-clamp-2 max-w-prose">{quiz.about}</p>}
        <p className="mt-1 text-muted">
          {showCategory && `${quiz.category}, `}
          {quiz.questions ? t("list.count", { n: quiz.questions }) : t("list.hidden")}
        </p>
        {quiz.best !== null && (
          <p className="mt-1 font-semibold text-pass">{t("list.best", { score: quiz.best })}</p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-1 sm:justify-end">
        {quiz.questions > 0 && (
          <Link
            href={`/quizzes/${quiz.id}`}
            className="btn btn-primary mr-1"
            aria-label={t("list.take.label", { title })}
          >
            {t("list.take")}
          </Link>
        )}
        {isAdmin && (
          <>
            <Link
              href={`/quizzes/${quiz.id}/edit`}
              className="btn btn-quiet max-sm:px-2"
              aria-label={t("list.edit.label", { title })}
            >
              {t("list.edit")}
            </Link>
            <DeleteButton
              label={t("list.delete.label", { title })}
              question={t("list.delete.question", { title })}
              consequence={t("list.delete.text")}
              done={t("list.deleted")}
              action={() => deleteQuiz(quiz.id)}
            />
          </>
        )}
      </div>
    </li>
  );
}

// The view is remembered until the tab is closed, so the list looks the same after a quiz.
const VIEW_KEY = "quiz-list";
let current: View | undefined;
const listeners = new Set<() => void>();

function readView(): View {
  if (current) return current;
  current = ALL;
  try {
    const saved = JSON.parse(sessionStorage.getItem(VIEW_KEY) ?? "{}");
    current = {
      category: typeof saved.category?.name === "string" ? saved.category : null,
      sort: Object.hasOwn(SORTS, saved.sort) ? saved.sort : ALL.sort,
      untaken: saved.untaken === true,
    };
  } catch {
    // Storage can be blocked or hold something else: start with the full list.
  }
  return current;
}

function useView() {
  const view = useSyncExternalStore(subscribe, readView, () => ALL);
  return [view, saveView] as const;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

function saveView(view: View) {
  current = view;
  try {
    sessionStorage.setItem(VIEW_KEY, JSON.stringify(view));
  } catch {
    // The view then lasts until the page is reloaded.
  }
  listeners.forEach((listener) => listener());
}
