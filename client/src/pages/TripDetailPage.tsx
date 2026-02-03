import { useEffect, useState } from "react";
import { useParams, Link, useNavigate, useSearchParams } from "react-router-dom";
import { http } from "@/lib/http";

type Trip = {
  id: string;
  name: string;
  destination: string;
  start_date: string | null;
  nights: number | null;
  invite_code: string | null;
};

type Round = {
  id: string;
  trip_id: string;
  course_name: string;
  date: string;
  notes: string | null;
  created_at: string;
};

type RoundFormState = {
  course_name: string;
  date: string;
  notes: string;
};

type ItineraryBlock = {
  id: string;
  trip_id: string;
  date: string;
  start_time: string | null;
  title: string;
  type: string;
  notes: string | null;
  round_id: string | null;
  created_at: string;
};

type ItineraryFormState = {
  date: string;
  start_time: string;
  title: string;
  type: string;
  notes: string;
  round_id: string;
};

type ExpenseSplit = {
  id: string;
  expense_id: string;
  member: string;
  amount_owed: number;
  is_paid: boolean;
  created_at: string;
};

type Expense = {
  id: string;
  trip_id: string;
  paid_by: string;
  amount: number;
  description: string;
  category: string;
  expense_date: string;
  created_at: string;
  splits: ExpenseSplit[];
};

type TripMember = {
  id: string;
  trip_id: string;
  name: string;
  created_at: string;
};

type ExpenseFormState = {
  paid_by: string;
  amount: string;
  description: string;
  category: string;
  expense_date: string;
  selectedMembers: string[];
};

type MemberBalance = {
  member: string;
  paid: number;
  owed: number;
  net: number;
};

type Transfer = {
  from: string;
  to: string;
  amount: number;
};

type BalancesData = {
  members: MemberBalance[];
  transfers: Transfer[];
};

// Builder block type for preview (from /api/trips/:id/itinerary/builder)
type BuilderBlock = {
  id: string;
  tripId: string;
  dayDate: string;
  sortOrder: number;
  blockType: string;
  category: string;
  title: string;
  startTime?: string;
  duration?: number;
  location?: string;
  notes?: string;
  status: string;
};

export default function TripDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [rounds, setRounds] = useState<Round[]>([]);
  const [roundsLoading, setRoundsLoading] = useState(true);
  const [roundForm, setRoundForm] = useState<RoundFormState>({
    course_name: "",
    date: "",
    notes: "",
  });
  const [isSubmittingRound, setIsSubmittingRound] = useState(false);
  const [itineraryBlocks, setItineraryBlocks] = useState<ItineraryBlock[]>([]);
  const [itineraryLoading, setItineraryLoading] = useState(true);
  const [itineraryForm, setItineraryForm] = useState<ItineraryFormState>({
    date: "",
    start_time: "",
    title: "",
    type: "misc",
    notes: "",
    round_id: "",
  });
  const [isSubmittingItinerary, setIsSubmittingItinerary] = useState(false);
  const [tripMembers, setTripMembers] = useState<TripMember[]>([]);
  const [membersLoading, setMembersLoading] = useState(true);
  const [memberName, setMemberName] = useState("");
  const [isSubmittingMember, setIsSubmittingMember] = useState(false);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [expensesLoading, setExpensesLoading] = useState(true);
  const [expenseForm, setExpenseForm] = useState<ExpenseFormState>({
    paid_by: "",
    amount: "",
    description: "",
    category: "misc",
    expense_date: "",
    selectedMembers: [],
  });
  const [isSubmittingExpense, setIsSubmittingExpense] = useState(false);
  const [balances, setBalances] = useState<BalancesData | null>(null);
  const [balancesLoading, setBalancesLoading] = useState(true);
  const [inviteCodeCopied, setInviteCodeCopied] = useState(false);
  const [joinUrlCopied, setJoinUrlCopied] = useState(false);
  const [showJoinedBanner, setShowJoinedBanner] = useState(false);
  // Builder preview state
  const [builderBlocks, setBuilderBlocks] = useState<BuilderBlock[]>([]);
  const [builderLoading, setBuilderLoading] = useState(true);
  // Itinerary publish state (read from localStorage - matches ItineraryBuilderPage)
  const isItineraryPublished = id ? localStorage.getItem(`itinerary-published-${id}`) === "true" : false;
  // Legacy form toggle (collapsed by default)
  const [showLegacyForm, setShowLegacyForm] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const loadTrip = async () => {
      try {
        const data = await http.get<Trip>(`/api/trips/${id}`);
        if (isMounted) {
          setTrip(data);
          setError(null);
        }
      } catch (fetchError: unknown) {
        if (isMounted) {
          const message =
            fetchError instanceof Error
              ? fetchError.message
              : "Failed to load trip";
          setError(message);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadTrip();

    return () => {
      isMounted = false;
    };
  }, [id]);

  useEffect(() => {
    let isMounted = true;

    const loadRounds = async () => {
      try {
        const response = await fetch(
          `${import.meta.env.VITE_API_URL}/api/trips/${id}/rounds`,
        );
        if (!response.ok) {
          throw new Error(`Request failed with ${response.status}`);
        }
        const data = (await response.json()) as Round[];
        if (isMounted) {
          setRounds(data);
        }
      } catch (fetchError: unknown) {
        if (isMounted) {
          setRounds([]);
        }
      } finally {
        if (isMounted) {
          setRoundsLoading(false);
        }
      }
    };

    if (id) {
      loadRounds();
    }

    return () => {
      isMounted = false;
    };
  }, [id]);

  useEffect(() => {
    let isMounted = true;

    const loadItinerary = async () => {
      try {
        const response = await fetch(
          `${import.meta.env.VITE_API_URL}/api/trips/${id}/itinerary`,
        );
        if (!response.ok) {
          throw new Error(`Request failed with ${response.status}`);
        }
        const data = (await response.json()) as ItineraryBlock[];
        if (isMounted) {
          setItineraryBlocks(data);
        }
      } catch (fetchError: unknown) {
        if (isMounted) {
          setItineraryBlocks([]);
        }
      } finally {
        if (isMounted) {
          setItineraryLoading(false);
        }
      }
    };

    if (id) {
      loadItinerary();
    }

    return () => {
      isMounted = false;
    };
  }, [id]);

  // Fetch builder blocks for preview
  useEffect(() => {
    let isMounted = true;

    const loadBuilderBlocks = async () => {
      try {
        const data = await http.get<BuilderBlock[]>(`/api/trips/${id}/itinerary/builder`);
        if (isMounted) {
          // Sort by dayDate asc, then sortOrder asc
          const sorted = [...data].sort((a, b) => {
            if (a.dayDate !== b.dayDate) return a.dayDate.localeCompare(b.dayDate);
            return a.sortOrder - b.sortOrder;
          });
          setBuilderBlocks(sorted);
        }
      } catch {
        if (isMounted) {
          setBuilderBlocks([]);
        }
      } finally {
        if (isMounted) {
          setBuilderLoading(false);
        }
      }
    };

    if (id) {
      loadBuilderBlocks();
    }

    return () => {
      isMounted = false;
    };
  }, [id]);

  useEffect(() => {
    let isMounted = true;

    const loadExpenses = async () => {
      try {
        const response = await fetch(
          `${import.meta.env.VITE_API_URL}/api/trips/${id}/expenses`,
        );
        if (!response.ok) {
          throw new Error(`Request failed with ${response.status}`);
        }
        const data = (await response.json()) as Expense[];
        if (isMounted) {
          setExpenses(data);
        }
      } catch (fetchError: unknown) {
        if (isMounted) {
          setExpenses([]);
        }
      } finally {
        if (isMounted) {
          setExpensesLoading(false);
        }
      }
    };

    if (id) {
      loadExpenses();
    }

    return () => {
      isMounted = false;
    };
  }, [id]);

  useEffect(() => {
    let isMounted = true;

    const loadMembers = async () => {
      try {
        const response = await fetch(
          `${import.meta.env.VITE_API_URL}/api/trips/${id}/members`,
        );
        if (!response.ok) {
          throw new Error(`Request failed with ${response.status}`);
        }
        const data = (await response.json()) as TripMember[];
        if (isMounted) {
          setTripMembers(data);
        }
      } catch (fetchError: unknown) {
        if (isMounted) {
          setTripMembers([]);
        }
      } finally {
        if (isMounted) {
          setMembersLoading(false);
        }
      }
    };

    if (id) {
      loadMembers();
    }

    return () => {
      isMounted = false;
    };
  }, [id]);

  useEffect(() => {
    const storedMemberId = localStorage.getItem("tripMemberId");
    if (storedMemberId && tripMembers.length > 0) {
      const currentMember = tripMembers.find(m => m.id === storedMemberId);
      if (currentMember) {
        const updates: Partial<ExpenseFormState> = {};
        if (!expenseForm.paid_by) {
          updates.paid_by = currentMember.name;
        }
        if (expenseForm.selectedMembers.length === 0) {
          updates.selectedMembers = [currentMember.name];
        }
        if (Object.keys(updates).length > 0) {
          setExpenseForm(current => ({ ...current, ...updates }));
        }
      }
    }
  }, [tripMembers]);

  useEffect(() => {
    let isMounted = true;

    const loadBalances = async () => {
      try {
        const response = await fetch(
          `${import.meta.env.VITE_API_URL}/api/trips/${id}/balances`,
        );
        if (!response.ok) {
          throw new Error(`Request failed with ${response.status}`);
        }
        const data = (await response.json()) as BalancesData;
        if (isMounted) {
          setBalances(data);
        }
      } catch (fetchError: unknown) {
        if (isMounted) {
          setBalances({ members: [], transfers: [] });
        }
      } finally {
        if (isMounted) {
          setBalancesLoading(false);
        }
      }
    };

    if (id) {
      loadBalances();
    }

    return () => {
      isMounted = false;
    };
  }, [id]);

  useEffect(() => {
    if (searchParams.get("joined") === "true") {
      setShowJoinedBanner(true);
      searchParams.delete("joined");
      setSearchParams(searchParams, { replace: true });
      setTimeout(() => setShowJoinedBanner(false), 2000);
    }
  }, [searchParams, setSearchParams]);

  const getDateRange = (startDate: string | null, nights: number | null): string => {
    if (!startDate || !nights) return "N/A";

    const start = new Date(startDate);
    const end = new Date(startDate);
    end.setDate(end.getDate() + nights);

    const formatOptions: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' };
    const startFormatted = start.toLocaleDateString('en-US', formatOptions);
    const endFormatted = end.toLocaleDateString('en-US', formatOptions);

    return `${startFormatted} – ${endFormatted}`;
  };

  const refetchBalances = async () => {
    if (!id) return;

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/trips/${id}/balances`,
      );
      if (!response.ok) {
        throw new Error(`Request failed with ${response.status}`);
      }
      const data = (await response.json()) as BalancesData;
      setBalances(data);
    } catch (fetchError: unknown) {
      setBalances({ members: [], transfers: [] });
    }
  };

  const handleDelete = async () => {
    if (!id) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this trip? This action cannot be undone."
    );

    if (!confirmed) return;

    setIsDeleting(true);
    setError(null);

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/trips/${id}`,
        {
          method: "DELETE",
        },
      );

      if (!response.ok) {
        throw new Error(`Request failed with ${response.status}`);
      }

      navigate("/my-trips");
    } catch (deleteError: unknown) {
      const message =
        deleteError instanceof Error
          ? deleteError.message
          : "Failed to delete trip";
      setError(message);
      setIsDeleting(false);
    }
  };

  const handleRoundFormChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target;
    setRoundForm((current) => ({ ...current, [name]: value }));
  };

  const handleRoundSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!id) return;

    setIsSubmittingRound(true);

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/trips/${id}/rounds`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(roundForm),
        },
      );

      if (!response.ok) {
        throw new Error(`Request failed with ${response.status}`);
      }

      const newRound = (await response.json()) as Round;
      setRounds((current) => [...current, newRound]);
      setRoundForm({ course_name: "", date: "", notes: "" });
    } catch (submitError: unknown) {
      const message =
        submitError instanceof Error
          ? submitError.message
          : "Failed to create round";
      setError(message);
    } finally {
      setIsSubmittingRound(false);
    }
  };

  const handleRoundDelete = async (roundId: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this round?"
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/rounds/${roundId}`,
        {
          method: "DELETE",
        },
      );

      if (!response.ok) {
        throw new Error(`Request failed with ${response.status}`);
      }

      setRounds((current) => current.filter((r) => r.id !== roundId));
    } catch (deleteError: unknown) {
      const message =
        deleteError instanceof Error
          ? deleteError.message
          : "Failed to delete round";
      setError(message);
    }
  };

  const handleItineraryFormChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = event.target;
    setItineraryForm((current) => ({ ...current, [name]: value }));
  };

  const handleItinerarySubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!id) return;

    setIsSubmittingItinerary(true);

    try {
      const payload = {
        ...itineraryForm,
        round_id: itineraryForm.round_id || undefined,
      };

      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/trips/${id}/itinerary`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        },
      );

      if (!response.ok) {
        throw new Error(`Request failed with ${response.status}`);
      }

      const newBlock = (await response.json()) as ItineraryBlock;
      setItineraryBlocks((current) => [...current, newBlock]);
      setItineraryForm({ date: "", start_time: "", title: "", type: "misc", notes: "", round_id: "" });
    } catch (submitError: unknown) {
      const message =
        submitError instanceof Error
          ? submitError.message
          : "Failed to create itinerary block";
      setError(message);
    } finally {
      setIsSubmittingItinerary(false);
    }
  };

  const handleItineraryDelete = async (blockId: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this itinerary block?"
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/itinerary/${blockId}`,
        {
          method: "DELETE",
        },
      );

      if (!response.ok) {
        throw new Error(`Request failed with ${response.status}`);
      }

      setItineraryBlocks((current) => current.filter((b) => b.id !== blockId));
    } catch (deleteError: unknown) {
      const message =
        deleteError instanceof Error
          ? deleteError.message
          : "Failed to delete itinerary block";
      setError(message);
    }
  };

  const handleMemberSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!id) return;

    setIsSubmittingMember(true);

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/trips/${id}/members`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ name: memberName }),
        },
      );

      if (!response.ok) {
        throw new Error(`Request failed with ${response.status}`);
      }

      const newMember = (await response.json()) as TripMember;
      setTripMembers((current) => [...current, newMember]);
      setMemberName("");
    } catch (submitError: unknown) {
      const message =
        submitError instanceof Error
          ? submitError.message
          : "Failed to add member";
      setError(message);
    } finally {
      setIsSubmittingMember(false);
    }
  };

  const handleMemberDelete = async (memberId: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this member?"
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/trip-members/${memberId}`,
        {
          method: "DELETE",
        },
      );

      if (!response.ok) {
        throw new Error(`Request failed with ${response.status}`);
      }

      setTripMembers((current) => current.filter((m) => m.id !== memberId));
    } catch (deleteError: unknown) {
      const message =
        deleteError instanceof Error
          ? deleteError.message
          : "Failed to delete member";
      setError(message);
    }
  };

  const handleExpenseFormChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = event.target;
    setExpenseForm((current) => ({ ...current, [name]: value }));
  };

  const handleMemberCheckboxChange = (memberName: string, checked: boolean) => {
    setExpenseForm((current) => {
      const newSelected = checked
        ? [...current.selectedMembers, memberName]
        : current.selectedMembers.filter((m) => m !== memberName);
      return { ...current, selectedMembers: newSelected };
    });
  };

  const handleExpenseSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!id) return;

    setIsSubmittingExpense(true);

    try {
      if (expenseForm.selectedMembers.length === 0) {
        setError("Please select at least one member to split with");
        setIsSubmittingExpense(false);
        return;
      }

      const payload = {
        paid_by: expenseForm.paid_by,
        amount: parseFloat(expenseForm.amount),
        description: expenseForm.description,
        category: expenseForm.category,
        expense_date: expenseForm.expense_date,
        split_method: "equal" as const,
        members: expenseForm.selectedMembers,
      };

      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/trips/${id}/expenses`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        },
      );

      if (!response.ok) {
        throw new Error(`Request failed with ${response.status}`);
      }

      const { expense, splits } = (await response.json()) as { expense: Expense; splits: ExpenseSplit[] };
      const newExpense = { ...expense, splits };
      setExpenses((current) => [newExpense, ...current]);
      setExpenseForm({
        paid_by: "",
        amount: "",
        description: "",
        category: "misc",
        expense_date: "",
        selectedMembers: [],
      });
      await refetchBalances();
    } catch (submitError: unknown) {
      const message =
        submitError instanceof Error
          ? submitError.message
          : "Failed to create expense";
      setError(message);
    } finally {
      setIsSubmittingExpense(false);
    }
  };

  const handleExpenseDelete = async (expenseId: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this expense?"
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/expenses/${expenseId}`,
        {
          method: "DELETE",
        },
      );

      if (!response.ok) {
        throw new Error(`Request failed with ${response.status}`);
      }

      setExpenses((current) => current.filter((e) => e.id !== expenseId));
      await refetchBalances();
    } catch (deleteError: unknown) {
      const message =
        deleteError instanceof Error
          ? deleteError.message
          : "Failed to delete expense";
      setError(message);
    }
  };

  return (
    <div style={{ padding: 40 }}>
      <p>
        <Link to="/my-trips">← Back to trips</Link>
      </p>
      {loading ? <p>Loading...</p> : null}
      {error ? <p>Error: {error}</p> : null}
      {!loading && !error && trip ? (
        <div>
          {showJoinedBanner ? (
            <div style={{
              marginTop: 20,
              marginBottom: 20,
              padding: 16,
              backgroundColor: "#d4edda",
              border: "1px solid #c3e6cb",
              borderRadius: 8,
              color: "#155724",
              fontWeight: "bold"
            }}>
              You've joined this trip 🎉
            </div>
          ) : null}

          <div style={{
            marginTop: showJoinedBanner ? 0 : 20,
            padding: 24,
            border: "2px solid #333",
            borderRadius: 8,
            backgroundColor: "#fafafa"
          }}>
            <h1 style={{ margin: "0 0 16px 0", fontSize: "2em" }}>{trip.name}</h1>
            <div style={{ marginBottom: 8, fontSize: "1.1em" }}>
              <strong>Destination:</strong> {trip.destination}
            </div>
            <div style={{ marginBottom: 20, fontSize: "1.1em" }}>
              <strong>Dates:</strong> {getDateRange(trip.start_date, trip.nights)}
            </div>

            {trip.invite_code ? (
              <div style={{ marginTop: 20, paddingTop: 20, borderTop: "1px solid #ddd" }}>
                <div style={{ fontWeight: "bold", marginBottom: 8 }}>Invite Code</div>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <code style={{
                    fontSize: "1.5em",
                    fontWeight: "bold",
                    letterSpacing: "0.1em",
                    padding: "8px 16px",
                    backgroundColor: "white",
                    border: "2px solid #ddd",
                    borderRadius: 4
                  }}>
                    {trip.invite_code}
                  </code>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(trip.invite_code!);
                      setInviteCodeCopied(true);
                      setTimeout(() => setInviteCodeCopied(false), 1500);
                    }}
                    style={{ padding: "8px 16px" }}
                  >
                    {inviteCodeCopied ? "Copied!" : "Copy"}
                  </button>
                </div>
                <div style={{ fontSize: "0.9em", color: "#666", marginTop: 8 }}>
                  Share this code with others to invite them to your trip.
                </div>
                <div style={{ marginTop: 16, paddingTop: 16, borderTop: "1px solid #ddd" }}>
                  <div style={{ fontWeight: "bold", marginBottom: 8 }}>Join Link</div>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <code style={{
                      fontSize: "0.9em",
                      padding: "8px 12px",
                      backgroundColor: "white",
                      border: "1px solid #ddd",
                      borderRadius: 4,
                      flex: 1,
                      overflowX: "auto"
                    }}>
                      {window.location.origin}/join?code={trip.invite_code}
                    </code>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(`${window.location.origin}/join?code=${trip.invite_code}`);
                        setJoinUrlCopied(true);
                        setTimeout(() => setJoinUrlCopied(false), 1500);
                      }}
                      style={{ padding: "8px 16px" }}
                    >
                      {joinUrlCopied ? "Copied!" : "Copy"}
                    </button>
                  </div>
                  <div style={{ fontSize: "0.9em", color: "#666", marginTop: 8 }}>
                    Send this link to invite someone directly.
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          <div style={{ marginTop: 20 }}>
            <Link to={`/edit-trip/${trip.id}`}>
              <button>Edit Trip</button>
            </Link>
            {" "}
            <button onClick={handleDelete} disabled={isDeleting}>
              {isDeleting ? "Deleting..." : "Delete Trip"}
            </button>
          </div>

          <div style={{ marginTop: 60 }}>
            <h2>Members</h2>
            {(() => {
              const storedName = localStorage.getItem("memberName");
              return storedName ? (
                <div style={{ fontSize: "0.9em", color: "#666", marginTop: 8 }}>
                  You: {storedName}
                </div>
              ) : null;
            })()}

            <div style={{ marginTop: 20 }}>
              <h3>Add Member</h3>
              <form onSubmit={handleMemberSubmit}>
                <div>
                  <label>
                    Name
                    <input
                      value={memberName}
                      onChange={(e) => setMemberName(e.target.value)}
                      required
                    />
                  </label>
                </div>
                <button type="submit" disabled={isSubmittingMember}>
                  {isSubmittingMember ? "Adding..." : "Add Member"}
                </button>
              </form>
            </div>

            <div style={{ marginTop: 40 }}>
              <h3>All Members</h3>
              {membersLoading ? <p>Loading members...</p> : null}
              {!membersLoading && tripMembers.length === 0 ? <p>No members yet.</p> : null}
              {!membersLoading && tripMembers.length > 0 ? (
                <ul>
                  {tripMembers.map((member) => (
                    <li key={member.id} style={{ marginBottom: 10 }}>
                      <span>{member.name}</span>
                      <button
                        onClick={() => handleMemberDelete(member.id)}
                        style={{ marginLeft: 10 }}
                      >
                        Delete
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>

          <div style={{ marginTop: 60 }}>
            <h2>Rounds</h2>

            <div style={{ marginTop: 20 }}>
              <h3>Add Round</h3>
              <form onSubmit={handleRoundSubmit}>
                <div>
                  <label>
                    Course Name
                    <input
                      name="course_name"
                      value={roundForm.course_name}
                      onChange={handleRoundFormChange}
                      required
                    />
                  </label>
                </div>
                <div>
                  <label>
                    Date
                    <input
                      type="date"
                      name="date"
                      value={roundForm.date}
                      onChange={handleRoundFormChange}
                      required
                    />
                  </label>
                </div>
                <div>
                  <label>
                    Notes
                    <textarea
                      name="notes"
                      value={roundForm.notes}
                      onChange={handleRoundFormChange}
                      rows={3}
                    />
                  </label>
                </div>
                <button type="submit" disabled={isSubmittingRound}>
                  {isSubmittingRound ? "Adding..." : "Add Round"}
                </button>
              </form>
            </div>

            <div style={{ marginTop: 40 }}>
              <h3>All Rounds</h3>
              {roundsLoading ? <p>Loading rounds...</p> : null}
              {!roundsLoading && rounds.length === 0 ? <p>No rounds yet — add the first tee time.</p> : null}
              {!roundsLoading && rounds.length > 0 ? (
                <ul>
                  {rounds.map((round) => (
                    <li key={round.id} id={`round-${round.id}`} style={{ marginBottom: 20 }}>
                      <div><strong>{round.course_name}</strong></div>
                      <div>Date: {new Date(round.date).toLocaleDateString()}</div>
                      {round.notes ? <div>Notes: {round.notes}</div> : null}
                      <div style={{ marginTop: 10 }}>
                        <button onClick={() => handleRoundDelete(round.id)}>
                          Delete Round
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>

          <div className="mt-16">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <h2 className="m-0 text-xl font-semibold">Itinerary</h2>
                {/* Status pill */}
                <span
                  className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                    isItineraryPublished
                      ? "bg-green-100 text-green-700"
                      : "bg-yellow-100 text-yellow-700"
                  }`}
                >
                  {isItineraryPublished ? "Final" : "Draft"}
                </span>
              </div>
              <Link to={`/trip/${id}/itinerary-builder`}>
                <button className="px-5 py-2.5 bg-blue-600 text-white font-semibold rounded-md hover:bg-blue-700 transition-colors">
                  {isItineraryPublished ? "View Itinerary" : "Edit Itinerary"}
                </button>
              </Link>
            </div>

            {/* Status text */}
            <p className="mt-2 text-sm text-gray-500">
              {isItineraryPublished ? "Final itinerary" : "Still being planned"}
            </p>

            {/* Builder Preview - next 6 blocks */}
            <div className="mt-5">
              {builderLoading ? (
                <p className="text-gray-500">Loading preview...</p>
              ) : builderBlocks.length === 0 ? (
                <p className="text-gray-500 italic">
                  Nothing scheduled yet. Use the Itinerary Builder to add events.
                </p>
              ) : (
                <div className="border border-gray-200 rounded-lg overflow-hidden">
                  {builderBlocks.slice(0, 6).map((block, idx) => (
                    <div
                      key={block.id}
                      className={`px-4 py-3 flex gap-4 items-start ${
                        idx < Math.min(builderBlocks.length, 6) - 1 ? "border-b border-gray-200" : ""
                      }`}
                    >
                      <div className="min-w-[80px] text-gray-500 text-sm">
                        {new Date(block.dayDate + "T12:00:00").toLocaleDateString("en-US", {
                          weekday: "short",
                          month: "short",
                          day: "numeric",
                        })}
                        {block.startTime && (
                          <div className="font-medium">{block.startTime}</div>
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="font-medium text-gray-900">{block.title}</div>
                        {block.location && (
                          <div className="text-gray-400 text-sm">{block.location}</div>
                        )}
                      </div>
                    </div>
                  ))}
                  {builderBlocks.length > 6 && (
                    <div className="px-4 py-2 bg-gray-50 text-center">
                      <Link
                        to={`/trip/${id}/itinerary-builder`}
                        className="text-blue-600 text-sm hover:underline"
                      >
                        +{builderBlocks.length - 6} more in builder
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Legacy form toggle */}
            <div className="mt-6">
              <button
                type="button"
                onClick={() => setShowLegacyForm(!showLegacyForm)}
                className="bg-transparent border-none text-gray-500 text-sm cursor-pointer p-0 hover:text-gray-700"
              >
                {showLegacyForm ? "▼" : "▶"} Legacy: Add Item (advanced)
              </button>
            </div>

            {showLegacyForm && (
              <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                <h3 className="m-0 mb-4 text-base font-medium">Add Itinerary Item</h3>
                <form onSubmit={handleItinerarySubmit}>
                  <div>
                    <label>
                      Date
                      <input
                        type="date"
                        name="date"
                        value={itineraryForm.date}
                        onChange={handleItineraryFormChange}
                        required
                      />
                    </label>
                  </div>
                  <div>
                    <label>
                      Start Time (optional)
                      <input
                        type="time"
                        name="start_time"
                        value={itineraryForm.start_time}
                        onChange={handleItineraryFormChange}
                      />
                    </label>
                  </div>
                  <div>
                    <label>
                      Title
                      <input
                        name="title"
                        value={itineraryForm.title}
                        onChange={handleItineraryFormChange}
                        required
                      />
                    </label>
                  </div>
                  <div>
                    <label>
                      Type
                      <select
                        name="type"
                        value={itineraryForm.type}
                        onChange={handleItineraryFormChange}
                        required
                      >
                        <option value="golf">Golf</option>
                        <option value="meal">Meal</option>
                        <option value="travel">Travel</option>
                        <option value="lodging">Lodging</option>
                        <option value="misc">Misc</option>
                      </select>
                    </label>
                  </div>
                  <div>
                    <label>
                      Link to Round (optional)
                      <select
                        name="round_id"
                        value={itineraryForm.round_id}
                        onChange={handleItineraryFormChange}
                      >
                        <option value="">None</option>
                        {rounds.map((round) => (
                          <option key={round.id} value={round.id}>
                            {round.course_name} - {new Date(round.date).toLocaleDateString()}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <div>
                    <label>
                      Notes
                      <textarea
                        name="notes"
                        value={itineraryForm.notes}
                        onChange={handleItineraryFormChange}
                        rows={3}
                      />
                    </label>
                  </div>
                  <button type="submit" disabled={isSubmittingItinerary}>
                    {isSubmittingItinerary ? "Adding..." : "Add itinerary item"}
                  </button>
                </form>

                <div className="mt-6">
                  <h4 className="text-sm font-medium text-gray-700">Legacy Blocks</h4>
                  {itineraryLoading ? <p className="text-gray-500 text-sm">Loading...</p> : null}
                  {!itineraryLoading && itineraryBlocks.length === 0 ? <p className="text-gray-500 text-sm">None.</p> : null}
                  {!itineraryLoading && itineraryBlocks.length > 0 ? (
                    <ul className="m-0 pl-5 text-sm">
                      {itineraryBlocks.map((block) => (
                        <li key={block.id} className="mb-2">
                          <strong>{block.title}</strong> ({block.type})
                          {block.start_time && <span className="ml-2 text-gray-500">{block.start_time}</span>}
                          <button
                            onClick={() => handleItineraryDelete(block.id)}
                            className="ml-3 text-xs text-red-600 hover:text-red-800"
                          >
                            Delete
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </div>
            )}
          </div>

          <div style={{ marginTop: 60 }}>
            <h2>Expenses</h2>

            <div style={{ marginTop: 20 }}>
              <h3>Add Expense</h3>
              <form onSubmit={handleExpenseSubmit}>
                <div>
                  <label>
                    Paid By
                    <select
                      name="paid_by"
                      value={expenseForm.paid_by}
                      onChange={handleExpenseFormChange}
                      required
                    >
                      <option value="">Select member</option>
                      {tripMembers.map((member) => (
                        <option key={member.id} value={member.name}>
                          {member.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div>
                  <label>
                    Amount
                    <input
                      type="number"
                      step="0.01"
                      name="amount"
                      value={expenseForm.amount}
                      onChange={handleExpenseFormChange}
                      required
                    />
                  </label>
                </div>
                <div>
                  <label>
                    Description
                    <input
                      name="description"
                      value={expenseForm.description}
                      onChange={handleExpenseFormChange}
                      required
                    />
                  </label>
                </div>
                <div>
                  <label>
                    Category
                    <select
                      name="category"
                      value={expenseForm.category}
                      onChange={handleExpenseFormChange}
                      required
                    >
                      <option value="misc">Misc</option>
                      <option value="lodging">Lodging</option>
                      <option value="meals">Meals</option>
                      <option value="golf">Golf</option>
                      <option value="travel">Travel</option>
                    </select>
                  </label>
                </div>
                <div>
                  <label>
                    Date
                    <input
                      type="date"
                      name="expense_date"
                      value={expenseForm.expense_date}
                      onChange={handleExpenseFormChange}
                      required
                    />
                  </label>
                </div>
                <div>
                  <label>Split With (select members)</label>
                  {tripMembers.length === 0 ? (
                    <p style={{ fontSize: "0.9em", color: "#666" }}>
                      Add members first to split expenses
                    </p>
                  ) : (
                    <div style={{ marginTop: 8 }}>
                      {tripMembers.map((member) => (
                        <div key={member.id} style={{ marginBottom: 4 }}>
                          <label>
                            <input
                              type="checkbox"
                              checked={expenseForm.selectedMembers.includes(member.name)}
                              onChange={(e) => handleMemberCheckboxChange(member.name, e.target.checked)}
                            />
                            {" "}
                            {member.name}
                          </label>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div style={{ fontSize: "0.9em", color: "#666", marginTop: 8 }}>
                  Split Method: Equal
                </div>
                <button type="submit" disabled={isSubmittingExpense}>
                  {isSubmittingExpense ? "Adding..." : "Add Expense"}
                </button>
              </form>
            </div>

            <div style={{ marginTop: 40 }}>
              <h3>All Expenses</h3>
              {expensesLoading ? <p>Loading expenses...</p> : null}
              {!expensesLoading && expenses.length === 0 ? <p>No expenses yet.</p> : null}
              {!expensesLoading && expenses.length > 0 ? (
                <ul>
                  {expenses.map((expense) => (
                    <li key={expense.id} style={{ marginBottom: 30, borderBottom: "1px solid #eee", paddingBottom: 15 }}>
                      <div>
                        <strong>{expense.description}</strong> - ${expense.amount.toFixed(2)}
                      </div>
                      <div style={{ fontSize: "0.9em", color: "#666" }}>
                        Paid by {expense.paid_by} • {expense.category} • {new Date(expense.expense_date).toLocaleDateString()}
                      </div>
                      <div style={{ marginTop: 8 }}>
                        <strong style={{ fontSize: "0.9em" }}>Splits:</strong>
                        <ul style={{ marginTop: 4, paddingLeft: 20 }}>
                          {expense.splits.map((split) => (
                            <li key={split.id} style={{ fontSize: "0.9em" }}>
                              {split.member} owes ${split.amount_owed.toFixed(2)}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div style={{ marginTop: 10 }}>
                        <button onClick={() => handleExpenseDelete(expense.id)}>
                          Delete Expense
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>

          <div style={{ marginTop: 60 }}>
            <h2>Balances</h2>

            {balancesLoading ? <p>Loading balances...</p> : null}
            {!balancesLoading && balances && balances.members.length === 0 ? (
              <p>No expenses recorded yet.</p>
            ) : null}
            {!balancesLoading && balances && balances.members.length > 0 ? (
              <div>
                <div style={{ marginTop: 20 }}>
                  <h3>Member Balances</h3>
                  <table style={{ width: "100%", borderCollapse: "collapse" }}>
                    <thead>
                      <tr style={{ borderBottom: "2px solid #333" }}>
                        <th style={{ textAlign: "left", padding: "8px 12px" }}>Member</th>
                        <th style={{ textAlign: "right", padding: "8px 12px" }}>Paid</th>
                        <th style={{ textAlign: "right", padding: "8px 12px" }}>Owes</th>
                        <th style={{ textAlign: "right", padding: "8px 12px" }}>Net</th>
                      </tr>
                    </thead>
                    <tbody>
                      {balances.members.map((member) => (
                        <tr key={member.member} style={{ borderBottom: "1px solid #ccc" }}>
                          <td style={{ padding: "8px 12px" }}>{member.member}</td>
                          <td style={{ textAlign: "right", padding: "8px 12px" }}>
                            ${member.paid.toFixed(2)}
                          </td>
                          <td style={{ textAlign: "right", padding: "8px 12px" }}>
                            ${member.owed.toFixed(2)}
                          </td>
                          <td
                            style={{
                              textAlign: "right",
                              padding: "8px 12px",
                              color: member.net > 0 ? "green" : member.net < 0 ? "red" : "inherit",
                              fontWeight: member.net !== 0 ? "bold" : "normal",
                            }}
                          >
                            ${member.net.toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div style={{ marginTop: 40 }}>
                  <h3>Suggested Settlements</h3>
                  {balances.transfers.length === 0 ? (
                    <p>All balanced! No settlements needed.</p>
                  ) : (
                    <ul>
                      {balances.transfers.map((transfer, index) => (
                        <li key={index} style={{ marginBottom: 8 }}>
                          <strong>{transfer.from}</strong> pays{" "}
                          <strong>{transfer.to}</strong> ${transfer.amount.toFixed(2)}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
