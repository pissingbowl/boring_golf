import { useState, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ArrowRight, ArrowLeft, Check, Loader2 } from "lucide-react";
import { saveTrip, setSelectedTrip } from "@/lib/trip-storage";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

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
  "Pinehurst, NC": [
    "The Carolina Hotel",
    "The Holly Inn",
    "The Manor Inn",
    "Pinehurst Condos",
  ],
  "Scottsdale, AZ": [
    "The Phoenician",
    "Fairmont Scottsdale Princess",
    "The Boulders Resort",
    "We-Ko-Pa Resort",
    "Talking Stick Resort",
  ],
  "Pebble Beach, CA": [
    "The Lodge at Pebble Beach",
    "The Inn at Spanish Bay",
    "Casa Palmero",
  ],
  "Bandon, OR": [
    "Bandon Dunes Lodge",
    "The Inn at Bandon Dunes",
    "Chrome Lake House",
  ],
  "Kiawah Island, SC": [
    "The Sanctuary at Kiawah",
    "Kiawah Island Golf Resort Villas",
  ],
  "Palm Springs, CA": [
    "La Quinta Resort & Club",
    "JW Marriott Desert Springs",
    "Omni Rancho Las Palmas",
  ],
  "St. Andrews, Scotland": [
    "Old Course Hotel",
    "Rusacks St Andrews",
    "Hamilton Grand",
  ],
  "Myrtle Beach, SC": [
    "Grande Dunes Resort",
    "Marina Inn at Grande Dunes",
    "Marriott Myrtle Beach Resort",
  ],
  "Austin, TX": [
    "Omni Barton Creek Resort",
    "Horseshoe Bay Resort",
  ],
  "Las Vegas, NV": [
    "Wynn Las Vegas",
    "Encore at Wynn",
    "Red Rock Casino Resort",
  ],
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

  const totalSteps = 7;
  const progress = ((currentStep + 1) / totalSteps) * 100;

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
      case 5:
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
    if (isSubmitting) return;
    setIsSubmitting(true);
    
    const autoName = generateTripName(tripData.month, tripData.startDay, tripData.nights);
    
    // Calculate actual dates from month, startDay, nights
    const monthIndex = MONTHS.indexOf(tripData.month);
    const year = new Date().getFullYear();
    const startDate = new Date(year, monthIndex, parseInt(tripData.startDay));
    const nightsNum = tripData.nights === "7+" ? 7 : parseInt(tripData.nights);
    const endDate = new Date(startDate);
    endDate.setDate(startDate.getDate() + nightsNum);
    
    try {
      // Try to save to database via API
      const response = await apiRequest("POST", "/api/trips", {
        name: autoName,
        location: tripData.location,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        theme: tripData.lodging, // Store lodging in theme for now
      });
      
      const newTrip = await response.json();
      console.log("Trip created in database:", newTrip);
      
      // Invalidate the my-trips query to refetch
      queryClient.invalidateQueries({ queryKey: ["/api/my-trips"] });
      
      toast({
        title: "Trip created",
        description: `${autoName} has been created successfully.`,
      });
      
      setLocationPath("/my-trips");
    } catch (error: any) {
      console.error("Failed to create trip via API:", error);
      
      // Check if it's an auth error
      if (error.message?.includes("401")) {
        toast({
          title: "Not signed in",
          description: "Please sign in to create trips that sync across devices.",
          variant: "destructive",
        });
        
        // Fall back to localStorage for non-authenticated users
        const tripWithName = { ...tripData, name: autoName };
        const localTrip = saveTrip(tripWithName);
        setSelectedTrip(localTrip.id);
        console.log("Trip saved locally:", localTrip);
        setLocationPath("/my-trips");
      } else {
        toast({
          title: "Error creating trip",
          description: "Please try again.",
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

  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return (
          <div className="space-y-6">
            <div className="text-center">
              <h2
                style={{
                  fontFamily: "var(--font-serif)",
                  fontSize: "1.75rem",
                  fontWeight: 500,
                  color: "var(--bg-primary)",
                  marginBottom: "8px",
                }}
              >
                Where are you headed?
              </h2>
              <p
                style={{
                  fontFamily: "var(--font-sans)",
                  fontSize: "0.875rem",
                  color: "var(--bg-muted)",
                }}
              >
                The destination for your golf adventure
              </p>
            </div>
            <div style={{ position: "relative" }}>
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
                className="text-center text-lg"
                style={{
                  fontFamily: "var(--font-sans)",
                  padding: "14px 16px",
                  fontSize: "1.125rem",
                }}
              />
              {showSuggestions && filteredDestinations.length > 0 && (
                <div
                  ref={suggestionsRef}
                  style={{
                    position: "absolute",
                    top: "100%",
                    left: 0,
                    right: 0,
                    marginTop: "4px",
                    background: "var(--bg-white)",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "var(--radius-md)",
                    boxShadow: "var(--shadow-md)",
                    maxHeight: "240px",
                    overflowY: "auto",
                    zIndex: 50,
                  }}
                  data-testid="dropdown-location-suggestions"
                >
                  {filteredDestinations.map((dest) => (
                    <button
                      key={dest}
                      type="button"
                      onClick={() => selectDestination(dest)}
                      data-testid={`option-location-${dest.replace(/[^a-zA-Z]/g, "-").toLowerCase()}`}
                      style={{
                        width: "100%",
                        padding: "12px 16px",
                        textAlign: "left",
                        fontFamily: "var(--font-sans)",
                        fontSize: "0.9375rem",
                        color: "var(--bg-primary)",
                        background: "transparent",
                        border: "none",
                        cursor: "pointer",
                        transition: "background 150ms ease",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = "var(--bg-surface)";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = "transparent";
                      }}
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
              <h2
                style={{
                  fontFamily: "var(--font-serif)",
                  fontSize: "1.75rem",
                  fontWeight: 500,
                  color: "var(--bg-primary)",
                  marginBottom: "8px",
                }}
              >
                When's the trip?
              </h2>
              <p
                style={{
                  fontFamily: "var(--font-sans)",
                  fontSize: "0.875rem",
                  color: "var(--bg-muted)",
                }}
              >
                Pick a start date and duration
              </p>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  style={{
                    display: "block",
                    fontFamily: "var(--font-sans)",
                    fontSize: "0.75rem",
                    fontWeight: 500,
                    color: "var(--bg-muted)",
                    marginBottom: "6px",
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                  }}
                >
                  Month
                </label>
                <select
                  value={tripData.month}
                  onChange={(e) => updateField("month", e.target.value)}
                  data-testid="select-month"
                  style={{
                    width: "100%",
                    padding: "12px 14px",
                    fontSize: "1rem",
                    fontFamily: "var(--font-sans)",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "var(--radius-md)",
                    background: "var(--bg-white)",
                    color: tripData.month ? "var(--bg-primary)" : "var(--bg-muted)",
                    cursor: "pointer",
                    appearance: "none",
                    backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%236B7280' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")`,
                    backgroundRepeat: "no-repeat",
                    backgroundPosition: "right 12px center",
                  }}
                >
                  <option value="">Month</option>
                  {MONTHS.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label
                  style={{
                    display: "block",
                    fontFamily: "var(--font-sans)",
                    fontSize: "0.75rem",
                    fontWeight: 500,
                    color: "var(--bg-muted)",
                    marginBottom: "6px",
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                  }}
                >
                  Day
                </label>
                <select
                  value={tripData.startDay}
                  onChange={(e) => updateField("startDay", e.target.value)}
                  data-testid="select-day"
                  style={{
                    width: "100%",
                    padding: "12px 14px",
                    fontSize: "1rem",
                    fontFamily: "var(--font-sans)",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "var(--radius-md)",
                    background: "var(--bg-white)",
                    color: tripData.startDay ? "var(--bg-primary)" : "var(--bg-muted)",
                    cursor: "pointer",
                    appearance: "none",
                    backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%236B7280' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")`,
                    backgroundRepeat: "no-repeat",
                    backgroundPosition: "right 12px center",
                  }}
                >
                  <option value="">Day</option>
                  {DAYS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  fontFamily: "var(--font-sans)",
                  fontSize: "0.75rem",
                  fontWeight: 500,
                  color: "var(--bg-muted)",
                  marginBottom: "8px",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                  textAlign: "center",
                }}
              >
                How many nights?
              </label>
              <div className="flex justify-center gap-2">
                {NIGHTS_OPTIONS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => updateField("nights", n)}
                    data-testid={`button-nights-${n}`}
                    style={{
                      width: "52px",
                      height: "52px",
                      borderRadius: "var(--radius-md)",
                      border: tripData.nights === n
                        ? "2px solid var(--bg-accent)"
                        : "1px solid hsl(var(--border))",
                      background: tripData.nights === n
                        ? "rgba(201, 162, 39, 0.1)"
                        : "var(--bg-white)",
                      fontFamily: "var(--font-sans)",
                      fontSize: "1rem",
                      fontWeight: 600,
                      color: "var(--bg-primary)",
                      cursor: "pointer",
                      transition: "all 150ms ease",
                    }}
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
              <h2
                style={{
                  fontFamily: "var(--font-serif)",
                  fontSize: "1.75rem",
                  fontWeight: 500,
                  color: "var(--bg-primary)",
                  marginBottom: "8px",
                }}
              >
                How many in your crew?
              </h2>
              <p
                style={{
                  fontFamily: "var(--font-sans)",
                  fontSize: "0.875rem",
                  color: "var(--bg-muted)",
                }}
              >
                Estimated group size
              </p>
            </div>
            <div className="flex justify-center">
              <select
                value={tripData.crewSize}
                onChange={(e) => updateField("crewSize", e.target.value)}
                data-testid="select-crew-size"
                style={{
                  width: "200px",
                  padding: "14px 18px",
                  fontSize: "1.125rem",
                  fontFamily: "var(--font-sans)",
                  fontWeight: 500,
                  border: tripData.crewSize
                    ? "2px solid var(--bg-accent)"
                    : "1px solid hsl(var(--border))",
                  borderRadius: "var(--radius-md)",
                  background: tripData.crewSize
                    ? "rgba(201, 162, 39, 0.1)"
                    : "var(--bg-white)",
                  color: tripData.crewSize ? "var(--bg-primary)" : "var(--bg-muted)",
                  cursor: "pointer",
                  appearance: "none",
                  textAlign: "center",
                  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%236B7280' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")`,
                  backgroundRepeat: "no-repeat",
                  backgroundPosition: "right 14px center",
                }}
              >
                <option value="">Select...</option>
                {CREW_SIZES.map((size) => (
                  <option key={size} value={size}>
                    {size} {parseInt(size) === 1 ? "person" : "people"}
                  </option>
                ))}
              </select>
            </div>
          </div>
        );

      case 3:
        const knownLodgings = LODGING_BY_LOCATION[tripData.location] || [];
        const hasKnownLodgings = knownLodgings.length > 0;
        
        return (
          <div className="space-y-6">
            <div className="text-center">
              <h2
                style={{
                  fontFamily: "var(--font-serif)",
                  fontSize: "1.75rem",
                  fontWeight: 500,
                  color: "var(--bg-primary)",
                  marginBottom: "8px",
                }}
              >
                Where are you staying?
              </h2>
              <p
                style={{
                  fontFamily: "var(--font-sans)",
                  fontSize: "0.875rem",
                  color: "var(--bg-muted)",
                }}
              >
                {hasKnownLodgings 
                  ? `Popular options in ${tripData.location}`
                  : "Hotel, resort, or rental property"
                }
              </p>
            </div>
            
            {hasKnownLodgings ? (
              <div className="space-y-4">
                <select
                  value={lodgingIsOther ? "__other__" : tripData.lodging}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value === "__other__") {
                      setLodgingIsOther(true);
                      updateField("lodging", customLodging);
                    } else {
                      setLodgingIsOther(false);
                      setCustomLodging("");
                      updateField("lodging", value);
                    }
                  }}
                  data-testid="select-lodging"
                  style={{
                    width: "100%",
                    padding: "14px 18px",
                    fontSize: "1rem",
                    fontFamily: "var(--font-sans)",
                    border: tripData.lodging || lodgingIsOther
                      ? "2px solid var(--bg-accent)"
                      : "1px solid hsl(var(--border))",
                    borderRadius: "var(--radius-md)",
                    background: tripData.lodging || lodgingIsOther
                      ? "rgba(201, 162, 39, 0.1)"
                      : "var(--bg-white)",
                    color: tripData.lodging || lodgingIsOther ? "var(--bg-primary)" : "var(--bg-muted)",
                    cursor: "pointer",
                    appearance: "none",
                    backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%236B7280' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")`,
                    backgroundRepeat: "no-repeat",
                    backgroundPosition: "right 14px center",
                  }}
                >
                  <option value="">Select lodging...</option>
                  {knownLodgings.map((lodge) => (
                    <option key={lodge} value={lodge}>
                      {lodge}
                    </option>
                  ))}
                  <option value="__other__">Other</option>
                </select>
                
                {lodgingIsOther && (
                  <Input
                    type="text"
                    placeholder="Enter lodging name"
                    value={customLodging}
                    onChange={(e) => {
                      setCustomLodging(e.target.value);
                      updateField("lodging", e.target.value);
                    }}
                    onKeyDown={handleKeyDown}
                    autoFocus
                    data-testid="input-custom-lodging"
                    className="text-center text-lg"
                    style={{
                      fontFamily: "var(--font-sans)",
                      padding: "14px 16px",
                      fontSize: "1.125rem",
                    }}
                  />
                )}
              </div>
            ) : (
              <Input
                type="text"
                placeholder="The Carolina Hotel"
                value={tripData.lodging}
                onChange={(e) => updateField("lodging", e.target.value)}
                onKeyDown={handleKeyDown}
                autoFocus
                data-testid="input-lodging"
                className="text-center text-lg"
                style={{
                  fontFamily: "var(--font-sans)",
                  padding: "14px 16px",
                  fontSize: "1.125rem",
                }}
              />
            )}
          </div>
        );

      case 4:
        return (
          <div className="space-y-6">
            <div className="text-center">
              <h2
                style={{
                  fontFamily: "var(--font-serif)",
                  fontSize: "1.75rem",
                  fontWeight: 500,
                  color: "var(--bg-primary)",
                  marginBottom: "8px",
                }}
              >
                Any rounds booked yet?
              </h2>
              <p
                style={{
                  fontFamily: "var(--font-sans)",
                  fontSize: "0.875rem",
                  color: "var(--bg-muted)",
                }}
              >
                Optional - list courses or tee times you have
              </p>
            </div>
            <Textarea
              placeholder="Pinehurst No. 2 - Friday 8:30am&#10;Pinehurst No. 4 - Saturday 9:00am"
              value={tripData.rounds}
              onChange={(e) => updateField("rounds", e.target.value)}
              data-testid="textarea-rounds"
              rows={4}
              style={{
                fontFamily: "var(--font-sans)",
                padding: "14px 16px",
                fontSize: "1rem",
                resize: "none",
              }}
            />
          </div>
        );

      case 5:
        return (
          <div className="space-y-6">
            <div className="text-center">
              <h2
                style={{
                  fontFamily: "var(--font-serif)",
                  fontSize: "1.75rem",
                  fontWeight: 500,
                  color: "var(--bg-primary)",
                  marginBottom: "8px",
                }}
              >
                Anything else we should know?
              </h2>
              <p
                style={{
                  fontFamily: "var(--font-sans)",
                  fontSize: "0.875rem",
                  color: "var(--bg-muted)",
                }}
              >
                Optional - special requests, dietary needs, etc.
              </p>
            </div>
            <Textarea
              placeholder="Notes for the trip..."
              value={tripData.notes}
              onChange={(e) => updateField("notes", e.target.value)}
              data-testid="textarea-notes"
              rows={4}
              style={{
                fontFamily: "var(--font-sans)",
                padding: "14px 16px",
                fontSize: "1rem",
                resize: "none",
              }}
            />
          </div>
        );

      case 6:
        const generatedName = generateTripName(tripData.month, tripData.startDay, tripData.nights);
        return (
          <div className="space-y-6">
            <div className="text-center">
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: "64px",
                  height: "64px",
                  borderRadius: "50%",
                  background: "rgba(201, 162, 39, 0.15)",
                  marginBottom: "16px",
                }}
              >
                <Check
                  className="h-8 w-8"
                  style={{ color: "var(--bg-accent)" }}
                />
              </div>
              <h2
                style={{
                  fontFamily: "var(--font-serif)",
                  fontSize: "1.75rem",
                  fontWeight: 500,
                  color: "var(--bg-primary)",
                  marginBottom: "8px",
                }}
              >
                You're all set
              </h2>
              <p
                style={{
                  fontFamily: "var(--font-sans)",
                  fontSize: "0.875rem",
                  color: "var(--bg-muted)",
                }}
              >
                Here's a summary of your trip
              </p>
            </div>

            <div
              style={{
                background: "var(--bg-surface)",
                borderRadius: "var(--radius-md)",
                padding: "20px",
              }}
            >
              <div className="space-y-3">
                <SummaryRow label="Trip" value={generatedName} />
                <SummaryRow label="Destination" value={tripData.location} />
                <SummaryRow
                  label="When"
                  value={`${tripData.month} ${tripData.startDay} (${tripData.nights} nights)`}
                />
                <SummaryRow label="Crew size" value={tripData.crewSize} />
                <SummaryRow label="Lodging" value={tripData.lodging} />
                {tripData.rounds && (
                  <SummaryRow label="Rounds" value={tripData.rounds} />
                )}
                {tripData.notes && (
                  <SummaryRow label="Notes" value={tripData.notes} />
                )}
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--bg-background)",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div
        style={{
          height: "4px",
          background: "rgba(201, 162, 39, 0.2)",
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          zIndex: 50,
        }}
      >
        <div
          style={{
            height: "100%",
            background: "var(--bg-accent)",
            width: `${progress}%`,
            transition: "width 300ms ease-out",
          }}
          data-testid="progress-bar"
        />
      </div>

      <header
        style={{
          padding: "16px 24px",
          borderBottom: "1px solid rgba(26, 47, 35, 0.08)",
          background: "var(--bg-white)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "12px",
        }}
      >
        <h1
          style={{
            fontFamily: "var(--font-serif)",
            fontSize: "1.25rem",
            fontWeight: 500,
            color: "var(--bg-primary)",
            margin: 0,
          }}
          data-testid="text-page-title"
        >
          Trip Designer
        </h1>
        {tripData.location && (
          <>
            <span
              style={{
                color: "var(--bg-muted)",
                fontSize: "1rem",
              }}
            >
              /
            </span>
            <span
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: "0.875rem",
                color: "var(--bg-muted)",
              }}
              data-testid="text-location-header"
            >
              {tripData.location}
            </span>
          </>
        )}
      </header>

      <main
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "40px 24px",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: "480px",
            opacity: isAnimating ? 0 : 1,
            transform: isAnimating ? "translateY(20px)" : "translateY(0)",
            transition: "all 300ms ease-out",
          }}
        >
          <Card
            style={{
              background: "var(--bg-white)",
              border: "1px solid rgba(26, 47, 35, 0.08)",
              boxShadow: "var(--shadow-md)",
            }}
          >
            <CardContent style={{ padding: "32px" }}>
              {renderStepContent()}

              <div
                style={{
                  marginTop: "32px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: currentStep > 0 ? "space-between" : "center",
                  gap: "12px",
                }}
              >
                {currentStep > 0 && currentStep < totalSteps - 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={goBack}
                    data-testid="button-back"
                    style={{
                      fontFamily: "var(--font-sans)",
                      gap: "6px",
                    }}
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </Button>
                )}

                {currentStep < totalSteps - 1 ? (
                  <Button
                    type="button"
                    onClick={goNext}
                    disabled={!canProceed()}
                    data-testid="button-next"
                    style={{
                      background: canProceed()
                        ? "var(--bg-accent)"
                        : "var(--bg-surface)",
                      color: canProceed()
                        ? "var(--bg-primary)"
                        : "var(--bg-muted)",
                      fontFamily: "var(--font-sans)",
                      fontWeight: 500,
                      gap: "6px",
                      padding: "12px 24px",
                      border: "none",
                      cursor: canProceed() ? "pointer" : "not-allowed",
                    }}
                  >
                    Next
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <div className="flex gap-3 w-full">
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={goBack}
                      data-testid="button-back-summary"
                      style={{
                        fontFamily: "var(--font-sans)",
                        gap: "6px",
                      }}
                    >
                      <ArrowLeft className="h-4 w-4" />
                      Back
                    </Button>
                    <Button
                      type="button"
                      onClick={handleComplete}
                      disabled={isSubmitting}
                      data-testid="button-view-trip"
                      style={{
                        flex: 1,
                        background: "var(--bg-accent)",
                        color: "var(--bg-primary)",
                        fontFamily: "var(--font-sans)",
                        fontWeight: 500,
                        gap: "6px",
                        padding: "12px 24px",
                        border: "none",
                      }}
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Creating...
                        </>
                      ) : (
                        <>
                          View your trip
                          <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <div
            style={{
              textAlign: "center",
              marginTop: "20px",
              fontFamily: "var(--font-sans)",
              fontSize: "0.75rem",
              color: "var(--bg-muted)",
            }}
            data-testid="text-step-indicator"
          >
            {currentStep + 1} of {totalSteps}
          </div>
        </div>
      </main>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-start",
        gap: "16px",
      }}
    >
      <span
        style={{
          fontFamily: "var(--font-sans)",
          fontSize: "0.8125rem",
          fontWeight: 500,
          color: "var(--bg-muted)",
          flexShrink: 0,
        }}
      >
        {label}
      </span>
      <span
        style={{
          fontFamily: "var(--font-sans)",
          fontSize: "0.875rem",
          color: "var(--bg-primary)",
          textAlign: "right",
          whiteSpace: "pre-wrap",
        }}
        data-testid={`text-summary-${label.toLowerCase().replace(/\s+/g, "-")}`}
      >
        {value}
      </span>
    </div>
  );
}
