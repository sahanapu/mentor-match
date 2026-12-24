import type { ApplicationStatus, BookingStatus, RequestStatus } from '../../module_bindings/types';

type Look = readonly ['good' | 'waiting' | 'over', string];

/** The icon and words for each status, for <Status look={...}>. */
export const REQUEST_STATUS: Record<RequestStatus['tag'], Look> = {
  Pending: ['waiting', 'Waiting for a reply'],
  Accepted: ['good', 'Accepted'],
  Declined: ['over', 'Declined'],
  Withdrawn: ['over', 'Taken back'],
};
export const BOOKING_STATUS: Record<BookingStatus['tag'], Look> = {
  Scheduled: ['waiting', 'Coming up'],
  Completed: ['good', 'Done'],
  Cancelled: ['over', 'Cancelled'],
};
export const APPLICATION_STATUS: Record<ApplicationStatus['tag'], Look> = {
  Submitted: ['waiting', 'Being reviewed'],
  Accepted: ['good', 'Accepted'],
  Declined: ['over', 'Declined'],
};
