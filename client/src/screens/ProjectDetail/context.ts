import { createContext } from "react";
import type useProjectDetail from "./useProjectDetail";

// Typed by the screen hook's return value, so every sub-component gets checked fields
const ProjectDetailContext = createContext<ReturnType<typeof useProjectDetail>>(null!);

export default ProjectDetailContext;
