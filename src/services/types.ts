export interface DrugTarget {
  id: string;
  name: string;
  type: string; // enzyme, receptor, transporter, etc.
  action: string; // agonist, antagonist, inhibitor, etc.
  tier: 'primary' | 'secondary';
}

export interface Pathway {
  id: string;
  name: string;
  description: string;
  referenceUrl?: string;
}

export interface Disease {
  id: string;
  name: string;
  rationale: string; // Explanation of connection based on targets/pathways
}

export interface DrugInteraction {
  source: string;
  target: string;
  label: string;
  type: 'drug-target' | 'target-target' | 'target-pathway' | 'pathway-disease';
}

export interface Reference {
  title: string;
  url: string;
  source: string;
}

export interface DrugMechanismData {
  drugName: string;
  modeOfAction: string;
  targets: DrugTarget[];
  pathways: Pathway[];
  diseases: Disease[];
  interactions: DrugInteraction[];
  downstreamEffects: string[];
  references: Reference[];
  polypharmacologyInsight: string;
  aiStatus?: {
    mode: 'live' | 'fallback';
    reason?: string;
    model?: string;
  };
}

export interface Node {
  id: string;
  name: string;
  type: 'drug' | 'target' | 'pathway' | 'disease';
  group?: number;
  tier?: 'primary' | 'secondary';
}

export interface Link {
  source: string | Node;
  target: string | Node;
  label: string;
  type?: DrugInteraction['type'];
}
