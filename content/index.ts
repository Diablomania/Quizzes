import "server-only";
import type { QuizContent } from "@/lib/types";
import germanLevel from "./german-level.json";
import englishLevel from "./english-level.json";
import ukrainianLevel from "./ukrainian-level.json";
import polishLevel from "./polish-level.json";
import spanishLevel from "./spanish-level.json";
import frenchLevel from "./french-level.json";
import italianLevel from "./italian-level.json";
import geography from "./geography.json";
import history from "./history.json";
import lifeInGermany from "./life-in-germany.json";
import ukraine from "./ukraine.json";
import mythology from "./mythology.json";
import inventions from "./inventions.json";
import space from "./space.json";
import logic from "./logic.json";
import math from "./math.json";
import physics from "./physics.json";
import animals from "./animals.json";
import electronics from "./electronics.json";
import music from "./music.json";
import kitchen from "./kitchen.json";
import photography from "./photography.json";
import cinema from "./cinema.json";
import sport from "./sport.json";
import cars from "./cars.json";
import frontendLevel from "./frontend-level.json";
import backendLevel from "./backend-level.json";
import devopsLevel from "./devops-level.json";
import qaLevel from "./qa-level.json";
import uiUxLevel from "./ui-ux-level.json";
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
  polishLevel,
  spanishLevel,
  frenchLevel,
  italianLevel,
  geography,
  history,
  lifeInGermany,
  ukraine,
  mythology,
  inventions,
  space,
  logic,
  math,
  physics,
  animals,
  electronics,
  music,
  kitchen,
  photography,
  cinema,
  sport,
  cars,
  frontendLevel,
  backendLevel,
  devopsLevel,
  qaLevel,
  uiUxLevel,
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
