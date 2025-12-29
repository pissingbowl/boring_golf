import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { User } from "@shared/models/auth";

// DEV MODE: Set to true to bypass auth and use mock user
const DEV_BYPASS_AUTH = true;

const MOCK_USER: User = {
  id: "dev-user-001",
  email: "dev@boringgolf.com",
  firstName: "Dev",
  lastName: "User",
  profileImageUrl: null,
  phone: null,
  dietary: null,
  tshirtSize: "L",
  hatSize: null,
  handicap: "12",
  ghin: null,
  homeAirport: "ATL",
  shippingStreet: null,
  shippingCity: null,
  shippingState: null,
  shippingZip: null,
  shippingCountry: "USA",
  profileComplete: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};

async function fetchUser(): Promise<User | null> {
  if (DEV_BYPASS_AUTH) {
    return MOCK_USER;
  }

  const response = await fetch("/api/auth/user", {
    credentials: "include",
  });

  if (response.status === 401) {
    return null;
  }

  if (!response.ok) {
    throw new Error(`${response.status}: ${response.statusText}`);
  }

  return response.json();
}

async function logout(): Promise<void> {
  if (DEV_BYPASS_AUTH) {
    window.location.href = "/";
    return;
  }
  window.location.href = "/api/logout";
}

export function useAuth() {
  const queryClient = useQueryClient();
  const { data: user, isLoading } = useQuery<User | null>({
    queryKey: ["/api/auth/user"],
    queryFn: fetchUser,
    retry: false,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  const logoutMutation = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      queryClient.setQueryData(["/api/auth/user"], null);
    },
  });

  return {
    user: DEV_BYPASS_AUTH ? MOCK_USER : user,
    isLoading: DEV_BYPASS_AUTH ? false : isLoading,
    isAuthenticated: DEV_BYPASS_AUTH ? true : !!user,
    logout: logoutMutation.mutate,
    isLoggingOut: logoutMutation.isPending,
  };
}
