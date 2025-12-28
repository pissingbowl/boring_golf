import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { 
  MapPin, 
  Calendar,
  DollarSign,
  X
} from "lucide-react";
import type { InsertTrip } from "@shared/schema";

interface CreateTripFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (trip: InsertTrip) => void;
}

interface TripFormData {
  name: string;
  theme: string;
  location: string;
  startDate: string;
  endDate: string;
  tier: string;
  budget: string;
}

export function CreateTripForm({ isOpen, onClose, onSubmit }: CreateTripFormProps) {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState<TripFormData>({
    name: "",
    theme: "",
    location: "",
    startDate: "",
    endDate: "",
    tier: "onsite",
    budget: ""
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      name: formData.name,
      theme: formData.theme || null,
      location: formData.location,
      startDate: new Date(formData.startDate),
      endDate: new Date(formData.endDate),
      tier: formData.tier as any,
      budget: formData.budget ? parseInt(formData.budget) : null,
      status: "planning"
    });
    resetForm();
  };

  const resetForm = () => {
    setStep(1);
    setFormData({
      name: "",
      theme: "",
      location: "",
      startDate: "",
      endDate: "",
      tier: "onsite",
      budget: ""
    });
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const canProceed = () => {
    if (step === 1) return formData.name.trim() !== "";
    if (step === 2) return formData.location.trim() !== "" && formData.startDate && formData.endDate;
    return true;
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle>Create New Trip</DialogTitle>
            <div className="flex items-center gap-1 text-sm text-muted-foreground">
              Step {step} of 3
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          {step === 1 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Trip Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData(d => ({ ...d, name: e.target.value }))}
                  placeholder="e.g., The Masters Classic 2024"
                  required
                  autoFocus
                  data-testid="input-trip-name"
                />
                <p className="text-xs text-muted-foreground">
                  Give your trip a memorable name
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="theme">Theme (Optional)</Label>
                <Input
                  id="theme"
                  value={formData.theme}
                  onChange={(e) => setFormData(d => ({ ...d, theme: e.target.value }))}
                  placeholder="e.g., Ryder Cup Style, Links Adventure"
                  data-testid="input-trip-theme"
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="location">Location</Label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="location"
                    value={formData.location}
                    onChange={(e) => setFormData(d => ({ ...d, location: e.target.value }))}
                    placeholder="e.g., Pebble Beach, CA"
                    className="pl-9"
                    required
                    data-testid="input-trip-location"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="startDate">Start Date</Label>
                  <Input
                    id="startDate"
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => setFormData(d => ({ ...d, startDate: e.target.value }))}
                    required
                    data-testid="input-trip-start"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="endDate">End Date</Label>
                  <Input
                    id="endDate"
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => setFormData(d => ({ ...d, endDate: e.target.value }))}
                    min={formData.startDate}
                    required
                    data-testid="input-trip-end"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="tier">Service Tier</Label>
                <Select value={formData.tier} onValueChange={(v) => setFormData(d => ({ ...d, tier: v }))}>
                  <SelectTrigger data-testid="select-trip-tier">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ghost">Ghost - Remote coordination</SelectItem>
                    <SelectItem value="onsite">On-site - Hands-on management</SelectItem>
                    <SelectItem value="signature">Signature - Full white-glove</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Choose the level of service for this trip
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="budget">Budget (Optional)</Label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="budget"
                    type="number"
                    value={formData.budget}
                    onChange={(e) => setFormData(d => ({ ...d, budget: e.target.value }))}
                    placeholder="Total budget"
                    className="pl-9"
                    min={0}
                    data-testid="input-trip-budget"
                  />
                </div>
              </div>

              <Card className="bg-muted/50">
                <CardContent className="py-4">
                  <h4 className="font-medium mb-2">Trip Summary</h4>
                  <div className="space-y-1 text-sm">
                    <p><span className="text-muted-foreground">Name:</span> {formData.name}</p>
                    <p><span className="text-muted-foreground">Location:</span> {formData.location}</p>
                    <p><span className="text-muted-foreground">Dates:</span> {formData.startDate} to {formData.endDate}</p>
                    <p><span className="text-muted-foreground">Tier:</span> {formData.tier}</p>
                    {formData.budget && (
                      <p><span className="text-muted-foreground">Budget:</span> ${parseInt(formData.budget).toLocaleString()}</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          <div className="flex justify-between gap-3 mt-6 pt-4 border-t">
            {step > 1 ? (
              <Button type="button" variant="ghost" onClick={() => setStep(s => s - 1)} data-testid="button-prev-step">
                Back
              </Button>
            ) : (
              <Button type="button" variant="ghost" onClick={handleClose} data-testid="button-cancel-trip">
                Cancel
              </Button>
            )}
            
            {step < 3 ? (
              <Button 
                type="button" 
                onClick={() => setStep(s => s + 1)} 
                disabled={!canProceed()}
                data-testid="button-next-step"
              >
                Continue
              </Button>
            ) : (
              <Button type="submit" disabled={!canProceed()} data-testid="button-create-trip">
                Create Trip
              </Button>
            )}
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
