import type { Skill } from "./types";

export type StepId = "understand" | "prepare" | "practise" | "ready";
export interface Chapter { n: number; skill: Skill; slug: string; fr: string; en: string; lede: string; facts: [string, string][]; practice: string }

/** The four skill chapters, in the book's order. Chapter 5 is the mock exams. */
export const CHAPTERS: Chapter[] = [
  { n: 1, skill: "co", slug: "listening", fr: "Compréhension de l’oral", en: "Listening", lede: "Radio reports, interviews and debates at normal speed.", facts: [["Time", "About 30 minutes"], ["Points", "25"], ["Exercises 1 and 2", "7 questions each, heard twice"], ["Exercise 3", "6 questions, heard once"]], practice: "Exam-style recordings" },
  { n: 2, skill: "ce", slug: "reading", fr: "Compréhension des écrits", en: "Reading", lede: "Press articles and opinions: find the angle, the tone and the sentence that proves the answer.", facts: [["Time", "1 hour, about 20 minutes a text"], ["Points", "25"], ["Exercises 1 and 2", "Press articles, 7 questions each"], ["Exercise 3", "Three opinions, 6 questions"]], practice: "Exam-style texts" },
  { n: 3, skill: "pe", slug: "writing", fr: "Production écrite", en: "Writing", lede: "A letter, an article or a forum post of 250 words that defends a point of view.", facts: [["Time", "1 hour"], ["Points", "25"], ["Length", "250 words or more"]], practice: "Full writing tasks" },
  { n: 4, skill: "po", slug: "speaking", fr: "Production orale", en: "Speaking", lede: "Prepare for 30 minutes from a short article, present your view, then debate it.", facts: [["Preparation", "30 minutes"], ["Exam", "About 20 minutes"], ["Points", "25"]], practice: "Full topics" },
];
export const STEPS: { id: StepId; fr: string; en: string }[] = [
  { id: "understand", fr: "Comprendre", en: "Understand the paper" },
  { id: "prepare", fr: "Se préparer", en: "Build the skills" },
  { id: "practise", fr: "S’entraîner", en: "Practise exam tasks" },
  { id: "ready", fr: "Prêt pour l’examen !", en: "Check you’re ready" },
];
export const chapterOf = (skill: Skill) => CHAPTERS.find((c) => c.skill === skill)!;
