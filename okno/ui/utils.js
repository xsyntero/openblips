// Łączy klasy tak, jak oczekują komponenty z shadcn: późniejsza klasa Tailwind wygrywa z wcześniejszą.
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...klasy) {
  return twMerge(clsx(klasy));
}
