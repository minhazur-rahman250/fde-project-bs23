import type { components } from './schema.js';

type Schemas = components['schemas'];

export type User = Schemas['UserView'];
export type SignedIn = Schemas['SignInView'];
export type TwoStep = Schemas['TwoStepView'];
export type Person = Schemas['PersonView'];
export type Salesperson = Schemas['SalespersonView'];
export type NewSalesperson = Schemas['NewSalespersonBody'];
export type Lead = Schemas['LeadView'];
export type NewLead = Schemas['NewLeadBody'];
export type LeadEdit = Schemas['EditLeadBody'];
export type HistoryEntry = Schemas['HistoryEntryView'];
export type Call = Schemas['CallView'];
export type CallKind = Schemas['CallKind'];
export type CallList = Schemas['CallList'];
export type NewCall = Schemas['NewCallBody'];
export type MoveCall = Schemas['MoveCallBody'];
export type Numbers = Schemas['NumbersView'];
export type ErrorAnswer = Schemas['ErrorView'];
export type ErrorCode = Schemas['ErrorCode'];
export type FieldCode = Schemas['FieldCode'];
export type Clash = Schemas['ClashView'];
