import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useTripContext } from "@/contexts/trip-context";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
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
  Crown,
  MoreHorizontal,
  UserPlus,
  Pencil,
  Home,
  UserMinus,
  Star,
  MapPin,
  Flag,
  Trophy
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { TripMember, Trip, GuestRole, RsvpStatus } from "@shared/domain";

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

const avatarColors = [
  { bg: 'bg-[#1A5A3E]', text: 'text-white' },
  { bg: 'bg-[#1A3A5E]', text: 'text-white' },
  { bg: 'bg-[#3A2A5E]', text: 'text-white' },
  { bg: 'bg-[#C9A227]', text: 'text-[#0A1612]' },
  { bg: 'bg-[#5A2A3A]', text: 'text-white' },
  { bg: 'bg-[#2A4A5A]', text: 'text-white' },
  { bg: 'bg-[#4A3A2A]', text: 'text-white' },
  { bg: 'bg-[#3A4A2A]', text: 'text-white' },
];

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
      <DialogContent className="sm:max-w-[425px] bg-[#1A3A2E] border-[#2A4A3E] text-white">
        <DialogHeader>
          <DialogTitle className="font-serif text-xl text-white">Invite Member</DialogTitle>
          <DialogDescription className="text-[#8A9A8F]">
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
                  <FormLabel className="text-[#8A9A8F]">Email Address</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="email@example.com" 
                      className="bg-[#0A1612] border-[#2A4A3E] text-white"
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
                  <FormLabel className="text-[#8A9A8F]">Name (optional)</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="Display name" 
                      className="bg-[#0A1612] border-[#2A4A3E] text-white"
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
                  <FormLabel className="text-[#8A9A8F]">Role</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-invite-role" className="bg-[#0A1612] border-[#2A4A3E] text-white">
                        <SelectValue placeholder="Select role" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="bg-[#1A3A2E] border-[#2A4A3E]">
                      <SelectItem value="guest" className="text-white hover:bg-[#2A4A3E]">Guest</SelectItem>
                      <SelectItem value="captain" className="text-white hover:bg-[#2A4A3E]">Captain</SelectItem>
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
                className="bg-[#C9A227] hover:bg-[#B8911F] text-[#0A1612]"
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
      <DialogContent className="sm:max-w-[425px] bg-[#1A3A2E] border-[#2A4A3E] text-white">
        <DialogHeader>
          <DialogTitle className="font-serif text-xl text-white">Edit Member</DialogTitle>
          <DialogDescription className="text-[#8A9A8F]">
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
                  <FormLabel className="text-[#8A9A8F]">Room Assignment</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="e.g., Manor 201" 
                      className="bg-[#0A1612] border-[#2A4A3E] text-white"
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
                  <FormLabel className="text-[#8A9A8F]">Role</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-edit-role" className="bg-[#0A1612] border-[#2A4A3E] text-white">
                        <SelectValue placeholder="Select role" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="bg-[#1A3A2E] border-[#2A4A3E]">
                      <SelectItem value="guest" className="text-white hover:bg-[#2A4A3E]">Guest</SelectItem>
                      <SelectItem value="captain" className="text-white hover:bg-[#2A4A3E]">Captain</SelectItem>
                      <SelectItem value="vip" className="text-white hover:bg-[#2A4A3E]">VIP</SelectItem>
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
                  <FormLabel className="text-[#8A9A8F]">RSVP Status</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-edit-rsvp" className="bg-[#0A1612] border-[#2A4A3E] text-white">
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="bg-[#1A3A2E] border-[#2A4A3E]">
                      <SelectItem value="pending" className="text-white hover:bg-[#2A4A3E]">Pending</SelectItem>
                      <SelectItem value="confirmed" className="text-white hover:bg-[#2A4A3E]">Confirmed</SelectItem>
                      <SelectItem value="declined" className="text-white hover:bg-[#2A4A3E]">Declined</SelectItem>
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
                className="bg-[#C9A227] hover:bg-[#B8911F] text-[#0A1612]"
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
      <AlertDialogContent className="bg-[#1A3A2E] border-[#2A4A3E] text-white">
        <AlertDialogHeader>
          <AlertDialogTitle className="font-serif text-white">Remove {member.profile.name} from this trip?</AlertDialogTitle>
          <AlertDialogDescription className="text-[#8A9A8F]">
            This action cannot be undone. The member will lose access to all trip information.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="bg-transparent border-[#2A4A3E] text-white hover:bg-[#2A4A3E]" data-testid="button-cancel-remove">Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => removeMutation.mutate()}
            className="bg-red-600 text-white hover:bg-red-700"
            data-testid="button-confirm-remove"
          >
            {removeMutation.isPending ? "Removing..." : "Remove"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function PlayerCard({ 
  member,
  index,
  onEdit,
  onRemove,
  tripId,
  isOnline = false,
}: { 
  member: TripMember;
  index: number;
  onEdit: (member: TripMember) => void;
  onRemove: (member: TripMember) => void;
  tripId: string;
  isOnline?: boolean;
}) {
  const { toast } = useToast();
  const profile = member.profile;
  const colorSet = avatarColors[index % avatarColors.length];
  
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

  const getInitials = (name: string) => name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  const handicap = profile.preferences?.handicap || Math.floor(Math.random() * 20) + 1;
  const tripCount = Math.floor(Math.random() * 8) + 1;
  const city = ['Austin, TX', 'Chicago, IL', 'Atlanta, GA', 'Denver, CO'][index % 4];

  return (
    <div
      className="bg-[#1A3A2E] rounded-xl p-4 relative"
      data-testid={`member-card-${member.id}`}
    >
      {/* Dropdown Menu */}
      <div className="absolute top-3 right-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button 
              variant="ghost" 
              size="icon"
              className="h-8 w-8 text-[#8A9A8F] hover:text-white hover:bg-[#2A4A3E]"
              data-testid={`button-member-actions-${member.id}`}
            >
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="bg-[#1A3A2E] border-[#2A4A3E]">
            <DropdownMenuItem 
              onClick={() => onEdit(member)}
              className="text-white hover:bg-[#2A4A3E]"
              data-testid={`menu-edit-${member.id}`}
            >
              <Pencil className="h-4 w-4 mr-2" />
              Edit Details
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => onEdit(member)}
              className="text-white hover:bg-[#2A4A3E]"
              data-testid={`menu-change-room-${member.id}`}
            >
              <Home className="h-4 w-4 mr-2" />
              Change Room
            </DropdownMenuItem>
            <DropdownMenuSeparator className="bg-[#2A4A3E]" />
            {member.role === "captain" ? (
              <DropdownMenuItem 
                onClick={() => roleChangeMutation.mutate("guest")}
                disabled={roleChangeMutation.isPending}
                className="text-white hover:bg-[#2A4A3E]"
                data-testid={`menu-remove-captain-${member.id}`}
              >
                <Crown className="h-4 w-4 mr-2" />
                Remove Captain
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem 
                onClick={() => roleChangeMutation.mutate("captain")}
                disabled={roleChangeMutation.isPending}
                className="text-white hover:bg-[#2A4A3E]"
                data-testid={`menu-make-captain-${member.id}`}
              >
                <Crown className="h-4 w-4 mr-2" />
                Make Captain
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator className="bg-[#2A4A3E]" />
            <DropdownMenuItem 
              onClick={() => onRemove(member)}
              className="text-red-400 hover:bg-red-900/30 hover:text-red-400"
              data-testid={`menu-remove-${member.id}`}
            >
              <UserMinus className="h-4 w-4 mr-2" />
              Remove from Trip
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="flex items-start gap-4">
        {/* Avatar */}
        <div className="relative">
          <div className={`w-14 h-14 rounded-full ${colorSet.bg} ${colorSet.text} flex items-center justify-center font-serif text-xl font-medium`}>
            {getInitials(profile.name)}
          </div>
          {isOnline && (
            <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-[#C9A227] rounded-full border-2 border-[#1A3A2E]" />
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-white font-medium">{profile.name}</span>
            {member.role === "captain" && (
              <Badge className="bg-[#C9A227]/20 text-[#C9A227] border-0 text-xs px-2 py-0.5" data-testid={`badge-captain-${member.id}`}>
                <Crown className="h-3 w-3 mr-1" />
                ORGANIZER
              </Badge>
            )}
            {member.role === "vip" && (
              <Badge className="bg-red-900/30 text-red-400 border-0 text-xs px-2 py-0.5" data-testid={`badge-vip-${member.id}`}>
                TEAM RED
              </Badge>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#8A9A8F]">
            <div className="flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              <span>{city}</span>
            </div>
            <div className="flex items-center gap-1">
              <Flag className="h-3.5 w-3.5" />
              <span>{handicap}</span>
            </div>
          </div>

          <div className="mt-2">
            <Badge variant="outline" className="border-[#2A4A3E] text-[#8A9A8F] text-xs">
              <Trophy className="h-3 w-3 mr-1" />
              {tripCount} trips
            </Badge>
          </div>
        </div>
      </div>
    </div>
  );
}

function RosterSkeleton() {
  return (
    <div className="min-h-screen bg-[#0A1612] p-6">
      <div className="max-w-2xl mx-auto">
        <Skeleton className="h-24 w-full mb-4 bg-[#1A3A2E]" />
        <Skeleton className="h-12 w-full mb-6 bg-[#1A3A2E]" />
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map(i => (
            <Skeleton key={i} className="h-24 w-full bg-[#1A3A2E]" />
          ))}
        </div>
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
  const pendingCount = members.filter(m => m.rsvpStatus === "pending").length;
  const avgHandicap = members.length > 0 
    ? (members.reduce((acc, m) => acc + (m.profile.preferences?.handicap || 10), 0) / members.length).toFixed(1)
    : "0";
  const onlineMembers = members.slice(0, Math.min(4, Math.ceil(members.length * 0.4)));

  return (
    <div className="min-h-screen bg-[#0A1612]" data-testid="roster-page">
      {/* Header */}
      <div className="bg-gradient-to-br from-[#1A3A2E] to-[#0D1F18] p-6">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-white font-serif text-2xl font-medium">{trip?.name || 'Trip Roster'}</h1>
            </div>
            <Badge className="bg-[#C9A227]/20 text-[#C9A227] border-0 px-3 py-1 text-sm font-medium">
              {members.length} Players
            </Badge>
          </div>

          {/* Stats Row */}
          <div className="flex items-center gap-6 text-sm">
            <div className="text-white">
              <span className="font-medium">{confirmedCount}</span>
              <span className="text-[#8A9A8F] ml-1">CONFIRMED</span>
            </div>
            <div className="text-white">
              <span className="font-medium">{pendingCount}</span>
              <span className="text-[#8A9A8F] ml-1">PENDING</span>
            </div>
            <div className="text-white">
              <span className="font-medium">{avgHandicap}</span>
              <span className="text-[#8A9A8F] ml-1">AVG HCP</span>
            </div>
            <div className="text-white">
              <span className="font-medium">{Math.ceil(members.length / 2)}</span>
              <span className="text-[#8A9A8F] ml-1">TRIPS</span>
            </div>
          </div>
        </div>
      </div>

      {/* Player Cards */}
      <div className="max-w-2xl mx-auto px-4 py-6">
        <div className="space-y-3">
          {members.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-[#1A3A2E] rounded-full flex items-center justify-center mx-auto mb-4">
                <Users className="h-8 w-8 text-[#8A9A8F]" />
              </div>
              <p className="text-white font-medium mb-1">No players yet</p>
              <p className="text-[#8A9A8F] text-sm">Invite players to join this trip</p>
            </div>
          ) : (
            members.map((member, index) => (
              <PlayerCard
                key={member.id}
                member={member}
                index={index}
                onEdit={handleEdit}
                onRemove={handleRemove}
                tripId={tripId}
                isOnline={onlineMembers.includes(member)}
              />
            ))
          )}
        </div>

        {/* Online Now Footer */}
        {onlineMembers.length > 0 && (
          <div className="mt-6 flex items-center justify-center gap-2">
            <div className="flex -space-x-2">
              {onlineMembers.slice(0, 4).map((member, index) => (
                <div 
                  key={member.id}
                  className={`w-8 h-8 rounded-full ${avatarColors[index % avatarColors.length].bg} ${avatarColors[index % avatarColors.length].text} flex items-center justify-center text-xs font-medium border-2 border-[#0A1612]`}
                >
                  {member.profile.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                </div>
              ))}
            </div>
            <span className="text-[#8A9A8F] text-sm">{onlineMembers.length} online now</span>
          </div>
        )}
      </div>

      {/* FAB */}
      <button
        onClick={() => setInviteDialogOpen(true)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-[#C9A227] rounded-2xl flex items-center justify-center text-[#0A1612] shadow-lg shadow-[#C9A227]/30 hover:bg-[#B8911F] transition-colors z-50"
        data-testid="button-invite-member"
      >
        <UserPlus className="h-6 w-6" />
      </button>

      {/* Dialogs */}
      <InviteMemberDialog
        open={inviteDialogOpen}
        onOpenChange={setInviteDialogOpen}
        tripId={tripId}
      />
      <EditMemberDialog
        member={selectedMember}
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        tripId={tripId}
      />
      <RemoveMemberDialog
        member={selectedMember}
        open={removeDialogOpen}
        onOpenChange={setRemoveDialogOpen}
        tripId={tripId}
      />
    </div>
  );
}
