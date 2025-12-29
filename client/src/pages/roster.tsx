import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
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
  Mail,
  Phone,
  Plane,
  Briefcase,
  Crown,
  MoreHorizontal,
  UserPlus,
  Pencil,
  Home,
  UserMinus,
} from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { TripMember, Trip, GuestArchetype, GuestRole, RsvpStatus } from "@shared/domain";

const TRIP_ID = "trip-001";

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

function ArchetypeBadge({ archetype }: { archetype?: GuestArchetype }) {
  if (!archetype) return null;
  
  const config = archetypeLabels[archetype];
  return (
    <Badge variant="secondary" className="text-xs" data-testid={`badge-archetype-${archetype}`}>
      {config.label}
    </Badge>
  );
}

function InviteMemberDialog({ 
  open, 
  onOpenChange 
}: { 
  open: boolean; 
  onOpenChange: (open: boolean) => void;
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
      return apiRequest("POST", `/api/trips/${TRIP_ID}/members/invite`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", TRIP_ID, "members"] });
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
          <DialogTitle>Invite Member</DialogTitle>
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
  onOpenChange 
}: { 
  member: TripMember | null;
  open: boolean; 
  onOpenChange: (open: boolean) => void;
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
      return apiRequest("PATCH", `/api/trips/${TRIP_ID}/members/${member?.id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", TRIP_ID, "members"] });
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
          <DialogTitle>Edit Member</DialogTitle>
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
  onOpenChange 
}: { 
  member: TripMember | null;
  open: boolean; 
  onOpenChange: (open: boolean) => void;
}) {
  const { toast } = useToast();

  const removeMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("DELETE", `/api/trips/${TRIP_ID}/members/${member?.id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", TRIP_ID, "members"] });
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
          <AlertDialogTitle>Remove {member.profile.name} from this trip?</AlertDialogTitle>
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

function MemberCard({ 
  member,
  onEdit,
  onRemove,
}: { 
  member: TripMember;
  onEdit: (member: TripMember) => void;
  onRemove: (member: TripMember) => void;
}) {
  const { toast } = useToast();
  const profile = member.profile;
  const hasTravel = member.travelItems && member.travelItems.length > 0;
  const hasBags = member.bags && member.bags.length > 0;
  const inboundFlight = member.travelItems?.find(t => t.direction === "inbound" && t.type === "flight");
  
  const roleChangeMutation = useMutation({
    mutationFn: async (newRole: GuestRole) => {
      return apiRequest("PATCH", `/api/trips/${TRIP_ID}/members/${member.id}/role`, { role: newRole });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", TRIP_ID, "members"] });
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

  return (
    <Card data-testid={`member-card-${member.id}`}>
      <CardContent className="py-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <Avatar className="h-12 w-12">
              {profile.avatarUrl && <AvatarImage src={profile.avatarUrl} alt={profile.name} />}
              <AvatarFallback className="text-lg font-medium">
                {profile.name.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="font-medium">{profile.name}</h4>
                {member.role === "captain" && (
                  <Badge className="text-xs bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400">
                    <Crown className="h-3 w-3 mr-1" />
                    Captain
                  </Badge>
                )}
                {member.role === "vip" && (
                  <Badge className="text-xs">VIP</Badge>
                )}
                <ArchetypeBadge archetype={profile.archetype} />
              </div>
              <div className="flex items-center gap-3 text-sm text-muted-foreground flex-wrap">
                {profile.email && (
                  <span className="flex items-center gap-1">
                    <Mail className="h-3 w-3" />
                    {profile.email}
                  </span>
                )}
                {profile.phone && (
                  <span className="flex items-center gap-1">
                    <Phone className="h-3 w-3" />
                    {profile.phone}
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge 
              variant={member.rsvpStatus === "confirmed" ? "default" : member.rsvpStatus === "declined" ? "destructive" : "secondary"}
              className="capitalize"
              data-testid={`badge-rsvp-${member.id}`}
            >
              {member.rsvpStatus}
            </Badge>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="icon"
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
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4 text-sm">
          <div>
            <p className="text-muted-foreground text-xs">Handicap</p>
            <p className="font-medium">{profile.preferences?.handicap ?? "-"}</p>
          </div>
          <div>
            <p className="text-muted-foreground text-xs">T-Shirt</p>
            <p className="font-medium">{profile.preferences?.tshirtSize || "-"}</p>
          </div>
          <div>
            <p className="text-muted-foreground text-xs">Dietary</p>
            <p className="font-medium truncate">{profile.preferences?.dietaryRestrictions || "-"}</p>
          </div>
          <div>
            <p className="text-muted-foreground text-xs">Room</p>
            <p className="font-medium">{member.roomAssignment || "-"}</p>
          </div>
        </div>

        {(hasTravel || hasBags) && (
          <div className="mt-4 pt-4 border-t space-y-2">
            {inboundFlight && (
              <div className="flex items-center gap-2 text-sm" data-testid={`travel-${member.id}`}>
                <Plane className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Arriving:</span>
                <span className="font-medium">
                  {inboundFlight.carrier} {inboundFlight.flightNumber} - {format(new Date(inboundFlight.arrivalTime), "MMM d, h:mm a")}
                </span>
                {inboundFlight.needsPickup && (
                  <Badge variant="secondary" className="text-xs">Needs pickup</Badge>
                )}
              </div>
            )}
            {hasBags && (
              <div className="flex items-center gap-2 text-sm" data-testid={`bags-${member.id}`}>
                <Briefcase className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Bags:</span>
                {member.bags?.map(bag => (
                  <Badge key={bag.id} variant="secondary" className="text-xs capitalize">
                    {bag.type} - {bag.status.replace("_", " ")}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function RosterSkeleton() {
  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-64" />
        </div>
      </div>
      <div className="space-y-4">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    </div>
  );
}

export default function Roster() {
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [removeDialogOpen, setRemoveDialogOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState<TripMember | null>(null);

  const { data: trip, isLoading: tripLoading } = useQuery<Trip>({
    queryKey: ["/api/trips", TRIP_ID]
  });

  const { data: members = [], isLoading: membersLoading } = useQuery<TripMember[]>({
    queryKey: ["/api/trips", TRIP_ID, "members"]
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
  const pendingCount = members.filter(m => m.rsvpStatus === "pending").length;
  const captains = members.filter(m => m.role === "captain");

  return (
    <div className="p-6" data-testid="roster-container">
      <div className="flex items-center justify-between gap-4 mb-6 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Roster</h1>
          <p className="text-muted-foreground">
            {trip?.name} - {confirmedCount} confirmed, {pendingCount} pending
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="secondary" data-testid="stat-total">
            <Users className="h-3 w-3 mr-1" />
            {members.length} total
          </Badge>
          <Button 
            onClick={() => setInviteDialogOpen(true)}
            data-testid="button-invite-member"
          >
            <UserPlus className="h-4 w-4 mr-2" />
            Invite Member
          </Button>
        </div>
      </div>

      {members.length > 0 ? (
        <div className="space-y-4">
          {captains.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Trip Captains</h2>
              {captains.map(member => (
                <MemberCard 
                  key={member.id} 
                  member={member}
                  onEdit={handleEdit}
                  onRemove={handleRemove}
                />
              ))}
            </div>
          )}
          
          <div className="space-y-3">
            <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">All Members</h2>
            {members.filter(m => m.role !== "captain").map(member => (
              <MemberCard 
                key={member.id} 
                member={member}
                onEdit={handleEdit}
                onRemove={handleRemove}
              />
            ))}
          </div>
        </div>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Users className="h-12 w-12 text-muted-foreground/50 mb-4" />
            <h3 className="font-medium mb-1">No members yet</h3>
            <p className="text-sm text-muted-foreground mb-4">This trip has no confirmed members</p>
            <Button 
              onClick={() => setInviteDialogOpen(true)}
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
      />
      
      <EditMemberDialog 
        member={selectedMember}
        open={editDialogOpen} 
        onOpenChange={(open) => {
          setEditDialogOpen(open);
          if (!open) setSelectedMember(null);
        }} 
      />
      
      <RemoveMemberDialog 
        member={selectedMember}
        open={removeDialogOpen} 
        onOpenChange={(open) => {
          setRemoveDialogOpen(open);
          if (!open) setSelectedMember(null);
        }} 
      />
    </div>
  );
}
