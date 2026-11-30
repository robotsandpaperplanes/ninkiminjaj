/// <reference types="vite/client" />

// Fail closed outside Vite development, including Node render/model tests.
export const designSystemEnabled = import.meta.env?.DEV === true;
