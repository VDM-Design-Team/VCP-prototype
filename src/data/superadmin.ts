import type { SuperAdminMetricsData } from "@vdm-design-team/vcp-design-system";
import { TODAY } from "./gantt";

/* The super admin's dashboard figures (Figma's SuperAdmin Dashboard, the DS SuperAdminMetrics). The prototype's sample
   AVs don't carry the dates these are worked out from (submitted, accepted, reviewed), so they're sample figures, the
   DS story's: this month has them, any other month is Figma's Empty State. The same for every domain. */
const SAMPLE: SuperAdminMetricsData = {
  valuesCreated: 25,
  valuesCompleted: 31,
  overdueRate: 26,
  activeUsers: 12,
  totalUsers: 15,
  avgPendingDays: 9.2,
  avgReviewDays: 6.5,
  acceptanceRate: 95,
  valuesRejected: 3,
};

/* Figma's Empty State: counts are a real 0, rates and averages have nothing to be worked out from. */
const EMPTY: SuperAdminMetricsData = {
  valuesCreated: 0,
  valuesCompleted: 0,
  overdueRate: null,
  activeUsers: 0,
  totalUsers: 0,
  avgPendingDays: null,
  avgReviewDays: null,
  acceptanceRate: null,
  valuesRejected: 0,
};

/** The first of this month, ISO: the month the dashboard opens on. */
export const THIS_MONTH = `${TODAY.slice(0, 7)}-01`;

/** The figures for a month (any ISO date in it). */
export const superAdminMetrics = (month: string): SuperAdminMetricsData => (month.slice(0, 7) === THIS_MONTH.slice(0, 7) ? SAMPLE : EMPTY);
