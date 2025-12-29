import { useState, useMemo, type KeyboardEvent } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { 
  MapPin, 
  Calendar, 
  Users, 
  Trophy, 
  Utensils,
  Plus,
  X,
  Sparkles,
  ArrowRight,
  Check,
  HelpCircle,
  CalendarCheck,
  CalendarX
} from "lucide-react";
import { format, eachDayOfInterval, parseISO, isValid } from "date-fns";
import { useToast } from "@/hooks/use-toast";

const dinnerPlanOptions = [
  { 
    value: "undecided", 
    label: "Not sure yet", 
    description: "We'll figure out dinners later",
    icon: HelpCircle
  },
  { 
    value: "specific_nights", 
    label: "Some nights", 
    description: "Group dinner on select nights",
    icon: CalendarCheck
  },
  { 
    value: "no_dinners", 
    label: "No group dinners", 
    description: "Everyone handles their own meals",
    icon: CalendarX
  },
];

const tripDesignerSchema = z.object({
  name: z.string().min(1, "Trip name is required"),
  location: z.string().min(1, "Location is required"),
  courseName: z.string().optional(),
  startDate: z.string().min(1, "Start date is required"),
  endDate: z.string().min(1, "End date is required"),
  playStyle: z.string().min(1, "Play style is required"),
  dinnerPlan: z.enum(["undecided", "specific_nights", "no_dinners"]).default("undecided"),
  selectedDinnerNights: z.array(z.string()).default([]),
  dinnerNotes: z.string().optional(),
  guests: z.array(z.string()).default([]),
  guestEmails: z.string().optional(),
});

type TripDesignerFormData = z.infer<typeof tripDesignerSchema>;

const playStyles = [
  { value: "casual", label: "Casual Round", description: "No scoring, just fun" },
  { value: "individual_stroke", label: "Individual Stroke Play", description: "Low score wins" },
  { value: "scramble", label: "Team Scramble", description: "Best shot format, great for mixed handicaps" },
  { value: "best_ball", label: "Best Ball", description: "Each player plays their own ball, best score counts" },
  { value: "skins", label: "Skins Game", description: "Win holes, win money" },
  { value: "ryder_cup", label: "Ryder Cup Style", description: "Team vs team, multiple formats" },
  { value: "match_play", label: "Match Play", description: "Head-to-head, hole by hole" },
];

const popularCourses = [
  "Pinehurst No. 2, NC",
  "Pebble Beach, CA",
  "Bandon Dunes, OR",
  "Streamsong, FL",
  "Whistling Straits, WI",
  "Kiawah Island, SC",
  "TPC Sawgrass, FL",
  "Bethpage Black, NY",
];

export default function TripDesigner() {
  const { toast } = useToast();
  const [inviteEmails, setInviteEmails] = useState<string[]>([]);
  const [newEmail, setNewEmail] = useState("");

  const form = useForm<TripDesignerFormData>({
    resolver: zodResolver(tripDesignerSchema),
    defaultValues: {
      name: "",
      location: "",
      courseName: "",
      startDate: "",
      endDate: "",
      playStyle: "casual",
      dinnerPlan: "undecided",
      selectedDinnerNights: [],
      dinnerNotes: "",
      guests: [],
      guestEmails: "",
    },
  });

  const watchLocation = form.watch("location");
  const watchDinnerPlan = form.watch("dinnerPlan");
  const watchStartDate = form.watch("startDate");
  const watchEndDate = form.watch("endDate");
  const watchSelectedNights = form.watch("selectedDinnerNights");

  const tripNights = useMemo(() => {
    if (!watchStartDate || !watchEndDate) return [];
    try {
      const start = parseISO(watchStartDate);
      const end = parseISO(watchEndDate);
      if (!isValid(start) || !isValid(end) || end <= start) return [];
      const days = eachDayOfInterval({ start, end });
      return days.slice(0, -1);
    } catch {
      return [];
    }
  }, [watchStartDate, watchEndDate]);

  const toggleNight = (dateStr: string) => {
    const current = form.getValues("selectedDinnerNights");
    if (current.includes(dateStr)) {
      form.setValue("selectedDinnerNights", current.filter(d => d !== dateStr));
    } else {
      form.setValue("selectedDinnerNights", [...current, dateStr]);
    }
  };

  const addEmail = () => {
    const email = newEmail.trim().toLowerCase();
    if (email && email.includes("@") && !inviteEmails.includes(email)) {
      setInviteEmails([...inviteEmails, email]);
      setNewEmail("");
    }
  };

  const removeEmail = (email: string) => {
    setInviteEmails(inviteEmails.filter(e => e !== email));
  };

  const handleKeyPress = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addEmail();
    }
  };

  const onSubmit = async (data: TripDesignerFormData) => {
    const tripData = {
      ...data,
      guests: inviteEmails,
    };
    
    toast({
      title: "Trip Created",
      description: `${data.name} has been set up. Invites will be sent to ${inviteEmails.length} guests.`,
    });
    
    console.log("Trip data:", tripData);
  };

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold flex items-center gap-2" data-testid="text-page-title">
          <Sparkles className="h-6 w-6 text-primary" />
          Trip Designer
        </h1>
        <p className="text-muted-foreground mt-1">
          Set up your golf trip in a few simple steps
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-lg">
                <MapPin className="h-5 w-5 text-primary" />
                Where are you playing?
              </CardTitle>
              <CardDescription>
                Choose your destination and course
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Trip Name</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="e.g., Pinehurst Invitational 2025" 
                        {...field} 
                        data-testid="input-trip-name"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="location"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Location / Course</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="e.g., Pinehurst, NC or Pebble Beach, CA" 
                        {...field}
                        data-testid="input-location"
                      />
                    </FormControl>
                    <FormDescription>
                      Type a location or select from popular destinations:
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex flex-wrap gap-2">
                {popularCourses.slice(0, 4).map(course => (
                  <Button
                    key={course}
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => form.setValue("location", course)}
                    className={watchLocation === course ? "border-primary bg-primary/5" : ""}
                    data-testid={`button-course-${course.split(",")[0].toLowerCase().replace(/\s+/g, "-")}`}
                  >
                    {course}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Calendar className="h-5 w-5 text-primary" />
                When are you playing?
              </CardTitle>
              <CardDescription>
                Select your trip dates
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="startDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Start Date</FormLabel>
                      <FormControl>
                        <Input 
                          type="date" 
                          {...field}
                          data-testid="input-start-date"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="endDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>End Date</FormLabel>
                      <FormControl>
                        <Input 
                          type="date" 
                          {...field}
                          data-testid="input-end-date"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Users className="h-5 w-5 text-primary" />
                Who is going?
              </CardTitle>
              <CardDescription>
                Add email addresses to invite your group
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Input
                  type="email"
                  placeholder="friend@email.com"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  onKeyPress={handleKeyPress}
                  data-testid="input-guest-email"
                />
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={addEmail}
                  data-testid="button-add-guest"
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add
                </Button>
              </div>

              {inviteEmails.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {inviteEmails.map((email, index) => (
                    <Badge 
                      key={email} 
                      variant="secondary" 
                      className="pl-3 pr-1 py-1 gap-1"
                      data-testid={`badge-guest-${index}`}
                    >
                      {email}
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-5 w-5 ml-1"
                        onClick={() => removeEmail(email)}
                        data-testid={`button-remove-guest-${index}`}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </Badge>
                  ))}
                </div>
              )}

              {inviteEmails.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  No guests added yet. Add email addresses above to send invitations.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Trophy className="h-5 w-5 text-primary" />
                What style of play?
              </CardTitle>
              <CardDescription>
                Choose how you want to compete (or not)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FormField
                control={form.control}
                name="playStyle"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {playStyles.map(style => (
                          <div
                            key={style.value}
                            className={`relative flex items-start p-4 rounded-lg border cursor-pointer transition-colors hover-elevate ${
                              field.value === style.value 
                                ? "border-primary bg-primary/5" 
                                : "border-border"
                            }`}
                            onClick={() => field.onChange(style.value)}
                            data-testid={`option-play-style-${style.value}`}
                          >
                            {field.value === style.value && (
                              <div className="absolute top-2 right-2">
                                <Check className="h-4 w-4 text-primary" />
                              </div>
                            )}
                            <div>
                              <p className="font-medium text-sm">{style.label}</p>
                              <p className="text-xs text-muted-foreground mt-0.5">
                                {style.description}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Utensils className="h-5 w-5 text-primary" />
                Group Dinners
              </CardTitle>
              <CardDescription>
                Plan group meals for the trip
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="dinnerPlan"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {dinnerPlanOptions.map(option => {
                          const Icon = option.icon;
                          return (
                            <div
                              key={option.value}
                              className={`relative flex flex-col items-center p-4 rounded-lg border cursor-pointer transition-colors hover-elevate text-center ${
                                field.value === option.value 
                                  ? "border-primary bg-primary/5" 
                                  : "border-border"
                              }`}
                              onClick={() => field.onChange(option.value)}
                              data-testid={`option-dinner-${option.value}`}
                            >
                              {field.value === option.value && (
                                <div className="absolute top-2 right-2">
                                  <Check className="h-4 w-4 text-primary" />
                                </div>
                              )}
                              <Icon className="h-5 w-5 text-muted-foreground mb-2" />
                              <p className="font-medium text-sm">{option.label}</p>
                              <p className="text-xs text-muted-foreground mt-0.5">
                                {option.description}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {watchDinnerPlan === "specific_nights" && (
                <div className="space-y-3">
                  <FormLabel>Which nights?</FormLabel>
                  {tripNights.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      Set your trip dates above to see available nights
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {tripNights.map((night) => {
                        const dateStr = format(night, "yyyy-MM-dd");
                        const isSelected = watchSelectedNights.includes(dateStr);
                        return (
                          <Button
                            key={dateStr}
                            type="button"
                            variant={isSelected ? "default" : "outline"}
                            size="sm"
                            onClick={() => toggleNight(dateStr)}
                            className="gap-1"
                            data-testid={`button-night-${dateStr}`}
                          >
                            {isSelected && <Check className="h-3 w-3" />}
                            {format(night, "EEE, MMM d")}
                          </Button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {watchDinnerPlan !== "no_dinners" && (
                <FormField
                  control={form.control}
                  name="dinnerNotes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Dining Preferences (optional)</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Any dietary restrictions, cuisine preferences, or restaurant requests..."
                          className="resize-none"
                          {...field}
                          data-testid="textarea-dinner-notes"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              )}
            </CardContent>
          </Card>

          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" data-testid="button-save-draft">
              Save as Draft
            </Button>
            <Button type="submit" className="gap-2" data-testid="button-create-trip">
              Create Trip
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
