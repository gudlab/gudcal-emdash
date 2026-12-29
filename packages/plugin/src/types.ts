export interface GudCalMe {
	id?: string;
	name?: string;
	email?: string;
	username: string;
	timezone?: string;
}

export interface GudCalEventType {
	id?: string;
	title: string;
	slug: string;
	duration?: number;
	isActive?: boolean;
	price?: unknown;
	description?: string;
	color?: string;
}

export interface GudCalBooking {
	uid: string;
	eventType?: string;
	eventSlug?: string;
	guestName?: string;
	guestEmail?: string;
	startTime?: string;
	endTime?: string;
	status?: string;
	notes?: string;
	createdAt?: string;
}

export interface GudCalBookingPage {
	bookings: GudCalBooking[];
	total: number;
	limit: number;
	offset: number;
}

export type BookingFilter = "upcoming" | "past" | "cancelled" | "pending" | "all";

export type GudCalErrorCode = "no_key" | "unauthorized" | "rate_limited" | "network" | "http";

export interface GudCalRequestError {
	ok: false;
	code: GudCalErrorCode;
	status?: number;
	message: string;
	retryAfter?: string;
}

export interface GudCalRequestOk<T> {
	ok: true;
	data: T;
}

export type GudCalResult<T> = GudCalRequestOk<T> | GudCalRequestError;
