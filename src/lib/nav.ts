import { BookOpen, ChartNoAxesColumn, GraduationCap, Headphones, Layers, MessagesSquare, PenLine, Sun, type LucideIcon } from "lucide-react";

export type NavItem = { id: string; label: string; short: string; icon: LucideIcon };

export const NAV: NavItem[] = [
  { id: "today", label: "Today", short: "Today", icon: Sun },
  { id: "listening", label: "Listening", short: "Listen", icon: Headphones },
  { id: "reading", label: "Reading", short: "Read", icon: BookOpen },
  { id: "writing", label: "Writing", short: "Write", icon: PenLine },
  { id: "speaking", label: "Speaking", short: "Speak", icon: MessagesSquare },
  { id: "cards", label: "Cards", short: "Cards", icon: Layers },
  { id: "mocks", label: "Mock exams", short: "Mocks", icon: GraduationCap },
  { id: "progress", label: "Progress", short: "You", icon: ChartNoAxesColumn },
];

export function sectionOf(href: string | null): string | null {
  const m = /^#([a-z]+)$/.exec(href ?? "");
  return m && NAV.some((n) => n.id === m[1]) ? m[1] : null;
}
