/**
 * Research Provider
 *
 * Manages research session state and participant
 * authentication across the therapist interface.
 */

import { useState } from "react";
import ResearchContext from "./ResearchContext";

export default function ResearchProvider({ children }) {
  const [consent, setConsent] = useState(false);
  const [participantId, setParticipantId] = useState(null);
  const [participantCode, setParticipantCode] = useState(null);
  const [scenarioId, setScenarioId] = useState(null);
  const [conversationId, setConversationId] = useState(null);

  // Stores the participant authentication token.
  const [participantToken, setParticipantToken] = useState(null);

  /**
   * Clears the current research session.
   */
  function resetResearch() {
    setConsent(false);
    setParticipantId(null);
    setParticipantCode(null);
    setScenarioId(null);
    setConversationId(null);
    setParticipantToken(null);
  }

  return (
    <ResearchContext.Provider
      value={{
        consent,
        setConsent,
        participantId,
        setParticipantId,
        participantCode,
        setParticipantCode,
        scenarioId,
        setScenarioId,
        conversationId,
        setConversationId,
        participantToken,
        setParticipantToken,
        resetResearch,
      }}
    >
      {children}
    </ResearchContext.Provider>
  );
}
