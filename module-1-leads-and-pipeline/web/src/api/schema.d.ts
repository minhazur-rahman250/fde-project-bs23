// Made from docs/api/openapi.yaml by "npm run types". Do not edit.
export interface paths {
    "/health": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Whether the API can reach its database */
        get: operations["health"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/auth/login": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Sign in with an email and password */
        post: operations["signIn"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** The signed-in user */
        get: operations["me"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/salespeople": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** The people a lead can be given to (owner only) */
        get: operations["salespeople"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/leads": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Find leads by name or phone, step, Waiting and salesperson; newest first */
        get: operations["listLeads"];
        put?: never;
        /** Save a new lead */
        post: operations["saveLead"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/leads/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Open one lead */
        get: operations["openLead"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Change details; fields that are not sent keep their value */
        patch: operations["editLead"];
        trace?: never;
    };
    "/leads/{id}/step": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Move a lead to its next step */
        post: operations["moveLead"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/leads/{id}/hand-over": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Give a lead to another salesperson (owner only) */
        post: operations["handOverLead"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/leads/{id}/history": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Step changes and hand-overs of a lead, oldest first */
        get: operations["leadHistory"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/pipeline": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Number of leads and total amount at each of the four steps */
        get: operations["stepTotals"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        HealthView: {
            /** @example ok */
            status: string;
        };
        FieldErrorView: {
            /** @example phone */
            field: string;
            /** @example Enter a Bangladesh mobile number, such as 01711000000. */
            message: string;
        };
        ErrorView: {
            /** @example 422 */
            statusCode: number;
            /**
             * @description A fixed word for programs
             * @example INVALID_FIELDS
             */
            code: string;
            /**
             * @description Plain words for people
             * @example Some fields need attention.
             */
            message: string;
            /** @description Each wrong field */
            fields?: components["schemas"]["FieldErrorView"][];
            /**
             * Format: uuid
             * @description With PHONE_SAVED, and only for the owner: the lead that has the phone
             */
            leadId?: string;
        };
        SignInBody: {
            /** @example karim@acme.test */
            email: string;
            /** @example the password in SEED_USER_PASSWORD */
            password: string;
        };
        /** @enum {string} */
        Role: "SALESPERSON" | "OWNER";
        UserView: {
            /** Format: uuid */
            id: string;
            /** @example Karim */
            name: string;
            role: components["schemas"]["Role"];
        };
        SignInView: {
            /** @description Send it as a bearer token; it lasts 8 hours */
            token: string;
            user: components["schemas"]["UserView"];
        };
        PersonView: {
            /** Format: uuid */
            id: string;
            /** @example Karim */
            name: string;
        };
        /** @enum {string} */
        Step: "NEW" | "PROPOSAL_SENT" | "WON" | "LOST";
        /** @enum {string} */
        Source: "PHONE" | "FACEBOOK" | "WEBSITE";
        /** @enum {string} */
        LostReason: "TOO_EXPENSIVE" | "CHOSE_ANOTHER_SHOP" | "EVENT_CANCELLED" | "NO_ANSWER" | "OTHER";
        LeadView: {
            /** Format: uuid */
            id: string;
            /** @example Rina */
            name: string;
            /** @example 01711000000 */
            phone: string;
            source: components["schemas"]["Source"];
            note: string | null;
            /** @example 50000 */
            amount: number;
            step: components["schemas"]["Step"];
            lostReason: components["schemas"]["LostReason"] | null;
            lostReasonText: string | null;
            salesperson: components["schemas"]["PersonView"];
            /** @description Send it back with an edit */
            version: number;
            /** Format: date-time */
            cameInAt: string;
            /** Format: date-time */
            lastTouchedAt: string;
            /** @description Open, and last touched 7 or more Dhaka days ago */
            waiting: boolean;
            allowedSteps: components["schemas"]["Step"][];
        };
        LeadPageView: {
            items: components["schemas"]["LeadView"][];
            /** @example 1 */
            page: number;
            /** @example 20 */
            pageSize: number;
            /** @description All matching leads, on every page */
            total: number;
        };
        NewLeadBody: {
            /** @example Rina */
            name: string;
            /**
             * @description Spaces, hyphens, +880 and Bangla digits are accepted
             * @example 01711-000000
             */
            phone: string;
            source: components["schemas"]["Source"];
            /** @example Wedding stage */
            note?: string | null;
            /** @example 50000 */
            amount: number;
            /**
             * Format: uuid
             * @description Required for the owner. A salesperson may leave it out
             */
            salespersonId?: string | null;
        };
        EditLeadBody: {
            /** @example Rina */
            name?: string;
            /**
             * @description Spaces, hyphens, +880 and Bangla digits are accepted
             * @example 01711-000000
             */
            phone?: string;
            source?: components["schemas"]["Source"];
            /**
             * @description An empty note clears it
             * @example Wedding stage
             */
            note?: string | null;
            /** @example 50000 */
            amount?: number;
            /** @description The version that was opened */
            version: number;
        };
        MoveBody: {
            step: components["schemas"]["Step"];
            /** @description Required for LOST, and refused for any other step */
            lostReason?: components["schemas"]["LostReason"] | null;
            /** @description Required for the reason OTHER, and refused for any other reason */
            lostReasonText?: string | null;
        };
        HandOverBody: {
            /** Format: uuid */
            salespersonId: string;
        };
        HistoryEntryView: {
            /** Format: uuid */
            id: string;
            /** @enum {string} */
            kind: "STEP" | "HAND_OVER";
            /** Format: date-time */
            happenedAt: string;
            /** @description Who did it */
            actor: components["schemas"]["PersonView"];
            fromStep: components["schemas"]["Step"] | null;
            toStep: components["schemas"]["Step"] | null;
            lostReason: components["schemas"]["LostReason"] | null;
            lostReasonText: string | null;
            fromSalesperson: components["schemas"]["PersonView"] | null;
            toSalesperson: components["schemas"]["PersonView"] | null;
        };
        StepTotalView: {
            step: components["schemas"]["Step"];
            /** @example 3 */
            count: number;
            /**
             * @description Whole taka
             * @example 140000
             */
            total: number;
        };
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    health: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HealthView"];
                };
            };
            /** @description Something went wrong */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
        };
    };
    signIn: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["SignInBody"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SignInView"];
                };
            };
            /** @description Not signed in, or the sign-in is wrong or too old */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
            /** @description One or more fields are missing or not valid */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
            /** @description Too many wrong sign-ins for this email */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
            /** @description Something went wrong */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
        };
    };
    me: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["UserView"];
                };
            };
            /** @description Not signed in, or the sign-in is wrong or too old */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
            /** @description Something went wrong */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
        };
    };
    salespeople: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PersonView"][];
                };
            };
            /** @description Not signed in, or the sign-in is wrong or too old */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
            /** @description Only the owner may do this */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
            /** @description Something went wrong */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
        };
    };
    listLeads: {
        parameters: {
            query?: {
                /** @description Part of a name or phone */
                q?: string;
                step?: components["schemas"]["Step"];
                /** @description true lists only Waiting leads; false lists every lead */
                waiting?: "true" | "false";
                /** @description For the owner; ignored for a salesperson */
                salespersonId?: string;
                page?: number;
                pageSize?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LeadPageView"];
                };
            };
            /** @description Not signed in, or the sign-in is wrong or too old */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
            /** @description One or more fields are missing or not valid */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
            /** @description Something went wrong */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
        };
    };
    saveLead: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["NewLeadBody"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LeadView"];
                };
            };
            /** @description Not signed in, or the sign-in is wrong or too old */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
            /** @description The lead does not allow it now: LEAD_CLOSED, LEAD_CHANGED, STEP_NOT_ALLOWED or PHONE_SAVED */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
            /** @description One or more fields are missing or not valid */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
            /** @description Something went wrong */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
        };
    };
    openLead: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LeadView"];
                };
            };
            /** @description Not signed in, or the sign-in is wrong or too old */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
            /** @description The lead does not exist, or the caller may not see it */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
            /** @description Something went wrong */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
        };
    };
    editLead: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["EditLeadBody"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LeadView"];
                };
            };
            /** @description Not signed in, or the sign-in is wrong or too old */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
            /** @description The lead does not exist, or the caller may not see it */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
            /** @description The lead does not allow it now: LEAD_CLOSED, LEAD_CHANGED, STEP_NOT_ALLOWED or PHONE_SAVED */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
            /** @description One or more fields are missing or not valid */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
            /** @description Something went wrong */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
        };
    };
    moveLead: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["MoveBody"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LeadView"];
                };
            };
            /** @description Not signed in, or the sign-in is wrong or too old */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
            /** @description The lead does not exist, or the caller may not see it */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
            /** @description The lead does not allow it now: LEAD_CLOSED, LEAD_CHANGED, STEP_NOT_ALLOWED or PHONE_SAVED */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
            /** @description One or more fields are missing or not valid */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
            /** @description Something went wrong */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
        };
    };
    handOverLead: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["HandOverBody"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LeadView"];
                };
            };
            /** @description Not signed in, or the sign-in is wrong or too old */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
            /** @description Only the owner may do this */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
            /** @description The lead does not exist, or the caller may not see it */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
            /** @description The lead does not allow it now: LEAD_CLOSED, LEAD_CHANGED, STEP_NOT_ALLOWED or PHONE_SAVED */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
            /** @description One or more fields are missing or not valid */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
            /** @description Something went wrong */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
        };
    };
    leadHistory: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HistoryEntryView"][];
                };
            };
            /** @description Not signed in, or the sign-in is wrong or too old */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
            /** @description The lead does not exist, or the caller may not see it */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
            /** @description Something went wrong */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
        };
    };
    stepTotals: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["StepTotalView"][];
                };
            };
            /** @description Not signed in, or the sign-in is wrong or too old */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
            /** @description Something went wrong */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorView"];
                };
            };
        };
    };
}
