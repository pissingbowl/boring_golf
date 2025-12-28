// ============================================
// Client-side gravity compute re-exports
// All logic is in shared/gravity.ts for consistency
// ============================================

export { 
  computeGravityState,
  computeGravityWell,
  formatTimeUntil, 
  formatDisplayTime, 
  formatDisplayDate,
  getMinutesDifference,
  getTripDay,
  getTotalDays,
  getVisibilityWindow,
  hasUpcomingItems,
  getAllGravityItems,
  hasActionRequired,
} from '@shared/gravity';

export type { 
  ComputeGravityWellOptions,
  ComputeGravityStateOptions,
} from '@shared/gravity';

export type { 
  GravityWellState, 
  GravityItem, 
  VisibilityWindow,
  ItineraryBlock,
} from '@shared/domain';
