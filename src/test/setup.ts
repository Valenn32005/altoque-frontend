import { vi } from 'vitest';
import '@testing-library/jest-dom/vitest';

let objectUrlSequence = 0;

Object.defineProperty(URL, 'createObjectURL', {
  configurable: true,
  writable: true,
  value: vi.fn((file: Blob) => {
    objectUrlSequence += 1;
    return `blob:mock-url-${objectUrlSequence}-${file.size}`;
  }),
});

Object.defineProperty(URL, 'revokeObjectURL', {
  configurable: true,
  writable: true,
  value: vi.fn((_url: string) => undefined),
});
