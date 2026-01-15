import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useTripContext } from "@/contexts/trip-context";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { 
  Users, 
  Plane,
  Crown,
  MoreHorizontal,
  UserPlus,
  Pencil,
  Home,
  UserMinus,
  Clock,
  Star,
} from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { TripMember, Trip, GuestArchetype, GuestRole, RsvpStatus } from "@shared/domain";

const archetypeLabels: Record<GuestArchetype, { label: string; description: string }> = {
  the_planner: { label: "Planner", description: "Wants details in advance" },
  the_golfer: { label: "Golfer", description: "Here for the golf" },
  the_socializer: { label: "Socializer", description: "Here for the hang" },
  the_competitor: { label: "Competitor", description: "Wants to win" },
  the_explorer: { label: "Explorer", description: "Interested in local experiences" },
  the_easy_going: { label: "Easy Going", description: "Whatever the group wants" }
};

const inviteFormSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  name: z.string().optional(),
  role: z.enum(["guest", "captain"]).default("guest"),
});

const editFormSchema = z.object({
  roomAssignment: z.string().optional(),
  role: z.enum(["guest", "captain", "vip"]),
  rsvpStatus: z.enum(["pending", "confirmed", "declined"]),
});

type InviteFormData = z.infer<typeof inviteFormSchema>;
type EditFormData = z.infer<typeof editFormSchema>;

function InviteMemberDialog({ 
  open, 
  onOpenChange,
  tripId,
}: { 
  open: boolean; 
  onOpenChange: (open: boolean) => void;
  tripId: string;
}) {
  const { toast } = useToast();
  
  const form = useForm<InviteFormData>({
    resolver: zodResolver(inviteFormSchema),
    defaultValues: {
      email: "",
      name: "",
      role: "guest",
    },
  });

  const inviteMutation = useMutation({
    mutationFn: async (data: InviteFormData) => {
      return apiRequest("POST", `/api/trips/${tripId}/members/invite`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", tripId, "members"] });
      toast({ title: "Invite sent", description: "Member has been invited to the trip." });
      form.reset();
      onOpenChange(false);
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to invite member.", variant: "destructive" });
    },
  });

  const onSubmit = (data: InviteFormData) => {
    inviteMutation.mutate(data);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="font-serif text-xl">Invite Member</DialogTitle>
          <DialogDescription>
            Send an invitation to join this trip.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email Address</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="email@example.com" 
                      data-testid="input-invite-email"
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name (optional)</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="Display name" 
                      data-testid="input-invite-name"
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="role"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Role</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-invite-role">
                        <SelectValue placeholder="Select role" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="guest">Guest</SelectItem>
                      <SelectItem value="captain">Captain</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button 
                type="submit" 
                disabled={inviteMutation.isPending}
                className="bg-[var(--bg-accent)] hover:bg-[var(--bg-accent)]/90 text-[var(--bg-primary)]"
                data-testid="button-send-invite"
              >
                {inviteMutation.isPending ? "Sending..." : "Send Invite"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function EditMemberDialog({ 
  member,
  open, 
  onOpenChange,
  tripId,
}: { 
  member: TripMember | null;
  open: boolean; 
  onOpenChange: (open: boolean) => void;
  tripId: string;
}) {
  const { toast } = useToast();
  
  const form = useForm<EditFormData>({
    resolver: zodResolver(editFormSchema),
    defaultValues: {
      roomAssignment: member?.roomAssignment || "",
      role: (member?.role || "guest") as "guest" | "captain" | "vip",
      rsvpStatus: (member?.rsvpStatus || "pending") as "pending" | "confirmed" | "declined",
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: EditFormData) => {
      return apiRequest("PATCH", `/api/trips/${tripId}/members/${member?.id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", tripId, "members"] });
      toast({ title: "Member updated", description: "Member details have been saved." });
      onOpenChange(false);
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update member.", variant: "destructive" });
    },
  });

  const onSubmit = (data: EditFormData) => {
    updateMutation.mutate(data);
  };

  if (!member) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="font-serif text-xl">Edit Member</DialogTitle>
          <DialogDescription>
            Update details for {member.profile.name}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="roomAssignment"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Room Assignment</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="e.g., Manor 201" 
                      data-testid="input-edit-room"
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="role"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Role</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-edit-role">
                        <SelectValue placeholder="Select role" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="guest">Guest</SelectItem>
                      <SelectItem value="captain">Captain</SelectItem>
                      <SelectItem value="vip">VIP</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="rsvpStatus"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>RSVP Status</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-edit-rsvp">
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="confirmed">Confirmed</SelectItem>
                      <SelectItem value="declined">Declined</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button 
                type="submit" 
                disabled={updateMutation.isPending}
                data-testid="button-save-member"
              >
                {updateMutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function RemoveMemberDialog({ 
  member,
  open, 
  onOpenChange,
  tripId,
}: { 
  member: TripMember | null;
  open: boolean; 
  onOpenChange: (open: boolean) => void;
  tripId: string;
}) {
  const { toast } = useToast();

  const removeMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("DELETE", `/api/trips/${tripId}/members/${member?.id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", tripId, "members"] });
      toast({ title: "Member removed", description: "Member has been removed from the trip." });
      onOpenChange(false);
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to remove member.", variant: "destructive" });
    },
  });

  if (!member) return null;

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="font-serif">Remove {member.profile.name} from this trip?</AlertDialogTitle>
          <AlertDialogDescription>
            This action cannot be undone. The member will lose access to all trip information.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel data-testid="button-cancel-remove">Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => removeMutation.mutate()}
            className="bg-destructive text-destructive-foreground"
            data-testid="button-confirm-remove"
          >
            {removeMutation.isPending ? "Removing..." : "Remove"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function RsvpBadge({ status }: { status: RsvpStatus }) {
  if (status === "confirmed") {
    return (
      <Badge 
        className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400 border-0"
        data-testid={`badge-rsvp-${status}`}
      >
        Confirmed
      </Badge>
    );
  }
  if (status === "pending") {
    return (
      <Badge 
        variant="outline"
        className="border-[var(--bg-accent)] text-[var(--bg-accent)] bg-transparent"
        data-testid={`badge-rsvp-${status}`}
      >
        Pending
      </Badge>
    );
  }
  return (
    <Badge 
      variant="secondary"
      className="bg-muted text-muted-foreground"
      data-testid={`badge-rsvp-${status}`}
    >
      Declined
    </Badge>
  );
}

function MemberCard({ 
  member,
  onEdit,
  onRemove,
  tripId,
}: { 
  member: TripMember;
  onEdit: (member: TripMember) => void;
  onRemove: (member: TripMember) => void;
  tripId: string;
}) {
  const { toast } = useToast();
  const profile = member.profile;
  const inboundFlight = member.travelItems?.find(t => t.direction === "inbound" && t.type === "flight");
  
  const roleChangeMutation = useMutation({
    mutationFn: async (newRole: GuestRole) => {
      return apiRequest("PATCH", `/api/trips/${tripId}/members/${member.id}/role`, { role: newRole });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", tripId, "members"] });
      toast({ title: "Role updated", description: "Member role has been changed." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to change role.", variant: "destructive" });
    },
  });

  const handleMakeCaptain = () => {
    roleChangeMutation.mutate("captain");
  };

  const handleRemoveCaptain = () => {
    roleChangeMutation.mutate("guest");
  };

  const avatarColors = [
    "bg-[var(--bg-primary)]",
    "bg-[var(--bg-secondary)]",
    "bg-emerald-700",
    "bg-teal-700",
    "bg-slate-700",
  ];
  const colorIndex = member.id.charCodeAt(member.id.length - 1) % avatarColors.length;
  const avatarBgColor = avatarColors[colorIndex];

  return (
    <Card 
      className="bg-white dark:bg-card border-0 shadow-sm hover:shadow-md transition-shadow duration-200"
      data-testid={`member-card-${member.id}`}
    >
      <CardContent className="p-5">
        <div className="flex flex-col items-center text-center">
          <div className="relative mb-4">
            <Avatar className={`h-20 w-20 ${avatarBgColor} text-white`}>
              {profile.avatarUrl && <AvatarImage src={profile.avatarUrl} alt={profile.name} />}
              <AvatarFallback className="text-2xl font-serif font-medium bg-inherit text-inherit">
                {profile.name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            {member.role === "captain" && (
              <div 
                className="absolute -top-1 -right-1 w-7 h-7 rounded-full bg-[var(--bg-accent)] flex items-center justify-center shadow-sm"
                data-testid={`badge-captain-${member.id}`}
              >
                <Crown className="h-4 w-4 text-[var(--bg-primary)]" />
              </div>
            )}
            {member.role === "vip" && (
              <div 
                className="absolute -top-1 -right-1 w-7 h-7 rounded-full bg-[var(--bg-accent)] flex items-center justify-center shadow-sm"
                data-testid={`badge-vip-${member.id}`}
              >
                <Star className="h-4 w-4 text-[var(--bg-primary)]" />
              </div>
            )}
          </div>

          <h3 className="font-serif text-xl font-medium text-foreground mb-1">
            {profile.name}
          </h3>

          <div className="flex items-center gap-2 mb-3">
            <RsvpBadge status={member.rsvpStatus} />
            {profile.preferences?.handicap !== undefined && profile.preferences.handicap !== null && (
              <Badge 
                variant="secondary" 
                className="text-xs font-medium"
                data-testid={`badge-handicap-${member.id}`}
              >
                {profile.preferences.handicap} HCP
              </Badge>
            )}
          </div>

          <div className="w-full space-y-2 text-sm text-muted-foreground">
            {member.roomAssignment && (
              <div className="flex items-center justify-center gap-2" data-testid={`room-${member.id}`}>
                <Home className="h-4 w-4" />
                <span>{member.roomAssignment}</span>
              </div>
            )}
            
            {inboundFlight && (
              <div className="flex items-center justify-center gap-2" data-testid={`travel-${member.id}`}>
                <Plane className="h-4 w-4" />
                <span className="truncate">
                  {inboundFlight.carrier} {inboundFlight.flightNumber}
                </span>
              </div>
            )}
            
            {inboundFlight && (
              <div className="flex items-center justify-center gap-2">
                <Clock className="h-4 w-4" />
                <span>{format(new Date(inboundFlight.arrivalTime), "MMM d, h:mm a")}</span>
              </div>
            )}
          </div>
        </div>

        <div className="absolute top-3 right-3">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button 
                variant="ghost" 
                size="icon"
                className="h-8 w-8 opacity-60 hover:opacity-100"
                data-testid={`button-member-actions-${member.id}`}
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem 
                onClick={() => onEdit(member)}
                data-testid={`menu-edit-${member.id}`}
              >
                <Pencil className="h-4 w-4 mr-2" />
                Edit Details
              </DropdownMenuItem>
              <DropdownMenuItem 
                onClick={() => onEdit(member)}
                data-testid={`menu-change-room-${member.id}`}
              >
                <Home className="h-4 w-4 mr-2" />
                Change Room
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              {member.role === "captain" ? (
                <DropdownMenuItem 
                  onClick={handleRemoveCaptain}
                  disabled={roleChangeMutation.isPending}
                  data-testid={`menu-remove-captain-${member.id}`}
                >
                  <Crown className="h-4 w-4 mr-2" />
                  Remove Captain
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem 
                  onClick={handleMakeCaptain}
                  disabled={roleChangeMutation.isPending}
                  data-testid={`menu-make-captain-${member.id}`}
                >
                  <Crown className="h-4 w-4 mr-2" />
                  Make Captain
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem 
                onClick={() => onRemove(member)}
                className="text-destructive focus:text-destructive"
                data-testid={`menu-remove-${member.id}`}
              >
                <UserMinus className="h-4 w-4 mr-2" />
                Remove from Trip
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardContent>
    </Card>
  );
}

function RosterSkeleton() {
  return (
    <div className="p-6 md:p-8">
      <div className="flex items-center justify-between mb-8">
        <div className="space-y-2">
          <Skeleton className="h-10 w-32" />
          <Skeleton className="h-5 w-48" />
        </div>
        <Skeleton className="h-10 w-36" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Skeleton className="h-56" />
        <Skeleton className="h-56" />
        <Skeleton className="h-56" />
        <Skeleton className="h-56" />
        <Skeleton className="h-56" />
        <Skeleton className="h-56" />
      </div>
    </div>
  );
}

export default function Roster() {
  const { tripId } = useTripContext();
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [removeDialogOpen, setRemoveDialogOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState<TripMember | null>(null);

  const { data: trip, isLoading: tripLoading } = useQuery<Trip>({
    queryKey: ["/api/trips", tripId],
    enabled: !!tripId,
  });

  const { data: members = [], isLoading: membersLoading } = useQuery<TripMember[]>({
    queryKey: ["/api/trips", tripId, "members"],
    enabled: !!tripId,
  });

  const handleEdit = (member: TripMember) => {
    setSelectedMember(member);
    setEditDialogOpen(true);
  };

  const handleRemove = (member: TripMember) => {
    setSelectedMember(member);
    setRemoveDialogOpen(true);
  };

  if (tripLoading || membersLoading) {
    return <RosterSkeleton />;
  }

  const confirmedCount = members.filter(m => m.rsvpStatus === "confirmed").length;

  return (
    <div className="p-6 md:p-8 bg-[var(--bg-background)] min-h-screen" data-testid="roster-container">
      <div className="flex items-start justify-between gap-4 mb-8 flex-wrap">
        <div>
          <h1 className="font-serif text-3xl md:text-4xl font-medium text-foreground tracking-tight">
            Roster
          </h1>
          <p className="text-muted-foreground mt-1">
            {members.length} {members.length === 1 ? "guest" : "guests"} 
            {confirmedCount > 0 && ` · ${confirmedCount} confirmed`}
          </p>
        </div>
        <Button 
          onClick={() => setInviteDialogOpen(true)}
          className="bg-[var(--bg-accent)] hover:bg-[var(--bg-accent)]/90 text-[var(--bg-primary)] font-medium shadow-sm"
          data-testid="button-invite-member"
        >
          <UserPlus className="h-4 w-4 mr-2" />
          Invite Member
        </Button>
      </div>

      {members.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {members.map(member => (
            <div key={member.id} className="relative">
              <MemberCard 
                member={member}
                onEdit={handleEdit}
                onRemove={handleRemove}
                tripId={tripId}
              />
            </div>
          ))}
        </div>
      ) : (
        <Card className="bg-white dark:bg-card border-0 shadow-sm">
          <CardContent className="flex flex-col items-center justify-center py-20">
            <div className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center mb-6">
              <Users className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="font-serif text-2xl font-medium text-foreground mb-2">
              No Members Yet
            </h3>
            <p className="text-muted-foreground text-center max-w-sm mb-6">
              Your roster is waiting to be filled. Invite your first member to get started.
            </p>
            <Button 
              onClick={() => setInviteDialogOpen(true)}
              className="bg-[var(--bg-accent)] hover:bg-[var(--bg-accent)]/90 text-[var(--bg-primary)] font-medium"
              data-testid="button-invite-member-empty"
            >
              <UserPlus className="h-4 w-4 mr-2" />
              Invite Member
            </Button>
          </CardContent>
        </Card>
      )}

      <InviteMemberDialog 
        open={inviteDialogOpen} 
        onOpenChange={setInviteDialogOpen}
        tripId={tripId}
      />
      
      <EditMemberDialog 
        member={selectedMember}
        open={editDialogOpen} 
        onOpenChange={(open) => {
          setEditDialogOpen(open);
          if (!open) setSelectedMember(null);
        }}
        tripId={tripId}
      />
      
      <RemoveMemberDialog 
        member={selectedMember}
        open={removeDialogOpen} 
        onOpenChange={(open) => {
          setRemoveDialogOpen(open);
          if (!open) setSelectedMember(null);
        }}
        tripId={tripId}
      />
    </div>
  );
}
