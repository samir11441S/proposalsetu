import { CALLS } from "@/data/calls";
export interface CallItem { id: string; title: string; about: string; language: string }
export const callList = (): CallItem[] => CALLS.map(({ id, title, about, language }) => ({ id, title, about, language }));
