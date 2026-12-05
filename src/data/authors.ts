import { generatedAuthors } from './catalog.generated';
import type { Author } from './types';

export const authors: Author[] = generatedAuthors;

export const authorById = (id: string) => authors.find((a) => a.id === id);
