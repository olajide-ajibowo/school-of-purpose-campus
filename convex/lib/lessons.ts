// Text the seeded lessons start with. Lessons still showing it are treated as "needs content".
export const LESSON_PLACEHOLDER = "Lesson content will be added by the school.";

export function lessonHasContent(body: string): boolean {
  const text = body.trim();
  return text.length > 0 && text !== LESSON_PLACEHOLDER;
}
