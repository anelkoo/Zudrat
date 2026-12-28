/** Faces of the Kiebitz, in the order of the sprite sheet. */
export const MOODS = ['calm', 'happy', 'sly', 'shocked'] as const
export type Mood = (typeof MOODS)[number]
