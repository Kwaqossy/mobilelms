// Types for Tariffs and Assignments module

export interface Tariff {
    id: number;
    name: string;
    description: string;
    value: number;
    gross_value: number;
    netvalue: number | null;
    netflag: number;
    currency: string;
    downrate: number;
    uprate: number;
    downceil: number;
    upceil: number;
    period: number | null;
    type: number;
    datefrom: number;
    dateto: number;
    valid: boolean;
    taxid: number;
    taxvalue: number;
}

export interface Assignment {
    id: number;
    tariffid: number | null;
    tariff_name: string;
    tariff_type: number | null;
    downrate: number;
    uprate: number;
    value: number;
    gross_value: number;
    currency: string;
    period: number;
    period_name: string;
    at: number;
    datefrom: number;
    dateto: number;
    suspended: boolean;
    invoice: number;
    settlement: number;
    note: string;
    nodes: number[];
}

export interface CreateAssignmentData {
    tariffid: number | null;
    period: number;
    at: number;
    datefrom: number;
    dateto?: number;
    taxid: number;
    invoice?: number;
    settlement?: number;
    suspended?: number;
    nodes?: number[];
    note?: string;
    value?: number;
    netflag?: number;
}

export interface TariffsResponse {
    tariffs: Tariff[];
}

export interface AssignmentsResponse {
    assignments: Assignment[];
}

export interface CreateAssignmentResponse {
    success: boolean;
    assignment_id: number;
    message: string;
}

// Service types
export const SERVICE_TYPES = {
    INTERNET: 1,
    PHONE: 2,
    TV: 3,
    OTHER: 4,
} as const;

export const SERVICE_TYPE_NAMES: Record<number, string> = {
    1: 'Internet',
    2: 'Telefonia',
    3: 'TV',
    4: 'Inne',
};

// Billing periods
export const BILLING_PERIODS = {
    QUARTERLY: 1,
    YEARLY: 2,
    MONTHLY: 3,
    DISPOSABLE: 4,
    CONTINUOUS: 5,
} as const;

export const PERIOD_NAMES: Record<number, string> = {
    1: 'kwartalnie',
    2: 'rocznie',
    3: 'miesięcznie',
    4: 'jednorazowo',
    5: 'ciągle',
};

// Helper function to format speed
export function formatSpeed(kbps: number): string {
    if (kbps >= 1000) {
        return `${(kbps / 1000).toFixed(0)} Mbps`;
    }
    return `${kbps} kbps`;
}

// Helper function to format date from timestamp
export function formatDate(timestamp: number): string {
    if (!timestamp || timestamp === 0) {
        return '-';
    }
    return new Date(timestamp * 1000).toLocaleDateString('pl-PL');
}
