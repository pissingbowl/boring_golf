import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Trophy, 
  Target, 
  Sparkles,
  Plus,
  Users,
  DollarSign,
  FileText,
  Check,
  Trash2,
  ClipboardList,
  AlertTriangle
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useLocation } from "wouter";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { 
  TripMember, 
  GameCategory, 
  TournamentStyle, 
  GameStyle, 
  SideGameStyle,
  AnyGameStyle,
  GameDefinition,
  GameReadiness
} from "@shared/domain";

// Category configurations with icons and descriptions
const CATEGORY_CONFIG: Record<GameCategory, {
  label: string;
  description: string;
  icon: typeof Trophy;
  styles: { value: string; label: string; description: string }[];
}> = {
  tournament: {
    label: "Tournament",
    description: "Multi-round competition with cumulative scoring",
    icon: Trophy,
    styles: [
      { value: "ryder_cup", label: "Ryder Cup", description: "Team-based match play format" },
      { value: "stroke_play", label: "Stroke Play", description: "Total strokes over all rounds" },
      { value: "match_play", label: "Match Play", description: "Hole-by-hole bracket competition" },
      { value: "scramble_tournament", label: "Scramble Tournament", description: "Team scramble format" },
    ],
  },
  game: {
    label: "Game",
    description: "Single round or match format",
    icon: Target,
    styles: [
      { value: "scramble", label: "Scramble", description: "Team selects best shot each time" },
      { value: "best_ball", label: "Best Ball", description: "Lowest individual score counts" },
      { value: "alternate_shot", label: "Alternate Shot", description: "Partners alternate shots" },
      { value: "shamble", label: "Shamble", description: "Best drive, then individual play" },
      { value: "stableford", label: "Stableford", description: "Points-based scoring system" },
      { value: "nassau", label: "Nassau", description: "Three bets in one: front, back, total" },
    ],
  },
  side_game: {
    label: "Side Game",
    description: "Fun contests that run alongside main play",
    icon: Sparkles,
    styles: [
      { value: "skins", label: "Skins", description: "Win outright to claim the skin" },
      { value: "closest_to_pin", label: "Closest to Pin", description: "Nearest ball on par 3s" },
      { value: "long_drive", label: "Long Drive", description: "Longest drive on selected holes" },
      { value: "wolf", label: "Wolf", description: "Rotating captain picks partners" },
      { value: "bingo_bango_bongo", label: "Bingo Bango Bongo", description: "First on, closest, first in" },
      { value: "snake", label: "Snake", description: "Avoid the 3-putt penalty" },
    ],
  },
};

const HANDICAP_OPTIONS = [
  { value: "none", label: "No Handicaps", description: "Gross scores only" },
  { value: "full", label: "Full Handicap", description: "100% of course handicap" },
  { value: "percentage_80", label: "80% Handicap", description: "80% of course handicap" },
  { value: "percentage_90", label: "90% Handicap", description: "90% of course handicap" },
];

// Form schema
const gameFormSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  category: z.enum(["tournament", "game", "side_game"]),
  style: z.string().min(1, "Game style is required"),
  description: z.string().optional(),
  rules: z.string().optional(),
  handicapMethod: z.enum(["full", "percentage_80", "percentage_90", "none"]),
  playerIds: z.array(z.string()).min(2, "Select at least 2 players"),
  prizePool: z.preprocess(
    (val) => (val === "" || val === undefined ? undefined : Number(val)),
    z.number().optional()
  ),
  buyIn: z.preprocess(
    (val) => (val === "" || val === undefined ? undefined : Number(val)),
    z.number().optional()
  ),
});

type GameFormData = z.infer<typeof gameFormSchema>;

interface TournamentDesignerProps {
  tripId: string;
  members: TripMember[];
  onCreated?: (game: GameDefinition) => void;
}

export function TournamentDesigner({ tripId, members, onCreated }: TournamentDesignerProps) {
  const [open, setOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<GameCategory>("game");

  const form = useForm<GameFormData>({
    resolver: zodResolver(gameFormSchema),
    defaultValues: {
      name: "",
      category: "game",
      style: "",
      description: "",
      rules: "",
      handicapMethod: "percentage_80",
      playerIds: [],
      prizePool: undefined,
      buyIn: undefined,
    },
  });

  const createGameMutation = useMutation({
    mutationFn: async (data: GameFormData) => {
      const response = await apiRequest("POST", `/api/trips/${tripId}/games`, data);
      return response.json() as Promise<GameDefinition>;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", tripId, "games"] });
      setOpen(false);
      form.reset();
      onCreated?.(data);
    },
  });

  const handleCategoryChange = (category: GameCategory) => {
    setSelectedCategory(category);
    form.setValue("category", category);
    form.setValue("style", ""); // Reset style when category changes
  };

  const currentCategoryConfig = CATEGORY_CONFIG[selectedCategory];
  const CategoryIcon = currentCategoryConfig.icon;

  const handleSubmit = (data: GameFormData) => {
    createGameMutation.mutate(data);
  };

  const selectedPlayers = form.watch("playerIds");

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button data-testid="button-create-game">
          <Plus className="h-4 w-4 mr-2" />
          Create Tournament, Game, or Side Game
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col shadow-[0_0_40px_0px_hsl(var(--primary)/0.5),0_0_80px_-10px_hsl(var(--primary)/0.3)] border border-primary/40">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CategoryIcon className="h-5 w-5" />
            Create {currentCategoryConfig.label}
          </DialogTitle>
          <DialogDescription>
            Design a new {currentCategoryConfig.label.toLowerCase()} with custom rules and players
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="flex-1 pr-4">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6 pb-4">
              {/* Category Selection */}
              <FormField
                control={form.control}
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Type</FormLabel>
                    <div className="grid grid-cols-3 gap-3">
                      {(Object.keys(CATEGORY_CONFIG) as GameCategory[]).map((cat) => {
                        const config = CATEGORY_CONFIG[cat];
                        const Icon = config.icon;
                        const isSelected = selectedCategory === cat;
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => handleCategoryChange(cat)}
                            className={`p-4 rounded-md border text-left transition-colors ${
                              isSelected
                                ? "border-primary bg-primary/5"
                                : "border-border hover-elevate"
                            }`}
                            data-testid={`button-category-${cat}`}
                          >
                            <Icon className={`h-5 w-5 mb-2 ${isSelected ? "text-primary" : "text-muted-foreground"}`} />
                            <p className="font-medium text-sm">{config.label}</p>
                            <p className="text-xs text-muted-foreground mt-1">{config.description}</p>
                          </button>
                        );
                      })}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Name - First field */}
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder={`e.g., "Sunday Skins" or "The Invitational"`} 
                        {...field}
                        data-testid="input-game-name"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Game Style */}
              <FormField
                control={form.control}
                name="style"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Game Style</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-game-style">
                          <SelectValue placeholder="Select a game style" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {currentCategoryConfig.styles.map((style) => (
                          <SelectItem 
                            key={style.value} 
                            value={style.value}
                            data-testid={`option-style-${style.value}`}
                          >
                            <div className="flex flex-col">
                              <span>{style.label}</span>
                              <span className="text-xs text-muted-foreground">{style.description}</span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Players */}
              <FormField
                control={form.control}
                name="playerIds"
                render={() => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-2">
                      <Users className="h-4 w-4" />
                      Players ({selectedPlayers.length} selected)
                    </FormLabel>
                    <div className="grid grid-cols-2 gap-2 p-3 border rounded-md bg-muted/30">
                      {members.map((member) => (
                        <FormField
                          key={member.id}
                          control={form.control}
                          name="playerIds"
                          render={({ field }) => (
                            <FormItem className="flex items-center gap-2 space-y-0">
                              <FormControl>
                                <Checkbox
                                  checked={field.value?.includes(member.id)}
                                  onCheckedChange={(checked) => {
                                    const updated = checked
                                      ? [...field.value, member.id]
                                      : field.value.filter((id) => id !== member.id);
                                    field.onChange(updated);
                                  }}
                                  data-testid={`checkbox-player-${member.id}`}
                                />
                              </FormControl>
                              <FormLabel className="font-normal cursor-pointer flex items-center gap-2">
                                {member.profile?.name}
                                {member.profile?.preferences?.handicap != null && (
                                  <Badge variant="secondary" className="text-xs">
                                    {member.profile.preferences.handicap}
                                  </Badge>
                                )}
                              </FormLabel>
                            </FormItem>
                          )}
                        />
                      ))}
                    </div>
                    <FormDescription>
                      Select all players participating in this {selectedCategory.replace("_", " ")}
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Handicap Method */}
              <FormField
                control={form.control}
                name="handicapMethod"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Handicap Method</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-handicap-method">
                          <SelectValue placeholder="Select handicap method" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {HANDICAP_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            <div className="flex flex-col">
                              <span>{option.label}</span>
                              <span className="text-xs text-muted-foreground">{option.description}</span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Prize Pool / Buy-In */}
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="buyIn"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4" />
                        Buy-In (optional)
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="0"
                          {...field}
                          onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : undefined)}
                          value={field.value ?? ""}
                          data-testid="input-buy-in"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="prizePool"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2">
                        <Trophy className="h-4 w-4" />
                        Prize Pool (optional)
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="0"
                          {...field}
                          onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : undefined)}
                          value={field.value ?? ""}
                          data-testid="input-prize-pool"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Custom Rules */}
              <FormField
                control={form.control}
                name="rules"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      Custom Rules (optional)
                    </FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Add any custom rules or modifications..."
                        className="resize-none"
                        {...field}
                        data-testid="textarea-rules"
                      />
                    </FormControl>
                    <FormDescription>
                      Describe any special rules, payout structure, or tie-breakers
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Submit */}
              <div className="flex justify-end gap-3 pt-4 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setOpen(false)}
                  data-testid="button-cancel"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createGameMutation.isPending}
                  data-testid="button-create-submit"
                >
                  {createGameMutation.isPending ? (
                    "Creating..."
                  ) : (
                    <>
                      <Check className="h-4 w-4 mr-2" />
                      Create {currentCategoryConfig.label}
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

// Compact game card for displaying created games
interface GameCardProps {
  game: GameDefinition;
  members: TripMember[];
  tripId: string;
  onDeleted?: () => void;
}

export function GameCard({ game, members, tripId, onDeleted }: GameCardProps) {
  const [, navigate] = useLocation();
  const categoryConfig = CATEGORY_CONFIG[game.category];
  const Icon = categoryConfig.icon;
  const styleInfo = categoryConfig.styles.find(s => s.value === game.style);

  const gamePlayers = members.filter(m => game.playerIds.includes(m.id));

  const { data: readiness, isLoading: isReadinessLoading } = useQuery<GameReadiness>({
    queryKey: ["/api/games", game.id, "readiness"],
  });

  const isReady = !isReadinessLoading && (readiness?.isReady ?? false);
  const configErrors = readiness?.errors ?? [];

  const deleteMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("DELETE", `/api/games/${game.id}`);
      if (!response.ok) {
        throw new Error("Failed to delete game");
      }
      return response.status === 204 ? {} : await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", tripId, "games"] });
      onDeleted?.();
    },
  });

  return (
    <Card 
      className="bg-game-card group relative"
      data-testid={`card-game-${game.id}`}
    >
      <CardHeader className="pb-3">
        {/* Card Actions - Visible on hover/focus, always accessible */}
        <div className="absolute top-3 right-3 flex gap-1 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(`/scorecard?gameId=${game.id}`)}
            title={isReady ? "Open Scorecard" : "Complete group assignments first"}
            disabled={!isReady}
            data-testid={`button-scorecard-${game.id}`}
          >
            <ClipboardList className="h-4 w-4" />
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                title="Delete"
                data-testid={`button-delete-${game.id}`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete {game.name}?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will permanently remove this {categoryConfig.label.toLowerCase()} and all associated scores. This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => deleteMutation.mutate()}
                  className="bg-destructive text-destructive-foreground"
                  data-testid="button-confirm-delete"
                >
                  {deleteMutation.isPending ? "Deleting..." : "Delete"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>

        {/* Card Title Row */}
        <div className="flex items-start justify-between gap-4 pr-16">
          <CardTitle className="text-base flex items-center gap-2">
            <Icon className="h-4 w-4 text-muted-foreground" />
            {game.name}
          </CardTitle>
          <div className="flex items-center gap-1.5 flex-wrap">
            <Badge variant="secondary" className="text-xs">{styleInfo?.label || game.style}</Badge>
            {game.isActive && <Badge className="bg-green-600 text-white text-xs">Active</Badge>}
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-3">
        {/* Config Error Alert */}
        {!isReady && configErrors.length > 0 && (
          <div 
            className="flex items-start gap-2 p-3 rounded-md bg-destructive/10 border border-destructive/30"
            data-testid={`alert-config-error-${game.id}`}
          >
            <AlertTriangle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-medium text-destructive">Configuration Required</p>
              {configErrors.map((error, idx) => (
                <p key={idx} className="text-muted-foreground mt-1">
                  {error.message}
                  {error.affectedMemberNames && error.affectedMemberNames.length > 0 && (
                    <span className="block text-xs mt-1">
                      Missing: {error.affectedMemberNames.join(", ")}
                    </span>
                  )}
                </p>
              ))}
            </div>
          </div>
        )}

        {/* Description */}
        {game.description && (
          <p className="text-sm text-muted-foreground">{game.description}</p>
        )}

        {/* Player Chips - Horizontal Layout */}
        <div className="flex flex-wrap gap-1.5">
          {gamePlayers.map((member) => (
            <Badge key={member.id} variant="outline" className="text-xs font-medium">
              {member.profile?.name}
            </Badge>
          ))}
        </div>

        {/* Stakes Row */}
        {(game.buyIn || game.prizePool) && (
          <div className="text-sm text-muted-foreground">
            {game.buyIn && (
              <>Buy-in: <span className="font-semibold text-foreground">${game.buyIn}</span></>
            )}
            {game.buyIn && game.prizePool && (
              <span className="mx-2 opacity-50">·</span>
            )}
            {game.prizePool && (
              <>Prize: <span className="font-semibold text-foreground">${game.prizePool}</span></>
            )}
          </div>
        )}

        {/* Rules */}
        {game.rules && (
          <p className="text-xs text-muted-foreground border-t pt-3">{game.rules}</p>
        )}
      </CardContent>
    </Card>
  );
}
