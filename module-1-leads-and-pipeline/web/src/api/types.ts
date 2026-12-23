import type { components } from './schema.js';

type Schemas = components['schemas'];

export type Step = Schemas['Step'];
export type Source = Schemas['Source'];
export type LostReason = Schemas['LostReason'];
export type User = Schemas['UserView'];
export type Person = Schemas['PersonView'];
export type Lead = Schemas['LeadView'];
export type LeadPage = Schemas['LeadPageView'];
export type HistoryEntry = Schemas['HistoryEntryView'];
export type StepTotal = Schemas['StepTotalView'];
export type NewLead = Schemas['NewLeadBody'];
export type LeadEdit = Schemas['EditLeadBody'];
export type Move = Schemas['MoveBody'];
export type SignedIn = Schemas['SignInView'];
export type ErrorAnswer = Schemas['ErrorView'];
