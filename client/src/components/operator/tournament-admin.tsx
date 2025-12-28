import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Trophy, 
  Users, 
  Plus, 
  Medal,
  Flag,
  Edit2,
  Play,
  Pause
} from "lucide-react";
import type { Tournament, Team, Round, Score, Guest, InsertTournament, InsertTeam, InsertRound } from "@shared/schema";

interface TournamentAdminProps {
  tripId: string;
  tournaments: Tournament[];
  teams: Team[];
  rounds: Round[];
  scores: Score[];
  guests: Guest[];
  onAddTournament: (tournament: InsertTournament) => void;
  onUpdateTournament: (id: string, updates: Partial<Tournament>) => void;
  onAddTeam: (team: InsertTeam) => void;
  onAddRound: (round: InsertRound) => void;
}

const formatDescriptions: Record<string, { name: string; description: string }> = {
  scramble: {
    name: "Scramble",
    description: "All players hit, best shot selected, all play from there"
  },
  best_ball: {
    name: "Best Ball",
    description: "Each player plays their own ball, lowest score counts"
  },
  match_play: {
    name: "Match Play",
    description: "Hole-by-hole competition, winner takes the hole"
  },
  stableford: {
    name: "Stableford",
    description: "Points-based scoring relative to par"
  },
  skins: {
    name: "Skins",
    description: "Win outright on a hole to take the skin"
  },
  ryder_cup: {
    name: "Ryder Cup",
    description: "Team competition with multiple match formats"
  }
};

interface TournamentFormData {
  name: string;
  format: string;
  rules: string;
  handicapMethod: string;
  prizePool: number;
}

function TournamentForm({
  initialData,
  onSubmit,
  onCancel
}: {
  initialData?: Partial<TournamentFormData>;
  onSubmit: (data: TournamentFormData) => void;
  onCancel: () => void;
}) {
  const [formData, setFormData] = useState<TournamentFormData>({
    name: initialData?.name || "",
    format: initialData?.format || "scramble",
    rules: initialData?.rules || "",
    handicapMethod: initialData?.handicapMethod || "80_percent",
    prizePool: initialData?.prizePool || 0
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="name">Tournament Name</Label>
        <Input
          id="name"
          value={formData.name}
          onChange={(e) => setFormData(d => ({ ...d, name: e.target.value }))}
          placeholder="e.g., The Classic"
          required
          data-testid="input-tournament-name"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="format">Format</Label>
        <Select value={formData.format} onValueChange={(v) => setFormData(d => ({ ...d, format: v }))}>
          <SelectTrigger data-testid="select-tournament-format">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(formatDescriptions).map(([key, { name }]) => (
              <SelectItem key={key} value={key}>{name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {formData.format && (
          <p className="text-xs text-muted-foreground">
            {formatDescriptions[formData.format]?.description}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="handicapMethod">Handicap Method</Label>
        <Select value={formData.handicapMethod} onValueChange={(v) => setFormData(d => ({ ...d, handicapMethod: v }))}>
          <SelectTrigger data-testid="select-handicap-method">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="80_percent">80% of handicap</SelectItem>
            <SelectItem value="full">Full handicap</SelectItem>
            <SelectItem value="scratch">Scratch (no handicap)</SelectItem>
            <SelectItem value="course">Course handicap</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="rules">Rules & Notes</Label>
        <Textarea
          id="rules"
          value={formData.rules}
          onChange={(e) => setFormData(d => ({ ...d, rules: e.target.value }))}
          placeholder="Any special rules or notes..."
          className="resize-none"
          data-testid="input-tournament-rules"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="prizePool">Prize Pool ($)</Label>
        <Input
          id="prizePool"
          type="number"
          value={formData.prizePool}
          onChange={(e) => setFormData(d => ({ ...d, prizePool: parseInt(e.target.value) || 0 }))}
          min={0}
          data-testid="input-prize-pool"
        />
      </div>

      <div className="flex justify-end gap-3 pt-4">
        <Button type="button" variant="ghost" onClick={onCancel} data-testid="button-cancel-tournament">
          Cancel
        </Button>
        <Button type="submit" data-testid="button-save-tournament">
          Create Tournament
        </Button>
      </div>
    </form>
  );
}

interface TeamFormData {
  name: string;
  color: string;
  members: string[];
}

function TeamForm({
  guests,
  existingTeams,
  onSubmit,
  onCancel
}: {
  guests: Guest[];
  existingTeams: Team[];
  onSubmit: (data: TeamFormData) => void;
  onCancel: () => void;
}) {
  const [formData, setFormData] = useState<TeamFormData>({
    name: "",
    color: "#1e40af",
    members: []
  });

  const assignedGuestIds = new Set(existingTeams.flatMap(t => t.members || []));
  const availableGuests = guests.filter(g => !assignedGuestIds.has(g.id));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  const toggleMember = (guestId: string) => {
    setFormData(d => ({
      ...d,
      members: d.members.includes(guestId)
        ? d.members.filter(id => id !== guestId)
        : [...d.members, guestId]
    }));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="teamName">Team Name</Label>
          <Input
            id="teamName"
            value={formData.name}
            onChange={(e) => setFormData(d => ({ ...d, name: e.target.value }))}
            placeholder="e.g., Blue Team"
            required
            data-testid="input-team-name"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="color">Team Color</Label>
          <Input
            id="color"
            type="color"
            value={formData.color}
            onChange={(e) => setFormData(d => ({ ...d, color: e.target.value }))}
            className="h-9"
            data-testid="input-team-color"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Team Members</Label>
        <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto p-2 border rounded-md">
          {availableGuests.map(guest => (
            <div
              key={guest.id}
              className={`flex items-center gap-2 p-2 rounded-md cursor-pointer transition-colors ${
                formData.members.includes(guest.id)
                  ? "bg-primary/10 border border-primary/30"
                  : "bg-muted hover-elevate"
              }`}
              onClick={() => toggleMember(guest.id)}
              data-testid={`team-member-${guest.id}`}
            >
              <div className="h-6 w-6 rounded-full bg-muted-foreground/20 flex items-center justify-center text-xs font-medium">
                {guest.name.charAt(0)}
              </div>
              <span className="text-sm truncate">{guest.name}</span>
              {guest.handicap !== null && (
                <span className="text-xs text-muted-foreground ml-auto">{guest.handicap}</span>
              )}
            </div>
          ))}
          {availableGuests.length === 0 && (
            <p className="text-sm text-muted-foreground col-span-2 text-center py-4">
              All guests assigned to teams
            </p>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          {formData.members.length} member{formData.members.length !== 1 ? "s" : ""} selected
        </p>
      </div>

      <div className="flex justify-end gap-3 pt-4">
        <Button type="button" variant="ghost" onClick={onCancel} data-testid="button-cancel-team">
          Cancel
        </Button>
        <Button type="submit" disabled={formData.members.length === 0} data-testid="button-save-team">
          Create Team
        </Button>
      </div>
    </form>
  );
}

function LeaderboardView({
  tournament,
  teams,
  scores,
  guests
}: {
  tournament: Tournament;
  teams: Team[];
  scores: Score[];
  guests: Guest[];
}) {
  const teamScores = teams.map(team => {
    const teamGuestIds = team.members || [];
    const teamScoreRecords = scores.filter(s => teamGuestIds.includes(s.guestId));
    const totalPoints = teamScoreRecords.reduce((sum, s) => sum + (s.points || 0), 0);
    const totalStrokes = teamScoreRecords.reduce((sum, s) => sum + (s.totalStrokes || 0), 0);
    
    return {
      team,
      totalPoints,
      totalStrokes,
      roundsPlayed: new Set(teamScoreRecords.map(s => s.roundId)).size
    };
  }).sort((a, b) => {
    if (tournament.format === "stableford") {
      return b.totalPoints - a.totalPoints;
    }
    return a.totalStrokes - b.totalStrokes;
  });

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-4">
          <CardTitle className="text-base font-medium flex items-center gap-2">
            <Trophy className="h-4 w-4" />
            Leaderboard
          </CardTitle>
          <Badge variant={tournament.isActive ? "default" : "secondary"}>
            {tournament.isActive ? "Live" : "Final"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {teamScores.map((entry, index) => (
          <div
            key={entry.team.id}
            className={`flex items-center gap-3 p-3 rounded-md ${
              index === 0 ? "bg-amber-50 dark:bg-amber-950/30" : "bg-muted/50"
            }`}
            data-testid={`leaderboard-${entry.team.id}`}
          >
            <div className="flex-shrink-0 w-8 text-center">
              {index === 0 ? (
                <Medal className="h-5 w-5 text-amber-500 mx-auto" />
              ) : (
                <span className="text-lg font-semibold text-muted-foreground">{index + 1}</span>
              )}
            </div>
            <div
              className="h-3 w-3 rounded-full flex-shrink-0"
              style={{ backgroundColor: entry.team.color || "#6b7280" }}
            />
            <div className="flex-1 min-w-0">
              <p className="font-medium">{entry.team.name}</p>
              <p className="text-xs text-muted-foreground">
                {(entry.team.members || []).length} players
              </p>
            </div>
            <div className="text-right">
              <p className="text-xl font-semibold tabular-nums">
                {tournament.format === "stableford" ? entry.totalPoints : entry.totalStrokes}
              </p>
              <p className="text-xs text-muted-foreground">
                {tournament.format === "stableford" ? "pts" : "strokes"}
              </p>
            </div>
          </div>
        ))}
        {teamScores.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-6">
            No scores recorded yet
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export function TournamentAdmin({
  tripId,
  tournaments,
  teams,
  rounds,
  scores,
  guests,
  onAddTournament,
  onUpdateTournament,
  onAddTeam,
  onAddRound
}: TournamentAdminProps) {
  const [isAddingTournament, setIsAddingTournament] = useState(false);
  const [isAddingTeam, setIsAddingTeam] = useState(false);
  const [selectedTournamentId, setSelectedTournamentId] = useState<string | null>(
    tournaments[0]?.id || null
  );

  const selectedTournament = tournaments.find(t => t.id === selectedTournamentId);
  const tournamentTeams = teams.filter(t => t.tournamentId === selectedTournamentId);
  const tournamentRounds = rounds.filter(r => r.tournamentId === selectedTournamentId);

  const handleAddTournament = (data: TournamentFormData) => {
    onAddTournament({
      tripId,
      name: data.name,
      format: data.format as any,
      rules: data.rules || null,
      handicapMethod: data.handicapMethod || null,
      prizePool: data.prizePool || null,
      isActive: true
    });
    setIsAddingTournament(false);
  };

  const handleAddTeam = (data: TeamFormData) => {
    if (!selectedTournamentId) return;
    onAddTeam({
      tournamentId: selectedTournamentId,
      name: data.name,
      color: data.color,
      members: data.members
    });
    setIsAddingTeam(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">Tournaments</h2>
          <p className="text-sm text-muted-foreground">
            {tournaments.length} tournament{tournaments.length !== 1 ? "s" : ""} configured
          </p>
        </div>
        <Dialog open={isAddingTournament} onOpenChange={setIsAddingTournament}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-tournament">
              <Plus className="h-4 w-4 mr-2" />
              New Tournament
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Tournament</DialogTitle>
            </DialogHeader>
            <TournamentForm
              onSubmit={handleAddTournament}
              onCancel={() => setIsAddingTournament(false)}
            />
          </DialogContent>
        </Dialog>
      </div>

      {tournaments.length > 0 ? (
        <Tabs value={selectedTournamentId || undefined} onValueChange={setSelectedTournamentId}>
          <TabsList className="mb-4">
            {tournaments.map(t => (
              <TabsTrigger key={t.id} value={t.id} data-testid={`tab-tournament-${t.id}`}>
                {t.name}
              </TabsTrigger>
            ))}
          </TabsList>

          {selectedTournament && (
            <TabsContent value={selectedTournament.id} className="space-y-6">
              <Card>
                <CardContent className="flex items-center justify-between gap-4 py-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-lg">{selectedTournament.name}</h3>
                      <Badge variant="secondary" className="capitalize">
                        {selectedTournament.format?.replace("_", " ")}
                      </Badge>
                    </div>
                    {selectedTournament.rules && (
                      <p className="text-sm text-muted-foreground">{selectedTournament.rules}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant={selectedTournament.isActive ? "secondary" : "default"}
                      size="sm"
                      onClick={() => onUpdateTournament(selectedTournament.id, { isActive: !selectedTournament.isActive })}
                      data-testid="button-toggle-tournament"
                    >
                      {selectedTournament.isActive ? (
                        <>
                          <Pause className="h-3 w-3 mr-1" />
                          Pause
                        </>
                      ) : (
                        <>
                          <Play className="h-3 w-3 mr-1" />
                          Resume
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <div className="grid lg:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <h3 className="font-medium flex items-center gap-2">
                      <Users className="h-4 w-4" />
                      Teams
                    </h3>
                    <Dialog open={isAddingTeam} onOpenChange={setIsAddingTeam}>
                      <DialogTrigger asChild>
                        <Button variant="ghost" size="sm" data-testid="button-add-team">
                          <Plus className="h-3 w-3 mr-1" />
                          Add Team
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Create Team</DialogTitle>
                        </DialogHeader>
                        <TeamForm
                          guests={guests}
                          existingTeams={tournamentTeams}
                          onSubmit={handleAddTeam}
                          onCancel={() => setIsAddingTeam(false)}
                        />
                      </DialogContent>
                    </Dialog>
                  </div>

                  <div className="space-y-3">
                    {tournamentTeams.map(team => (
                      <Card key={team.id} data-testid={`team-card-${team.id}`}>
                        <CardContent className="py-3">
                          <div className="flex items-center gap-3 mb-2">
                            <div
                              className="h-4 w-4 rounded-full"
                              style={{ backgroundColor: team.color || "#6b7280" }}
                            />
                            <h4 className="font-medium">{team.name}</h4>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {(team.members || []).map(memberId => {
                              const guest = guests.find(g => g.id === memberId);
                              return guest ? (
                                <Badge key={memberId} variant="secondary" className="text-xs">
                                  {guest.name}
                                  {guest.handicap !== null && ` (${guest.handicap})`}
                                </Badge>
                              ) : null;
                            })}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                    {tournamentTeams.length === 0 && (
                      <Card>
                        <CardContent className="py-8 text-center">
                          <Users className="h-8 w-8 text-muted-foreground/50 mx-auto mb-2" />
                          <p className="text-sm text-muted-foreground">No teams created yet</p>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                </div>

                <LeaderboardView
                  tournament={selectedTournament}
                  teams={tournamentTeams}
                  scores={scores.filter(s => tournamentRounds.some(r => r.id === s.roundId))}
                  guests={guests}
                />
              </div>
            </TabsContent>
          )}
        </Tabs>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Trophy className="h-12 w-12 text-muted-foreground/50 mb-3" />
            <h3 className="font-medium mb-1">No tournaments yet</h3>
            <p className="text-sm text-muted-foreground text-center mb-4">
              Create a tournament to track competition and scores
            </p>
            <Button onClick={() => setIsAddingTournament(true)} data-testid="button-create-first-tournament">
              <Plus className="h-4 w-4 mr-2" />
              Create Tournament
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
