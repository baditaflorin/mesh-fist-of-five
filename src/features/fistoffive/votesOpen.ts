/**
 * The votes open when somebody taps Show, or when every phone in the room has voted.
 * Alone in the room one vote does not open them: the others may still be joining.
 */
export function votesOpen(tappedShow: boolean, voted: number, present: number): boolean {
  return tappedShow || (present > 1 && voted === present);
}
