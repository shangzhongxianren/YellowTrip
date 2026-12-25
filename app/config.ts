import { create } from "zustand";
import { defaults } from "./feed";
export const useConfig = create(() => ({ config: defaults }));
