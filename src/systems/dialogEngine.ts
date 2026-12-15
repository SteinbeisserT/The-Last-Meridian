import { evaluateCondition } from '../core/conditions';
import type { DialogChoice, DialogGraph, DialogNode, GameState } from '../core/types';

export interface EvaluatedChoice {
  choice: DialogChoice;
  unlocked: boolean;
}

export function resolveDialogEntryNode(graph: DialogGraph, state: GameState): DialogNode | null {
  for (const nodeId of graph.entryNodes) {
    const node = graph.nodes[nodeId];
    if (!node) continue;
    if (evaluateCondition(node.condition, state)) {
      return node;
    }
  }
  const fallbackId = graph.entryNodes[0];
  return fallbackId ? (graph.nodes[fallbackId] ?? null) : null;
}

export function getEvaluatedChoices(node: DialogNode, state: GameState): EvaluatedChoice[] {
  const result: EvaluatedChoice[] = [];
  for (const choice of node.choices) {
    const unlocked = evaluateCondition(choice.condition, state);
    if (unlocked || choice.lockedHint) {
      result.push({ choice, unlocked });
    }
  }
  return result;
}
