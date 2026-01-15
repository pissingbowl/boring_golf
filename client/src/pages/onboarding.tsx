import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { NavBar } from "@/components/navbar";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Loader2 } from "lucide-react";

const DIETARY_OPTIONS = [
  { id: "none", label: "None" },
  { id: "vegetarian", label: "Vegetarian" },
  { id: "vegan", label: "Vegan" },
  { id: "gluten-free", label: "Gluten-free" },
  { id: "dairy-free", label: "Dairy-free" },
  { id: "nut-allergy", label: "Nut allergy" },
];

const SHIRT_SIZES = ["S", "M", "L", "XL", "XXL", "3XL"];

export default function Onboarding() {
  const [, setLocation] = useLocation();
  const { user, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [handicap, setHandicap] = useState("");
  const [noHandicap, setNoHandicap] = useState(false);
  const [dietarySelections, setDietarySelections] = useState<string[]>([]);
  const [otherDietary, setOtherDietary] = useState("");
  const [shirtSize, setShirtSize] = useState("");
  const [homeAirport, setHomeAirport] = useState("");
  const [shippingStreet, setShippingStreet] = useState("");
  const [shippingCity, setShippingCity] = useState("");
  const [shippingState, setShippingState] = useState("");
  const [shippingZip, setShippingZip] = useState("");

  // Load pre-filled data from landing page form
  useEffect(() => {
    const pendingProfile = localStorage.getItem('pendingProfile');
    const prefillData = localStorage.getItem('onboardingPrefill');
    const data = pendingProfile || prefillData;
    
    if (data) {
      try {
        const parsed = JSON.parse(data);
        if (parsed.handicap) setHandicap(parsed.handicap);
        if (parsed.home_airport) setHomeAirport(parsed.home_airport.toUpperCase());
        if (parsed.homeAirport) setHomeAirport(parsed.homeAirport.toUpperCase());
        if (parsed.shirt_size) setShirtSize(parsed.shirt_size);
        if (parsed.shirtSize) setShirtSize(parsed.shirtSize);
      } catch (e) {
        // Ignore parse errors
      }
    }
  }, []);

  const updateProfileMutation = useMutation({
    mutationFn: async (data: {
      handicap: string | null;
      dietary: string;
      tshirtSize: string;
      homeAirport: string;
      shippingStreet: string;
      shippingCity: string;
      shippingState: string;
      shippingZip: string;
      profileComplete: boolean;
    }) => {
      return apiRequest("PATCH", "/api/auth/profile", data);
    },
    onSuccess: () => {
      localStorage.removeItem('pendingProfile');
      localStorage.removeItem('onboardingPrefill');
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      toast({
        title: "Profile saved",
        description: "Welcome to Boring Golf!",
      });
      setLocation("/dashboard");
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to save profile. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleDietaryChange = (optionId: string, checked: boolean) => {
    if (optionId === "none" && checked) {
      setDietarySelections(["none"]);
    } else if (checked) {
      setDietarySelections((prev) => prev.filter((id) => id !== "none").concat(optionId));
    } else {
      setDietarySelections((prev) => prev.filter((id) => id !== optionId));
    }
  };

  const handleSubmit = (skip: boolean = false) => {
    const dietaryValue = skip
      ? ""
      : dietarySelections.includes("none")
      ? "None"
      : [...dietarySelections.map((id) => DIETARY_OPTIONS.find((o) => o.id === id)?.label || id), otherDietary]
          .filter(Boolean)
          .join(", ");

    updateProfileMutation.mutate({
      handicap: skip ? null : noHandicap ? null : handicap || null,
      dietary: dietaryValue,
      tshirtSize: skip ? "" : shirtSize,
      homeAirport: skip ? "" : homeAirport.toUpperCase(),
      shippingStreet: skip ? "" : shippingStreet,
      shippingCity: skip ? "" : shippingCity,
      shippingState: skip ? "" : shippingState.toUpperCase(),
      shippingZip: skip ? "" : shippingZip,
      profileComplete: true,
    });
  };

  useEffect(() => {
    if (!authLoading && !user) {
      setLocation("/");
    } else if (!authLoading && user?.profileComplete) {
      setLocation("/dashboard");
    }
  }, [authLoading, user, setLocation]);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!user || user.profileComplete) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <NavBar />
      <Card className="w-full max-w-[500px]">
        <CardHeader className="text-center">
          <CardTitle className="font-serif text-2xl">Complete your profile</CardTitle>
          <CardDescription>
            These help us coordinate meals, merch, and logistics. Takes 30 seconds.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-3">
            <Label htmlFor="handicap">Handicap</Label>
            <div className="space-y-2">
              <Input
                id="handicap"
                type="number"
                min="0"
                max="54"
                placeholder="0-54"
                value={handicap}
                onChange={(e) => setHandicap(e.target.value)}
                disabled={noHandicap}
                data-testid="input-handicap"
              />
              <div className="flex items-center gap-2">
                <Checkbox
                  id="no-handicap"
                  checked={noHandicap}
                  onCheckedChange={(checked) => {
                    setNoHandicap(checked === true);
                    if (checked) setHandicap("");
                  }}
                  data-testid="checkbox-no-handicap"
                />
                <Label htmlFor="no-handicap" className="text-sm text-muted-foreground cursor-pointer">
                  I don't track a handicap
                </Label>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <Label>Dietary Restrictions</Label>
            <div className="grid grid-cols-2 gap-2">
              {DIETARY_OPTIONS.map((option) => (
                <div key={option.id} className="flex items-center gap-2">
                  <Checkbox
                    id={`dietary-${option.id}`}
                    checked={dietarySelections.includes(option.id)}
                    onCheckedChange={(checked) => handleDietaryChange(option.id, checked === true)}
                    data-testid={`checkbox-dietary-${option.id}`}
                  />
                  <Label htmlFor={`dietary-${option.id}`} className="text-sm cursor-pointer">
                    {option.label}
                  </Label>
                </div>
              ))}
            </div>
            <Input
              placeholder="Other dietary notes (optional)"
              value={otherDietary}
              onChange={(e) => setOtherDietary(e.target.value)}
              data-testid="input-other-dietary"
            />
          </div>

          <div className="space-y-3">
            <Label htmlFor="shirt-size">Shirt Size</Label>
            <Select value={shirtSize} onValueChange={setShirtSize}>
              <SelectTrigger id="shirt-size" data-testid="select-shirt-size">
                <SelectValue placeholder="Select size" />
              </SelectTrigger>
              <SelectContent>
                {SHIRT_SIZES.map((size) => (
                  <SelectItem key={size} value={size} data-testid={`option-size-${size}`}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-3">
            <Label htmlFor="home-airport">Home Airport</Label>
            <Input
              id="home-airport"
              placeholder="e.g., ORD, LAX, JFK"
              value={homeAirport}
              onChange={(e) => setHomeAirport(e.target.value)}
              maxLength={5}
              data-testid="input-home-airport"
            />
          </div>

          <div className="space-y-3">
            <Label>Shipping Address</Label>
            <p className="text-xs text-muted-foreground">For merch and golf club shipments</p>
            <Input
              id="shipping-street"
              placeholder="Street address"
              value={shippingStreet}
              onChange={(e) => setShippingStreet(e.target.value)}
              data-testid="input-shipping-street"
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                id="shipping-city"
                placeholder="City"
                value={shippingCity}
                onChange={(e) => setShippingCity(e.target.value)}
                data-testid="input-shipping-city"
              />
              <Input
                id="shipping-state"
                placeholder="State"
                value={shippingState}
                onChange={(e) => setShippingState(e.target.value)}
                maxLength={2}
                data-testid="input-shipping-state"
              />
            </div>
            <Input
              id="shipping-zip"
              placeholder="ZIP code"
              value={shippingZip}
              onChange={(e) => setShippingZip(e.target.value)}
              maxLength={10}
              data-testid="input-shipping-zip"
            />
          </div>

          <div className="flex flex-col gap-3 pt-4">
            <Button
              onClick={() => handleSubmit(false)}
              disabled={updateProfileMutation.isPending}
              data-testid="button-save-profile"
            >
              {updateProfileMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save & continue"
              )}
            </Button>
            <Button
              variant="ghost"
              onClick={() => handleSubmit(true)}
              disabled={updateProfileMutation.isPending}
              data-testid="button-skip-onboarding"
            >
              Skip for now
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
