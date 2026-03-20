import { AgentStateValue } from '../models/index.js';

type Transition =
  | 'START_WORK'
  | 'START_THINKING'
  | 'FINISH_THINKING'
  | 'BLOCK'
  | 'UNBLOCK'
  | 'RESUME'
  | 'COMPLETE_WORK'
  | 'APPROVE'
  | 'REJECT'
  | 'RESET';

const TRANSITIONS: Record<AgentStateValue, Partial<Record<Transition, AgentStateValue>>> = {
  IDLE:          { START_WORK: 'ASSIGNED' },
  ASSIGNED:      { START_THINKING: 'THINKING' },
  THINKING:      { FINISH_THINKING: 'WORKING', BLOCK: 'STUCK' },
  WORKING:       { COMPLETE_WORK: 'REVIEWING', BLOCK: 'STUCK', START_THINKING: 'THINKING' },
  STUCK:         { UNBLOCK: 'COMMUNICATING' },
  COMMUNICATING: { RESUME: 'WORKING', COMPLETE_WORK: 'REVIEWING' },
  REVIEWING:     { APPROVE: 'COMPLETED', REJECT: 'ASSIGNED' },
  COMPLETED:     { RESET: 'IDLE' },
};

export class AgentStateMachine {
  current: AgentStateValue = 'IDLE';
  private agentId: string;

  constructor(agentId: string) {
    this.agentId = agentId;
  }

  transition(action: Transition): boolean {
    const nextState = TRANSITIONS[this.current]?.[action];
    if (!nextState) {
      console.warn(`[FSM:${this.agentId}] Invalid: ${this.current} --${action}-->`);
      return false;
    }
    this.current = nextState;
    return true;
  }

  canTransition(action: Transition): boolean {
    return !!TRANSITIONS[this.current]?.[action];
  }
}
