import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { 
  Users, 
  Plus, 
  Mail,
  Phone,
  Copy,
  Check,
  UserPlus,
  Edit2,
  MessageSquare,
  PhoneCall,
  MoreHorizontal,
  Shirt,
  UtensilsCrossed,
  BedDouble,
  Flag
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import type { Guest, InsertGuest } from "@shared/schema";

interface GuestManagementProps {
  tripId: string;
  guests: Guest[];
  inviteCode: string;
  onAddGuest: (guest: InsertGuest) => void;
  onUpdateGuest: (id: string, updates: Partial<Guest>) => void;
}

interface GuestFormData {
  name: string;
  email: string;
  phone: string;
  role: string;
  dietary: string;
  handicap: string;
}

function GuestForm({
  initialData,
  onSubmit,
  onCancel
}: {
  initialData?: Partial<GuestFormData>;
  onSubmit: (data: GuestFormData) => void;
  onCancel: () => void;
}) {
  const [formData, setFormData] = useState<GuestFormData>({
    name: initialData?.name || "",
    email: initialData?.email || "",
    phone: initialData?.phone || "",
    role: initialData?.role || "guest",
    dietary: initialData?.dietary || "",
    handicap: initialData?.handicap || ""
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="name">Name</Label>
        <Input
          id="name"
          value={formData.name}
          onChange={(e) => setFormData(d => ({ ...d, name: e.target.value }))}
          placeholder="Full name"
          required
          data-testid="input-guest-name"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            value={formData.email}
            onChange={(e) => setFormData(d => ({ ...d, email: e.target.value }))}
            placeholder="email@example.com"
            data-testid="input-guest-email"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="phone">Phone</Label>
          <Input
            id="phone"
            type="tel"
            value={formData.phone}
            onChange={(e) => setFormData(d => ({ ...d, phone: e.target.value }))}
            placeholder="(555) 123-4567"
            data-testid="input-guest-phone"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="role">Role</Label>
          <Select value={formData.role} onValueChange={(v) => setFormData(d => ({ ...d, role: v }))}>
            <SelectTrigger data-testid="select-guest-role">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="guest">Guest</SelectItem>
              <SelectItem value="captain">Captain</SelectItem>
              <SelectItem value="vip">VIP</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="handicap">Handicap</Label>
          <Input
            id="handicap"
            type="number"
            value={formData.handicap}
            onChange={(e) => setFormData(d => ({ ...d, handicap: e.target.value }))}
            placeholder="e.g., 12"
            min={0}
            max={54}
            data-testid="input-guest-handicap"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="dietary">Dietary Restrictions</Label>
        <Input
          id="dietary"
          value={formData.dietary}
          onChange={(e) => setFormData(d => ({ ...d, dietary: e.target.value }))}
          placeholder="e.g., Vegetarian, Gluten-free"
          data-testid="input-guest-dietary"
        />
      </div>

      <div className="flex justify-end gap-3 pt-4">
        <Button type="button" variant="ghost" onClick={onCancel} data-testid="button-cancel-guest">
          Cancel
        </Button>
        <Button type="submit" data-testid="button-save-guest">
          Save Guest
        </Button>
      </div>
    </form>
  );
}

function InviteLinkCard({ inviteCode }: { inviteCode: string }) {
  const [copied, setCopied] = useState(false);
  const inviteUrl = `${window.location.origin}/join/${inviteCode}`;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Card className="bg-primary/5 border-primary/20">
      <CardContent className="py-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium mb-1">Invite Link</p>
            <p className="text-xs text-muted-foreground truncate">{inviteUrl}</p>
          </div>
          <Button 
            variant="secondary" 
            size="sm"
            onClick={handleCopy}
            data-testid="button-copy-invite"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 mr-1" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3 w-3 mr-1" />
                Copy
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function GuestCard({
  guest,
  onEdit
}: {
  guest: Guest;
  onEdit: () => void;
}) {
  return (
    <Card data-testid={`guest-card-${guest.id}`}>
      <CardContent className="py-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center text-lg font-medium">
              {guest.name.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="font-medium">{guest.name}</h4>
                {guest.role === "captain" && (
                  <Badge variant="secondary" className="text-xs">Captain</Badge>
                )}
                {guest.role === "vip" && (
                  <Badge className="text-xs">VIP</Badge>
                )}
                <Badge 
                  variant={guest.rsvpStatus === "confirmed" ? "default" : guest.rsvpStatus === "declined" ? "destructive" : "secondary"}
                  className="capitalize text-xs"
                >
                  {guest.rsvpStatus}
                </Badge>
              </div>
              <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1 flex-wrap">
                {guest.email && (
                  <span className="flex items-center gap-1">
                    <Mail className="h-3 w-3" />
                    {guest.email}
                  </span>
                )}
                {guest.phone && (
                  <span className="flex items-center gap-1">
                    <Phone className="h-3 w-3" />
                    {guest.phone}
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {guest.phone && (
              <>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  asChild
                  data-testid={`button-call-${guest.id}`}
                >
                  <a href={`tel:${guest.phone}`}>
                    <PhoneCall className="h-4 w-4" />
                  </a>
                </Button>
                <Button 
                  variant="ghost" 
                  size="icon"
                  asChild
                  data-testid={`button-text-${guest.id}`}
                >
                  <a href={`sms:${guest.phone}`}>
                    <MessageSquare className="h-4 w-4" />
                  </a>
                </Button>
              </>
            )}
            {guest.email && (
              <Button 
                variant="ghost" 
                size="icon"
                asChild
                data-testid={`button-email-${guest.id}`}
              >
                <a href={`mailto:${guest.email}`}>
                  <Mail className="h-4 w-4" />
                </a>
              </Button>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" data-testid={`button-more-${guest.id}`}>
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuLabel>Details</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="flex justify-between">
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <Flag className="h-3 w-3" />
                    Handicap
                  </span>
                  <span className="font-medium">{guest.handicap ?? "-"}</span>
                </DropdownMenuItem>
                <DropdownMenuItem className="flex justify-between">
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <Shirt className="h-3 w-3" />
                    T-Shirt
                  </span>
                  <span className="font-medium">{guest.tshirtSize || "-"}</span>
                </DropdownMenuItem>
                <DropdownMenuItem className="flex justify-between">
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <UtensilsCrossed className="h-3 w-3" />
                    Dietary
                  </span>
                  <span className="font-medium truncate max-w-[80px]">{guest.dietary || "-"}</span>
                </DropdownMenuItem>
                <DropdownMenuItem className="flex justify-between">
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <BedDouble className="h-3 w-3" />
                    Room
                  </span>
                  <span className="font-medium">{guest.roomAssignment || "-"}</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={onEdit} data-testid={`dropdown-edit-guest-${guest.id}`}>
                  <Edit2 className="h-3 w-3 mr-2" />
                  Edit Guest
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function GuestManagement({
  tripId,
  guests,
  inviteCode,
  onAddGuest,
  onUpdateGuest
}: GuestManagementProps) {
  const [isAddingGuest, setIsAddingGuest] = useState(false);
  const [editingGuest, setEditingGuest] = useState<Guest | null>(null);

  const handleAddGuest = (data: GuestFormData) => {
    onAddGuest({
      tripId,
      name: data.name,
      email: data.email || null,
      phone: data.phone || null,
      role: data.role as any,
      dietary: data.dietary || null,
      handicap: data.handicap ? parseInt(data.handicap) : null,
      rsvpStatus: "pending",
      tshirtSize: null,
      hatSize: null,
      ghin: null,
      arrivalDate: null,
      departureDate: null,
      roomAssignment: null,
      emergencyContact: null,
      teamId: null
    });
    setIsAddingGuest(false);
  };

  const handleUpdateGuest = (data: GuestFormData) => {
    if (!editingGuest) return;
    onUpdateGuest(editingGuest.id, {
      name: data.name,
      email: data.email || null,
      phone: data.phone || null,
      role: data.role as any,
      dietary: data.dietary || null,
      handicap: data.handicap ? parseInt(data.handicap) : null
    });
    setEditingGuest(null);
  };

  const confirmedCount = guests.filter(g => g.rsvpStatus === "confirmed").length;
  const pendingCount = guests.filter(g => g.rsvpStatus === "pending").length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">Guest Roster</h2>
          <p className="text-sm text-muted-foreground">
            {confirmedCount} confirmed, {pendingCount} pending
          </p>
        </div>
        <Dialog open={isAddingGuest} onOpenChange={setIsAddingGuest}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-guest">
              <UserPlus className="h-4 w-4 mr-2" />
              Add Guest
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Guest</DialogTitle>
            </DialogHeader>
            <GuestForm
              onSubmit={handleAddGuest}
              onCancel={() => setIsAddingGuest(false)}
            />
          </DialogContent>
        </Dialog>
      </div>

      <InviteLinkCard inviteCode={inviteCode} />

      <div className="space-y-3">
        {guests.map(guest => (
          <GuestCard
            key={guest.id}
            guest={guest}
            onEdit={() => setEditingGuest(guest)}
          />
        ))}
      </div>

      {guests.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Users className="h-12 w-12 text-muted-foreground/50 mb-3" />
            <h3 className="font-medium mb-1">No guests yet</h3>
            <p className="text-sm text-muted-foreground text-center mb-4">
              Add guests manually or share the invite link
            </p>
            <Button onClick={() => setIsAddingGuest(true)} data-testid="button-add-first-guest">
              <UserPlus className="h-4 w-4 mr-2" />
              Add Guest
            </Button>
          </CardContent>
        </Card>
      )}

      <Dialog open={!!editingGuest} onOpenChange={(open) => !open && setEditingGuest(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Guest</DialogTitle>
          </DialogHeader>
          {editingGuest && (
            <GuestForm
              initialData={{
                name: editingGuest.name,
                email: editingGuest.email || "",
                phone: editingGuest.phone || "",
                role: editingGuest.role || "guest",
                dietary: editingGuest.dietary || "",
                handicap: editingGuest.handicap?.toString() || ""
              }}
              onSubmit={handleUpdateGuest}
              onCancel={() => setEditingGuest(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
