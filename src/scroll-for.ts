/** Where to scroll so the line shows, or nothing when it already does. */
export function scrollFor(top: number, bottom: number, offset: number, room: number): number | undefined {
  if (room <= 0 || (top >= offset && bottom <= offset + room - 6)) return;
  return Math.max(0, Math.round(top - room * .2));
}
