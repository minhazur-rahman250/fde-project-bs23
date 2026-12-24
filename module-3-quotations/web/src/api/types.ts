import type { components } from './schema.js';

type Schemas = components['schemas'];

export type User = Schemas['UserView'];
export type SignedIn = Schemas['SignInView'];
export type TwoStep = Schemas['TwoStepView'];
export type Product = Schemas['ProductView'];
export type NewProduct = Schemas['NewProductBody'];
export type ProductChange = Schemas['ChangeProductBody'];
export type Stage = Schemas['Stage'];
export type ListedDeal = Schemas['ListedDealView'];
export type Deal = Schemas['OpenDealView'];
export type NewDeal = Schemas['NewDealBody'];
export type DealEdit = Schemas['EditDealBody'];
export type HistoryEntry = Schemas['HistoryEntryView'];
export type Quotation = Schemas['QuotationView'];
export type QuotationStatus = Schemas['QuotationStatus'];
export type NewQuotation = Schemas['NewQuotationBody'];
export type Made = Schemas['MadeView'];
export type WantedLine = Schemas['LineBody'];
export type Waiting = Schemas['WaitingView'];
export type Numbers = Schemas['NumbersView'];
export type ErrorAnswer = Schemas['ErrorView'];
export type ErrorCode = Schemas['ErrorCode'];
export type FieldCode = Schemas['FieldCode'];
