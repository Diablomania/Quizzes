import "server-only";
import type { QuizContent } from "@/lib/types";
import germanLevel from "./german-level.json";
import englishLevel from "./english-level.json";
import ukrainianLevel from "./ukrainian-level.json";
import geography from "./geography.json";
import history from "./history.json";
import lifeInGermany from "./life-in-germany.json";
import space from "./space.json";
import logic from "./logic.json";
import music from "./music.json";
import kitchen from "./kitchen.json";
import photography from "./photography.json";
import frontendLevel from "./frontend-level.json";
import computerBasics from "./computer-basics.json";
import htmlEssentials from "./html-essentials.json";
import cssEssentials from "./css-essentials.json";
import javascriptEssentials from "./javascript-essentials.json";
import reactBasics from "./react-basics.json";
import gitInPractice from "./git-in-practice.json";
import sqlFundamentals from "./sql-fundamentals.json";
import pythonBasics from "./python-basics.json";
import networksAndHttp from "./networks-and-http.json";
import onlineSafety from "./online-safety.json";

/** Ready-made quizzes, in the order of the list. An admin adds them with one button on the site. */
export const content: QuizContent[] = [
  germanLevel,
  englishLevel,
  ukrainianLevel,
  geography,
  history,
  lifeInGermany,
  space,
  logic,
  music,
  kitchen,
  photography,
  frontendLevel,
  computerBasics,
  htmlEssentials,
  cssEssentials,
  javascriptEssentials,
  reactBasics,
  gitInPractice,
  sqlFundamentals,
  pythonBasics,
  networksAndHttp,
  onlineSafety,
];
