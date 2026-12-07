import { createContext } from "react";
import type useProjects from "./useProjects";

// Typed by the screen hook's return value, so every sub-component gets checked fields
const ProjectsContext = createContext<ReturnType<typeof useProjects>>(null!);

export default ProjectsContext;
