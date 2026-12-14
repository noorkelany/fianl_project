/**
 * Research Hook
 *
 * Provides access to the current research context.
 */

import { useContext } from "react";
import ResearchContext from "./ResearchContext";

export default function useResearch() {
  const context = useContext(ResearchContext);

  if (!context) {
    throw new Error("useResearch must be used within ResearchProvider");
  }

  return context;
}
