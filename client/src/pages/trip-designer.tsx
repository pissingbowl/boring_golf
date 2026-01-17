import { useState, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  ArrowRight, 
  ArrowLeft, 
  Check, 
  Loader2, 
  MapPin, 
  Calendar, 
  Users, 
  Home, 
  Flag,
  Star 
} from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth-context";

interface TripData {
  name: string;
  location: string;
  month: string;
  startDay: string;
  nights: string;
  crewSize: string;
  lodging: string;
  rounds: string;
  notes: string;
}

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const DAYS = Array.from({ length: 31 }, (_, i) => String(i + 1));
const NIGHTS_OPTIONS = ["2", "3", "4", "5", "6", "7+"];
const CREW_SIZES = Array.from({ length: 31 }, (_, i) => String(i + 2));

const GOLF_DESTINATIONS = [
  "Pinehurst, NC",
  "Scottsdale, AZ",
  "Pebble Beach, CA",
  "Bandon, OR",
  "Kiawah Island, SC",
  "Palm Springs, CA",
  "St. Andrews, Scotland",
  "Myrtle Beach, SC",
  "Austin, TX",
  "Las Vegas, NV",
  "Phoenix, AZ",
  "San Diego, CA",
  "Orlando, FL",
  "Hilton Head, SC",
  "Naples, FL",
];

const LODGING_BY_LOCATION: Record<string, string[]> = {
  "Pinehurst, NC": ["The Carolina Hotel", "The Holly Inn", "The Manor Inn", "Pinehurst Condos"],
  "Scottsdale, AZ": ["The Phoenician", "Fairmont Scottsdale Princess", "The Boulders Resort", "We-Ko-Pa Resort"],
  "Pebble Beach, CA": ["The Lodge at Pebble Beach", "The Inn at Spanish Bay", "Casa Palmero"],
  "Bandon, OR": ["Bandon Dunes Lodge", "The Inn at Bandon Dunes", "Chrome Lake House"],
  "Kiawah Island, SC": ["The Sanctuary at Kiawah", "Kiawah Island Golf Resort Villas"],
  "Palm Springs, CA": ["La Quinta Resort & Club", "JW Marriott Desert Springs", "Omni Rancho Las Palmas"],
  "St. Andrews, Scotland": ["Old Course Hotel", "Rusacks St Andrews", "Hamilton Grand"],
  "Myrtle Beach, SC": ["Grande Dunes Resort", "Marina Inn at Grande Dunes", "Marriott Myrtle Beach Resort"],
  "Austin, TX": ["Omni Barton Creek Resort", "Horseshoe Bay Resort"],
  "Las Vegas, NV": ["Wynn Las Vegas", "Encore at Wynn", "Red Rock Casino Resort"],
};

function generateTripName(month: string, startDay: string, nights: string): string {
  const monthIndex = MONTHS.indexOf(month);
  if (monthIndex === -1 || !startDay || !nights) return "";
  
  const year = new Date().getFullYear();
  const startDate = new Date(year, monthIndex, parseInt(startDay));
  
  const nightsNum = nights === "7+" ? 7 : parseInt(nights);
  const endDate = new Date(startDate);
  endDate.setDate(startDate.getDate() + nightsNum);
  
  const startMonth = startDate.toLocaleDateString("en-US", { month: "short" });
  const endMonth = endDate.toLocaleDateString("en-US", { month: "short" });
  const endYear = endDate.getFullYear();
  
  if (startMonth === endMonth) {
    return `${startMonth} ${startDate.getDate()}-${endDate.getDate()}, ${endYear}`;
  } else {
    return `${startMonth} ${startDate.getDate()} - ${endMonth} ${endDate.getDate()}, ${endYear}`;
  }
}

const STEPS = [
  { icon: MapPin, label: "Destination" },
  { icon: Calendar, label: "Dates" },
  { icon: Users, label: "Group Size" },
  { icon: Home, label: "Lodging" },
  { icon: Check, label: "Review" },
];

export default function TripDesigner() {
  const [, setLocationPath] = useLocation();
  const [currentStep, setCurrentStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [filteredDestinations, setFilteredDestinations] = useState<string[]>([]);
  const [lodgingIsOther, setLodgingIsOther] = useState(false);
  const [customLodging, setCustomLodging] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const locationInputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  
  const [tripData, setTripData] = useState<TripData>({
    name: "",
    location: "",
    month: "",
    startDay: "",
    nights: "",
    crewSize: "",
    lodging: "",
    rounds: "",
    notes: "",
  });

  const totalSteps = 5;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        suggestionsRef.current &&
        !suggestionsRef.current.contains(event.target as Node) &&
        locationInputRef.current &&
        !locationInputRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const updateField = (field: keyof TripData, value: string) => {
    setTripData((prev) => ({ ...prev, [field]: value }));
    
    if (field === "location") {
      if (value.trim().length > 0) {
        const matches = GOLF_DESTINATIONS.filter(dest =>
          dest.toLowerCase().includes(value.toLowerCase())
        );
        setFilteredDestinations(matches);
        setShowSuggestions(matches.length > 0);
      } else {
        setFilteredDestinations([]);
        setShowSuggestions(false);
      }
    }
  };

  const selectDestination = (destination: string) => {
    setTripData((prev) => ({ ...prev, location: destination, lodging: "" }));
    setLodgingIsOther(false);
    setCustomLodging("");
    setShowSuggestions(false);
  };

  const canProceed = (): boolean => {
    switch (currentStep) {
      case 0:
        return tripData.location.trim().length > 0;
      case 1:
        return tripData.month.length > 0 && tripData.startDay.length > 0 && tripData.nights.length > 0;
      case 2:
        return tripData.crewSize.length > 0;
      case 3:
        return tripData.lodging.trim().length > 0;
      case 4:
        return true;
      default:
        return true;
    }
  };

  const goNext = () => {
    if (!canProceed()) return;
    setIsAnimating(true);
    setTimeout(() => {
      setCurrentStep((prev) => Math.min(prev + 1, totalSteps - 1));
      setIsAnimating(false);
    }, 150);
  };

  const goBack = () => {
    setIsAnimating(true);
    setTimeout(() => {
      setCurrentStep((prev) => Math.max(prev - 1, 0));
      setIsAnimating(false);
    }, 150);
  };

  const handleComplete = async () => {
    if (isSubmitting || authLoading) return;
    
    if (!isAuthenticated) {
      toast({
        title: "Sign in required",
        description: "Please sign in to create trips.",
        variant: "destructive",
      });
      setLocationPath("/signin");
      return;
    }
    
    setIsSubmitting(true);
    
    const autoName = generateTripName(tripData.month, tripData.startDay, tripData.nights);
    
    const monthIndex = MONTHS.indexOf(tripData.month);
    const year = new Date().getFullYear();
    const startDate = new Date(year, monthIndex, parseInt(tripData.startDay));
    const nightsNum = tripData.nights === "7+" ? 7 : parseInt(tripData.nights);
    const endDate = new Date(startDate);
    endDate.setDate(startDate.getDate() + nightsNum);
    
    try {
      const response = await apiRequest("POST", "/api/trips", {
        name: autoName,
        location: tripData.location,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        theme: tripData.lodging,
      });
      
      const newTrip = await response.json();
      queryClient.invalidateQueries({ queryKey: ["/api/my-trips"] });
      
      toast({
        title: "Trip created",
        description: `${autoName} has been created successfully.`,
      });
      
      if (newTrip?.id) {
        setLocationPath(`/trips/${newTrip.id}/roster`);
      } else {
        setLocationPath("/my-trips");
      }
    } catch (error: any) {
      console.error("Trip creation error:", error);
      if (error.message?.includes("401")) {
        toast({
          title: "Session expired",
          description: "Please sign in again.",
          variant: "destructive",
        });
        setLocationPath("/signin");
      } else {
        toast({
          title: "Error creating trip",
          description: error.message || "Please try again.",
          variant: "destructive",
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && canProceed() && currentStep < totalSteps - 1) {
      e.preventDefault();
      goNext();
    }
  };

  const lodgingOptions = LODGING_BY_LOCATION[tripData.location] || [];

  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return (
          <div className="space-y-6">
            <div className="text-center">
              <h2 className="font-serif text-2xl font-medium text-white mb-2">
                Where are you headed?
              </h2>
              <p className="text-[#8A9A8F] text-sm">
                The destination for your golf adventure
              </p>
            </div>
            <div className="relative">
              <Input
                ref={locationInputRef}
                type="text"
                placeholder="Search destinations..."
                value={tripData.location}
                onChange={(e) => updateField("location", e.target.value)}
                onFocus={() => {
                  if (tripData.location.trim().length > 0 && filteredDestinations.length > 0) {
                    setShowSuggestions(true);
                  } else if (tripData.location.trim().length === 0) {
                    setFilteredDestinations(GOLF_DESTINATIONS);
                    setShowSuggestions(true);
                  }
                }}
                onKeyDown={handleKeyDown}
                autoFocus
                autoComplete="off"
                data-testid="input-location"
                className="text-center text-lg bg-[#0A1612] border-[#2A4A3E] text-white placeholder:text-[#6A7A6F] py-4"
              />
              {showSuggestions && filteredDestinations.length > 0 && (
                <div
                  ref={suggestionsRef}
                  className="absolute top-full left-0 right-0 mt-1 bg-[#1A3A2E] border border-[#2A4A3E] rounded-xl max-h-60 overflow-y-auto z-50"
                  data-testid="dropdown-location-suggestions"
                >
                  {filteredDestinations.map((dest) => (
                    <button
                      key={dest}
                      type="button"
                      onClick={() => selectDestination(dest)}
                      data-testid={`option-location-${dest.replace(/[^a-zA-Z]/g, "-").toLowerCase()}`}
                      className="w-full px-4 py-3 text-left text-white hover:bg-[#2A4A3E] transition-colors"
                    >
                      {dest}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        );

      case 1:
        return (
          <div className="space-y-6">
            <div className="text-center">
              <h2 className="font-serif text-2xl font-medium text-white mb-2">
                When's the trip?
              </h2>
              <p className="text-[#8A9A8F] text-sm">
                Pick a start date and duration
              </p>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#8A9A8F] mb-2 uppercase tracking-wider">
                  Month
                </label>
                <select
                  value={tripData.month}
                  onChange={(e) => updateField("month", e.target.value)}
                  data-testid="select-month"
                  className="w-full p-3 bg-[#0A1612] border border-[#2A4A3E] rounded-xl text-white appearance-none cursor-pointer"
                >
                  <option value="">Month</option>
                  {MONTHS.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-xs font-medium text-[#8A9A8F] mb-2 uppercase tracking-wider">
                  Day
                </label>
                <select
                  value={tripData.startDay}
                  onChange={(e) => updateField("startDay", e.target.value)}
                  data-testid="select-day"
                  className="w-full p-3 bg-[#0A1612] border border-[#2A4A3E] rounded-xl text-white appearance-none cursor-pointer"
                >
                  <option value="">Day</option>
                  {DAYS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#8A9A8F] mb-3 uppercase tracking-wider text-center">
                How many nights?
              </label>
              <div className="flex justify-center gap-2">
                {NIGHTS_OPTIONS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => updateField("nights", n)}
                    data-testid={`button-nights-${n}`}
                    className={`w-12 h-12 rounded-xl font-medium transition-all ${
                      tripData.nights === n
                        ? "bg-[#C9A227] text-[#0A1612] border-2 border-[#C9A227]"
                        : "bg-[#0A1612] text-white border border-[#2A4A3E] hover:border-[#C9A227]"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-6">
            <div className="text-center">
              <h2 className="font-serif text-2xl font-medium text-white mb-2">
                How big is the crew?
              </h2>
              <p className="text-[#8A9A8F] text-sm">
                Number of golfers in your group
              </p>
            </div>
            
            <div className="flex flex-wrap justify-center gap-2">
              {CREW_SIZES.slice(0, 16).map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => updateField("crewSize", size)}
                  data-testid={`button-crew-${size}`}
                  className={`w-12 h-12 rounded-xl font-medium transition-all ${
                    tripData.crewSize === size
                      ? "bg-[#C9A227] text-[#0A1612] border-2 border-[#C9A227]"
                      : "bg-[#0A1612] text-white border border-[#2A4A3E] hover:border-[#C9A227]"
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-6">
            <div className="text-center">
              <h2 className="font-serif text-2xl font-medium text-white mb-2">
                Where are you staying?
              </h2>
              <p className="text-[#8A9A8F] text-sm">
                Choose your accommodation
              </p>
            </div>
            
            <div className="space-y-2">
              {lodgingOptions.length > 0 ? (
                <>
                  {lodgingOptions.map((lodging) => (
                    <button
                      key={lodging}
                      type="button"
                      onClick={() => {
                        updateField("lodging", lodging);
                        setLodgingIsOther(false);
                      }}
                      data-testid={`option-lodging-${lodging.replace(/[^a-zA-Z]/g, "-").toLowerCase()}`}
                      className={`w-full p-4 rounded-xl text-left transition-all ${
                        tripData.lodging === lodging && !lodgingIsOther
                          ? "bg-[#C9A227]/20 border-2 border-[#C9A227] text-white"
                          : "bg-[#0A1612] border border-[#2A4A3E] text-white hover:border-[#C9A227]"
                      }`}
                    >
                      {lodging}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setLodgingIsOther(true);
                      updateField("lodging", customLodging);
                    }}
                    className={`w-full p-4 rounded-xl text-left transition-all ${
                      lodgingIsOther
                        ? "bg-[#C9A227]/20 border-2 border-[#C9A227] text-white"
                        : "bg-[#0A1612] border border-[#2A4A3E] text-white hover:border-[#C9A227]"
                    }`}
                  >
                    Other...
                  </button>
                  {lodgingIsOther && (
                    <Input
                      type="text"
                      placeholder="Enter lodging name"
                      value={customLodging}
                      onChange={(e) => {
                        setCustomLodging(e.target.value);
                        updateField("lodging", e.target.value);
                      }}
                      className="bg-[#0A1612] border-[#2A4A3E] text-white placeholder:text-[#6A7A6F]"
                      data-testid="input-custom-lodging"
                      autoFocus
                    />
                  )}
                </>
              ) : (
                <Input
                  type="text"
                  placeholder="Enter lodging name"
                  value={tripData.lodging}
                  onChange={(e) => updateField("lodging", e.target.value)}
                  className="bg-[#0A1612] border-[#2A4A3E] text-white placeholder:text-[#6A7A6F] py-4"
                  data-testid="input-lodging"
                  autoFocus
                />
              )}
            </div>
          </div>
        );

      case 4:
        const tripName = generateTripName(tripData.month, tripData.startDay, tripData.nights);
        return (
          <div className="space-y-6">
            <div className="text-center">
              <div className="w-16 h-16 bg-[#C9A227]/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Star className="h-8 w-8 text-[#C9A227]" />
              </div>
              <h2 className="font-serif text-2xl font-medium text-white mb-2">
                Ready to create your trip?
              </h2>
              <p className="text-[#8A9A8F] text-sm">
                Review your trip details
              </p>
            </div>
            
            <div className="bg-[#1A3A2E] rounded-xl p-6 space-y-4">
              <div className="text-center border-b border-[#2A4A3E] pb-4">
                <h3 className="font-serif text-xl text-white font-medium">{tripName}</h3>
                <p className="text-[#C9A227] text-sm mt-1">{tripData.location}</p>
              </div>
              
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-[#8A9A8F]">Duration</span>
                  <p className="text-white font-medium">{tripData.nights} nights</p>
                </div>
                <div>
                  <span className="text-[#8A9A8F]">Group Size</span>
                  <p className="text-white font-medium">{tripData.crewSize} golfers</p>
                </div>
                <div className="col-span-2">
                  <span className="text-[#8A9A8F]">Lodging</span>
                  <p className="text-white font-medium">{tripData.lodging}</p>
                </div>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-[#0A1612]" data-testid="trip-designer-page">
      {/* Header */}
      <div className="bg-gradient-to-br from-[#1A3A2E] to-[#0D1F18] p-6">
        <div className="max-w-lg mx-auto">
          <h1 className="text-white font-serif text-2xl font-medium mb-4">Design Your Trip</h1>
          
          {/* Progress Steps */}
          <div className="flex items-center justify-between">
            {STEPS.map((step, index) => {
              const Icon = step.icon;
              const isCompleted = index < currentStep;
              const isCurrent = index === currentStep;
              
              return (
                <div key={index} className="flex flex-col items-center">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                    isCompleted 
                      ? 'bg-[#C9A227] text-[#0A1612]' 
                      : isCurrent 
                        ? 'bg-[#C9A227]/20 text-[#C9A227] border-2 border-[#C9A227]'
                        : 'bg-[#2A4A3E] text-[#8A9A8F]'
                  }`}>
                    {isCompleted ? (
                      <Check className="h-5 w-5" />
                    ) : (
                      <Icon className="h-5 w-5" />
                    )}
                  </div>
                  <span className={`text-xs mt-2 ${
                    isCompleted || isCurrent ? 'text-[#C9A227]' : 'text-[#6A7A6F]'
                  }`}>
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-lg mx-auto px-4 py-8">
        <div className={`transition-opacity duration-150 ${isAnimating ? 'opacity-0' : 'opacity-100'}`}>
          {renderStepContent()}
        </div>
      </div>

      {/* Navigation */}
      <div className="fixed bottom-0 left-0 right-0 bg-[#0A1612] border-t border-[#2A4A3E] p-4">
        <div className="max-w-lg mx-auto flex items-center justify-between gap-4">
          {currentStep > 0 ? (
            <Button
              variant="outline"
              onClick={goBack}
              className="flex-1 border-[#2A4A3E] text-white hover:bg-[#2A4A3E]"
              data-testid="button-back"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
          ) : (
            <div className="flex-1" />
          )}
          
          {currentStep < totalSteps - 1 ? (
            <Button
              onClick={goNext}
              disabled={!canProceed()}
              className="flex-1 bg-[#C9A227] text-[#0A1612] hover:bg-[#B8911F] disabled:opacity-50"
              data-testid="button-next"
            >
              Next
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          ) : (
            <Button
              onClick={handleComplete}
              disabled={isSubmitting || authLoading}
              className="flex-1 bg-[#C9A227] text-[#0A1612] hover:bg-[#B8911F]"
              data-testid="button-create-trip"
            >
              {isSubmitting || authLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  {authLoading ? "Loading..." : "Creating..."}
                </>
              ) : (
                <>
                  <Check className="h-4 w-4 mr-2" />
                  Create Trip
                </>
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
