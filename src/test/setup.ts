import '@testing-library/jest-dom/vitest';

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (...args: never[]) => void;
          prompt: (...args: never[]) => void;
        };
      };
    };
  }
}
