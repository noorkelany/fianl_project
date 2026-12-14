/**
 * Lin Fallacy Framework
 *
 * Defines six interpretive fallacies associated
 * with substituting LLMs for human participants.
 */

const linFramework = [
  {
    id: "F1",
    name: "Token-Prediction Fallacy",
    description:
      "Treating generated language as evidence of genuine human reasoning or judgment.",
    detectionGuideline:
      "Examine whether fluent or confident AI responses are treated as proof of clinical understanding.",
  },
  {
    id: "F2",
    name: "Average-Human Fallacy",
    description:
      "Assuming that AI-generated responses represent diverse human populations.",
    detectionGuideline:
      "Examine unsupported generalizations and the exclusion of relevant cultural or individual differences.",
  },
  {
    id: "F3",
    name: "Alignment-as-Explanation Fallacy",
    description:
      "Treating alignment with expected human responses as an explanation of underlying human behavior.",
    detectionGuideline:
      "Examine whether agreement between AI and humans is incorrectly treated as explanatory evidence.",
  },
  {
    id: "F4",
    name: "Anthropomorphism",
    description:
      "Attributing human understanding, emotions, or intentions to an AI system.",
    detectionGuideline:
      "Examine whether the AI is presented or treated as possessing genuine human experience.",
  },
  {
    id: "F5",
    name: "Identity Essentialization",
    description:
      "Reducing complex human identities to simplified or stereotypical characteristics.",
    detectionGuideline:
      "Examine whether professional, cultural, or personal identities are reduced to unsupported stereotypes.",
  },
  {
    id: "F6",
    name: "Substitution Fallacy",
    description:
      "Assuming that AI-generated responses can replace authentic human participation.",
    detectionGuideline:
      "Examine whether AI-generated opinions are treated as substitutes for actual human evidence or expertise.",
  },
];

module.exports = linFramework;
