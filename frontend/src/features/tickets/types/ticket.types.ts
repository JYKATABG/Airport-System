export type TicketStatus = 'Booked' | 'Cancelled' | 'CheckedIn' | 'Unknown';

export type TicketStatusApiValue = TicketStatus | number;

export interface Ticket {
    id: number;
    flightScheduleId: number;
    seatNumber: string;
    price: number;
    status: TicketStatusApiValue;
    purchasedAt: string;
}

export interface TicketCreateDto {
    flightScheduleId: number;
    seatNumber: string;
}

export interface TicketUpdateDto {
    seatNumber?: string;
    status?: TicketStatusApiValue;
}

export type TicketSortBy = 'purchasedAt' | 'price' | 'seatNumber' | 'flightScheduleId';

export type SortDirection = 'asc' | 'desc';

export interface TicketQueryParams {
    seatNumber?: string;
    flightScheduleId?: number;
    statusFilter?: 'ALL' | 'Booked' | 'Cancelled' | 'CheckedIn';
    sortBy?: TicketSortBy;
    sortDirection?: SortDirection;
}