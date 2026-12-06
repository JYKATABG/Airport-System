export interface FlightSchedule {
    id: number;
    aircraftId: number;
    aircraftRegistrationNumber?: string;
    aircraftModelName?: string;
    flightNumber: string;
    departureAirport: string;
    arrivalAirport: string;
    departureTime: string;
    estimatedDurationMinutes: number;
    ticketPrice: number;
}

export interface FlightScheduleCreateDto {
    flightNumber: string;
    aircraftId: number;
    departureAirport: string;
    arrivalAirport: string;
    departureTime: string;
    estimatedDurationMinutes: number;
    ticketPrice: number;
}

export interface FlightScheduleUpdateDto {
    flightNumber?: string;
    aircraftId?: number;
    departureAirport?: string;
    arrivalAirport?: string;
    departureTime?: string;
    estimatedDurationMinutes?: number;
    ticketPrice?: number;
}

export type FlightScheduleSortBy =
    | 'flightNumber'
    | 'departureTime'
    | 'estimatedDurationMinutes'
    | 'ticketPrice';

export type SortDirection = 'asc' | 'desc';

export interface FlightScheduleQueryParams {
    flightNumber?: string;
    departureAirport?: string;
    arrivalAirport?: string;
    aircraftId?: number;
    sortBy?: FlightScheduleSortBy;
    sortDirection?: SortDirection;
}