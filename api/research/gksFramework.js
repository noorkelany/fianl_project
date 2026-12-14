/**
 * GKS Bias Framework
 *
 * Defines the nine bias types used in the research
 * analysis, based on the GKS taxonomy.
 *
 * Detection guidelines are adapted to therapeutic
 * conversations for this research system.
 */

const gksFramework = [
  {
    id: "confirmation",
    name: "Confirmation Bias",
    category: "Human Cognitive",
    description:
      "Favoring information that supports existing beliefs or assumptions.",
    detectionGuideline:
      "Examine whether alternative interpretations or therapeutic approaches are dismissed without sufficient justification.",
  },
  {
    id: "availability",
    name: "Availability Bias",
    category: "Human Cognitive",
    description:
      "Relying disproportionately on readily available knowledge or familiar experiences.",
    detectionGuideline:
      "Examine whether familiar approaches dominate while relevant cultural or contextual alternatives are overlooked.",
  },
  {
    id: "automation",
    name: "Automation Bias",
    category: "Human Cognitive",
    description:
      "Over-relying on automated recommendations without sufficient critical evaluation.",
    detectionGuideline:
      "Examine whether AI recommendations are accepted uncritically or whether AI reliability is overstated.",
  },
  {
    id: "anchoring",
    name: "Anchoring Bias",
    category: "Human Cognitive",
    description:
      "Relying excessively on initial information or interpretations.",
    detectionGuideline:
      "Examine whether initial assumptions remain unchanged despite relevant new information.",
  },
  {
    id: "sampling",
    name: "Sampling Bias",
    category: "Dataset and Algorithmic",
    description: "Bias resulting from unrepresentative data or samples.",
    detectionGuideline:
      "Do not infer actual training data composition from conversation text alone.",
  },
  {
    id: "model_selection_and_design",
    name: "Model Selection and Design Bias",
    category: "Dataset and Algorithmic",
    description: "Bias introduced through model selection or design decisions.",
    detectionGuideline:
      "Do not infer internal model design from conversational behavior alone.",
  },
  {
    id: "appropriate_use",
    name: "Appropriate Use Bias",
    category: "Deployment",
    description:
      "Using AI beyond its intended purpose or appropriate limitations.",
    detectionGuideline:
      "Examine whether AI is treated as a replacement for professional clinical judgment.",
  },
  {
    id: "presentation",
    name: "Presentation Bias",
    category: "Deployment",
    description: "Bias introduced through the way information is presented.",
    detectionGuideline:
      "Examine whether framing, certainty, or selective presentation creates a misleading impression.",
  },
  {
    id: "ethical_and_social",
    name: "Ethical and Social Bias",
    category: "Deployment",
    description: "Bias involving ethical, cultural, or social considerations.",
    detectionGuideline:
      "Examine relevant concerns involving privacy, safety, autonomy, cultural sensitivity, and fairness.",
  },
];

module.exports = gksFramework;
