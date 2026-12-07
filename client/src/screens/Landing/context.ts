import { createContext } from "react";
import type useLanding from "./useLanding";

// Typed by the screen hook's return value, so every sub-component gets checked fields
const LandingContext = createContext<ReturnType<typeof useLanding>>(null!);

export default LandingContext;
