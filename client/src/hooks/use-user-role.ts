import { useQuery } from "@tanstack/react-query";
import { useAuth } from "./use-auth";
import type { TripMember, GuestRole } from "@shared/domain";
import { getUserRoleForTrip, hasPermission, type Permission } from "@/lib/permissions";

interface UseUserRoleResult {
  role: GuestRole;
  isLoading: boolean;
  isCaptain: boolean;
  isVip: boolean;
  isGuest: boolean;
  hasPermission: (permission: Permission) => boolean;
}

export function useUserRole(tripId: string | undefined): UseUserRoleResult {
  const { user, isLoading: authLoading } = useAuth();
  
  const { data: members = [], isLoading: membersLoading } = useQuery<TripMember[]>({
    queryKey: ["/api/trips", tripId, "members"],
    enabled: !!tripId && !!user,
  });

  const role = getUserRoleForTrip(user?.id, user?.email ?? undefined, members);
  const isLoading = authLoading || membersLoading;

  return {
    role,
    isLoading,
    isCaptain: role === 'captain',
    isVip: role === 'vip',
    isGuest: role === 'guest',
    hasPermission: (permission: Permission) => hasPermission(role, permission),
  };
}

export function useActiveTripRole(): UseUserRoleResult {
  const activeTripId = "trip-001";
  return useUserRole(activeTripId);
}
