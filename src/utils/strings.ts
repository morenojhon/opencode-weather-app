export function sameName(left: string, right: string | null | undefined): boolean {
  if (!right) {
    return false;
  }
  return left.trim().toLowerCase() === right.trim().toLowerCase();
}
