import type { GuestRole, TripMember } from "@shared/domain";

export type Permission = 
  | 'manage_groups'
  | 'assign_scorekeepers'
  | 'edit_itinerary'
  | 'manage_guests'
  | 'manage_expenses'
  | 'manage_tournaments'
  | 'view_all_scores'
  | 'enter_scores'
  | 'view_ledger'
  | 'manage_ledger'
  | 'manage_shipping'
  | 'view_tasks'
  | 'manage_tasks';

const ROLE_PERMISSIONS: Record<GuestRole, Permission[]> = {
  captain: [
    'manage_groups',
    'assign_scorekeepers',
    'edit_itinerary',
    'manage_guests',
    'manage_expenses',
    'manage_tournaments',
    'view_all_scores',
    'enter_scores',
    'view_ledger',
    'manage_ledger',
    'manage_shipping',
    'view_tasks',
    'manage_tasks',
  ],
  vip: [
    'view_all_scores',
    'enter_scores',
    'view_ledger',
    'view_tasks',
  ],
  guest: [
    'enter_scores',
    'view_ledger',
  ],
};

export function hasPermission(role: GuestRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function getPermissions(role: GuestRole): Permission[] {
  return ROLE_PERMISSIONS[role] ?? [];
}

export function canManageGroups(role: GuestRole): boolean {
  return hasPermission(role, 'manage_groups');
}

export function canAssignScorekeepers(role: GuestRole): boolean {
  return hasPermission(role, 'assign_scorekeepers');
}

export function canManageTournaments(role: GuestRole): boolean {
  return hasPermission(role, 'manage_tournaments');
}

export function canEditItinerary(role: GuestRole): boolean {
  return hasPermission(role, 'edit_itinerary');
}

export function canManageGuests(role: GuestRole): boolean {
  return hasPermission(role, 'manage_guests');
}

export function canManageLedger(role: GuestRole): boolean {
  return hasPermission(role, 'manage_ledger');
}

export function canManageShipping(role: GuestRole): boolean {
  return hasPermission(role, 'manage_shipping');
}

export function canManageTasks(role: GuestRole): boolean {
  return hasPermission(role, 'manage_tasks');
}

export function isAdmin(role: GuestRole): boolean {
  return role === 'captain';
}

export function getUserRoleForTrip(
  userId: string | undefined, 
  userEmail: string | undefined,
  members: TripMember[]
): GuestRole {
  if (!userId && !userEmail) return 'guest';
  const member = members.find(m => 
    m.userId === userId || 
    m.profile?.email === userEmail
  );
  return member?.role ?? 'guest';
}
