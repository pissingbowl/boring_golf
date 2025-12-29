import { useQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  DollarSign, 
  CreditCard, 
  Banknote,
  Trophy,
  Utensils,
  Wine,
  CircleDollarSign,
  ArrowRightLeft,
  CheckCircle2,
  Clock,
  Wallet,
  Download,
  Mail,
  Plus,
  Camera,
  Users,
  AlertCircle,
  ArrowRight,
  Check,
  Car,
  Building,
  ChevronDown,
  ChevronUp
} from "lucide-react";
import { format } from "date-fns";
import type { LedgerSummary, LedgerBalance, LedgerEntry, PaymentMethod, Settlement, TripMember } from "@shared/domain";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import "./ledger-page.css";

const TRIP_ID = "trip-001";

const categoryIcons: Record<string, typeof DollarSign> = {
  food: Utensils,
  golf: Trophy,
  entertainment: Wine,
  tournament_winnings: Trophy,
  game_winnings: Trophy,
  side_game_winnings: Trophy,
  tips: Banknote,
  lodging: Building,
  transport: Car,
  other: CircleDollarSign,
};

const paymentMethodIcons: Record<string, typeof DollarSign> = {
  cash: Banknote,
  venmo: Wallet,
  zelle: CreditCard,
  card: CreditCard,
  other: CircleDollarSign,
};

function RecordPaymentDialog({ 
  open, 
  onOpenChange, 
  balance,
  members,
  paymentMethods,
  onSubmit 
}: { 
  open: boolean;
  onOpenChange: (open: boolean) => void;
  balance: LedgerBalance | null;
  members: TripMember[];
  paymentMethods: PaymentMethod[];
  onSubmit: (data: { fromMemberId: string; toMemberId: string; amount: number; method: string }) => void;
}) {
  const [toMemberId, setToMemberId] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!balance || !toMemberId || !amount || !method) return;
    onSubmit({
      fromMemberId: balance.memberId,
      toMemberId,
      amount: parseFloat(amount),
      method,
    });
    onOpenChange(false);
    setToMemberId("");
    setAmount("");
    setMethod("");
  };

  const otherMembers = members.filter(m => m.id !== balance?.memberId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ArrowRightLeft className="h-5 w-5" />
            Record Payment
          </DialogTitle>
          <DialogDescription>
            Record a payment from {balance?.memberName}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Payment To</Label>
            <Select value={toMemberId} onValueChange={setToMemberId}>
              <SelectTrigger data-testid="select-payment-to">
                <SelectValue placeholder="Select recipient" />
              </SelectTrigger>
              <SelectContent>
                {otherMembers.map(member => (
                  <SelectItem key={member.id} value={member.id}>
                    {member.profile.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Amount</Label>
            <div className="relative">
              <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                type="number" 
                step="0.01"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="pl-9"
                data-testid="input-payment-amount"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Payment Method</Label>
            <Select value={method} onValueChange={setMethod}>
              <SelectTrigger data-testid="select-payment-method">
                <SelectValue placeholder="Select method" />
              </SelectTrigger>
              <SelectContent>
                {paymentMethods.map(pm => {
                  const Icon = paymentMethodIcons[pm.type] || CircleDollarSign;
                  return (
                    <SelectItem key={pm.id} value={pm.type}>
                      <div className="flex items-center gap-2">
                        <Icon className="h-4 w-4" />
                        {pm.label}
                        {pm.details && <span className="text-muted-foreground text-xs">({pm.details})</span>}
                      </div>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!toMemberId || !amount || !method} data-testid="button-submit-payment">
              Record Payment
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function VenmoIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5">
      <path d="M19.5 3c.9 1.5 1.3 3 1.3 5 0 5.5-4.7 12.7-8.5 17H5l-2-14.5L9.3 9l1 8c1.8-3 4-7.5 4-10.3 0-1.3-.2-2.2-.5-3l5.7-.7z"/>
    </svg>
  );
}

export default function Ledger() {
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [selectedBalance, setSelectedBalance] = useState<LedgerBalance | null>(null);
  const [activeTab, setActiveTab] = useState<'balances' | 'activity' | 'payments'>('balances');
  const [balancesCollapsed, setBalancesCollapsed] = useState(false);
  const [settleCollapsed, setSettleCollapsed] = useState(false);

  const { toast } = useToast();

  const { data: summary, isLoading: summaryLoading } = useQuery<LedgerSummary>({
    queryKey: ['/api/trips', TRIP_ID, 'ledger'],
  });

  const { data: entries, isLoading: entriesLoading } = useQuery<LedgerEntry[]>({
    queryKey: ['/api/trips', TRIP_ID, 'ledger', 'entries'],
  });

  const { data: settlements } = useQuery<Settlement[]>({
    queryKey: ['/api/trips', TRIP_ID, 'ledger', 'settlements'],
  });

  const { data: paymentMethods } = useQuery<PaymentMethod[]>({
    queryKey: ['/api/payment-methods'],
  });

  const { data: members } = useQuery<TripMember[]>({
    queryKey: ['/api/trips', TRIP_ID, 'members'],
  });

  const createSettlementMutation = useMutation({
    mutationFn: async (data: { fromMemberId: string; toMemberId: string; amount: number; method: string }) => {
      return apiRequest('POST', `/api/trips/${TRIP_ID}/ledger/settlements`, {
        ...data,
        status: 'completed',
        completedAt: new Date().toISOString(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/trips', TRIP_ID, 'ledger'] });
      queryClient.invalidateQueries({ queryKey: ['/api/trips', TRIP_ID, 'ledger', 'settlements'] });
      toast({
        title: "Payment recorded",
        description: "The payment has been added to the ledger.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to record payment.",
        variant: "destructive",
      });
    },
  });

  const handleRecordPayment = (balance: LedgerBalance) => {
    setSelectedBalance(balance);
    setPaymentDialogOpen(true);
  };

  const handleSubmitPayment = (data: { fromMemberId: string; toMemberId: string; amount: number; method: string }) => {
    createSettlementMutation.mutate(data);
  };

  const handleVenmoPayment = (fromName: string, toName: string, amount: number, reason: string) => {
    const venmoUsername = toName.toLowerCase().replace(/\s+/g, '-');
    const note = encodeURIComponent(reason);
    const venmoUrl = `venmo://paycharge?txn=pay&recipients=${venmoUsername}&amount=${amount}&note=${note}`;
    window.open(venmoUrl, '_blank');
  };

  if (summaryLoading) {
    return (
      <div className="ledger-page">
        <div className="ledger-summary-hero">
          <div className="ledger-summary-content">
            <Skeleton className="h-8 w-32 bg-white/10 mb-2" />
            <Skeleton className="h-14 w-40 bg-white/10" />
          </div>
        </div>
      </div>
    );
  }

  const balances = summary?.balances || [];
  const unsettledCount = balances.filter(b => b.netBalance !== 0).length;
  const owingBalances = balances.filter(b => b.netBalance > 0);
  const owedBalances = balances.filter(b => b.netBalance < 0);

  const getInitials = (name: string) => name.split(' ').map(n => n[0]).join('');

  const suggestedSettlements = owingBalances.slice(0, 3).map(owing => {
    const owedTo = owedBalances.find(o => Math.abs(o.netBalance) >= owing.netBalance) || owedBalances[0];
    return {
      from: owing,
      to: owedTo,
      amount: Math.min(owing.netBalance, owedTo ? Math.abs(owedTo.netBalance) : owing.netBalance),
      reason: `For trip expenses`,
    };
  }).filter(s => s.to);

  return (
    <div className="ledger-page" data-testid="ledger-page">
      <header className="ledger-page-header">
        <div className="ledger-page-header-left">
          <div className="ledger-page-icon">
            <CreditCard />
          </div>
          <div>
            <h1 className="ledger-page-title" data-testid="text-page-title">Trip Ledger</h1>
            <p className="ledger-page-subtitle">Pinehurst Invitational</p>
          </div>
        </div>
        <div className="ledger-page-actions">
          <Button variant="outline" className="gap-2" data-testid="button-export">
            <Download className="h-4 w-4" />
            Export
          </Button>
          <Button variant="outline" className="gap-2" data-testid="button-send-summary">
            <Mail className="h-4 w-4" />
            Send Summary
          </Button>
          <Button className="gap-2" data-testid="button-add-expense">
            <Plus className="h-4 w-4" />
            Add Expense
          </Button>
        </div>
      </header>

      <div className="ledger-summary-hero">
        <div className="ledger-summary-content">
          <div className="ledger-summary-top">
            <div>
              <div className="ledger-summary-label">Total Trip Expenses</div>
              <div className="ledger-summary-total" data-testid="text-total-expenses">
                ${(summary?.totalPooled || 0).toLocaleString()}
              </div>
              <div className="ledger-summary-meta">
                {balances.length} people
              </div>
            </div>
            {unsettledCount > 0 && (
              <div className="ledger-summary-badge warning" data-testid="badge-unsettled">
                <AlertCircle className="h-3 w-3" />
                {unsettledCount} unsettled balances
              </div>
            )}
          </div>

          <div className="ledger-summary-stats">
            <div className="ledger-summary-stat">
              <div className="ledger-summary-stat-value default" data-testid="stat-expenses">
                ${(summary?.totalPooled || 0).toLocaleString()}
              </div>
              <div className="ledger-summary-stat-label">Expenses</div>
            </div>
            <div className="ledger-summary-stat">
              <div className="ledger-summary-stat-value gold" data-testid="stat-winnings">
                ${(summary?.totalWinningsDistributed || 0).toLocaleString()}
              </div>
              <div className="ledger-summary-stat-label">Game Winnings</div>
            </div>
            <div className="ledger-summary-stat">
              <div className="ledger-summary-stat-value green" data-testid="stat-settled">
                ${(summary?.totalSettled || 0).toLocaleString()}
              </div>
              <div className="ledger-summary-stat-label">Settled</div>
            </div>
            <div className="ledger-summary-stat">
              <div className="ledger-summary-stat-value red" data-testid="stat-outstanding">
                ${(summary?.totalOutstanding || 0).toLocaleString()}
              </div>
              <div className="ledger-summary-stat-label">Outstanding</div>
            </div>
          </div>
        </div>
      </div>

      <div className="ledger-tabs-container">
        <div className="ledger-tabs">
          <button
            className={`ledger-tab ${activeTab === 'balances' ? 'active' : ''}`}
            onClick={() => setActiveTab('balances')}
            data-testid="tab-balances"
          >
            Balances
          </button>
          <button
            className={`ledger-tab ${activeTab === 'activity' ? 'active' : ''}`}
            onClick={() => setActiveTab('activity')}
            data-testid="tab-activity"
          >
            Activity
          </button>
          <button
            className={`ledger-tab ${activeTab === 'payments' ? 'active' : ''}`}
            onClick={() => setActiveTab('payments')}
            data-testid="tab-payments"
          >
            Payments
          </button>
        </div>
      </div>

      <div className="ledger-content-grid">
        <div className="ledger-card">
          <button 
            className="ledger-card-header ledger-card-header-clickable"
            onClick={() => setBalancesCollapsed(!balancesCollapsed)}
            data-testid="button-toggle-balances"
          >
            <div className="ledger-card-header-left">
              <div className="ledger-card-header-icon">
                <Users />
              </div>
              <div>
                <div className="ledger-card-title">
                  {activeTab === 'balances' && 'Member Balances'}
                  {activeTab === 'activity' && 'Recent Activity'}
                  {activeTab === 'payments' && 'Payment History'}
                </div>
                <div className="ledger-card-subtitle">
                  {activeTab === 'balances' && 'Who owes what after expenses and winnings'}
                  {activeTab === 'activity' && 'Expenses, winnings, and charges'}
                  {activeTab === 'payments' && 'Recorded settlements between members'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {activeTab === 'balances' && unsettledCount > 0 && (
                <span className="ledger-card-badge red">{unsettledCount} to settle</span>
              )}
              {balancesCollapsed ? (
                <ChevronDown className="h-5 w-5 text-[var(--ledger-muted)]" />
              ) : (
                <ChevronUp className="h-5 w-5 text-[var(--ledger-muted)]" />
              )}
            </div>
          </button>

          {!balancesCollapsed && activeTab === 'balances' && (
            <div className="ledger-balance-list">
              {balances.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No balance data yet</p>
              ) : (
                balances
                  .sort((a, b) => b.netBalance - a.netBalance)
                  .map(balance => {
                    const initials = getInitials(balance.memberName);
                    const isOwing = balance.netBalance > 0;
                    const isOwed = balance.netBalance < 0;
                    const isSettled = balance.netBalance === 0;

                    return (
                      <div
                        key={balance.memberId}
                        className={`ledger-balance-row ${isOwed ? 'positive' : ''} ${isOwing ? 'negative' : ''}`}
                        data-testid={`balance-row-${balance.memberId}`}
                      >
                        <div className="ledger-balance-avatar">{initials}</div>
                        <div className="ledger-balance-info">
                          <div className="ledger-balance-name" data-testid={`text-member-name-${balance.memberId}`}>
                            {balance.memberName}
                          </div>
                          <div className="ledger-balance-detail">
                            <span>Expenses: ${balance.totalExpenses.toFixed(0)}</span>
                            {balance.totalWinnings > 0 && (
                              <span className="ledger-balance-winnings">Won: ${balance.totalWinnings.toFixed(0)}</span>
                            )}
                          </div>
                        </div>
                        <div className="ledger-balance-amount">
                          {isSettled ? (
                            <div className="ledger-balance-value settled" data-testid={`text-balance-${balance.memberId}`}>$0</div>
                          ) : isOwing ? (
                            <div className="ledger-balance-value negative" data-testid={`text-balance-${balance.memberId}`}>
                              -${balance.netBalance.toFixed(2)}
                            </div>
                          ) : (
                            <div className="ledger-balance-value positive" data-testid={`text-balance-${balance.memberId}`}>
                              +${Math.abs(balance.netBalance).toFixed(2)}
                            </div>
                          )}
                          <div className="ledger-balance-status">
                            {isSettled ? 'settled' : isOwing ? 'owes' : 'is owed'}
                          </div>
                        </div>
                        <div className="ledger-balance-action">
                          {isOwing ? (
                            <button
                              className="ledger-balance-action-btn"
                              onClick={() => handleRecordPayment(balance)}
                              data-testid={`button-record-payment-${balance.memberId}`}
                            >
                              <Plus className="h-3 w-3" />
                              Request
                            </button>
                          ) : (
                            <button className="ledger-balance-action-btn" data-testid={`button-view-details-${balance.memberId}`}>
                              <Check className="h-3 w-3" />
                              View Details
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
              )}
            </div>
          )}

          {!balancesCollapsed && activeTab === 'activity' && (
            <div className="ledger-activity-list">
              {entriesLoading ? (
                <div className="p-6 space-y-3">
                  {[1, 2, 3, 4, 5].map(i => (
                    <div key={i} className="flex items-center gap-3">
                      <Skeleton className="h-10 w-10 rounded-md" />
                      <div className="flex-1">
                        <Skeleton className="h-4 w-48 mb-1" />
                        <Skeleton className="h-3 w-24" />
                      </div>
                      <Skeleton className="h-4 w-16" />
                    </div>
                  ))}
                </div>
              ) : (
                entries?.slice(0, 20).map(entry => {
                  const isCredit = entry.amount < 0;
                  const CategoryIcon = categoryIcons[entry.category] || CircleDollarSign;
                  const iconClass = entry.category === 'food' ? 'food' :
                    entry.category === 'golf' || entry.category.includes('winnings') ? 'golf' :
                    entry.category === 'lodging' ? 'lodging' :
                    entry.category === 'transport' ? 'transport' :
                    entry.category === 'entertainment' ? 'drinks' : 'golf';

                  return (
                    <div key={entry.id} className="ledger-activity-row" data-testid={`activity-row-${entry.id}`}>
                      <div className={`ledger-activity-icon ${isCredit ? 'winnings' : iconClass}`}>
                        <CategoryIcon />
                      </div>
                      <div className="ledger-activity-info">
                        <div className="ledger-activity-title">{entry.description}</div>
                        <div className="ledger-activity-meta">
                          {format(new Date(entry.date), "MMM d, h:mm a")}
                        </div>
                      </div>
                      <div className="ledger-activity-right">
                        <div className={`ledger-activity-amount ${isCredit ? 'credit' : ''}`}>
                          {isCredit ? '+' : ''}${Math.abs(entry.amount).toFixed(2)}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {!balancesCollapsed && activeTab === 'payments' && (
            <div className="ledger-activity-list">
              {!settlements || settlements.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No payments recorded yet</p>
              ) : (
                settlements.map(settlement => {
                  const fromMember = members?.find(m => m.id === settlement.fromMemberId);
                  const toMember = members?.find(m => m.id === settlement.toMemberId);
                  const Icon = paymentMethodIcons[settlement.method] || CircleDollarSign;

                  return (
                    <div key={settlement.id} className="ledger-activity-row" data-testid={`settlement-row-${settlement.id}`}>
                      <div className="ledger-activity-icon golf">
                        <Icon />
                      </div>
                      <div className="ledger-activity-info">
                        <div className="ledger-activity-title">
                          {fromMember?.profile.name || 'Unknown'} paid {toMember?.profile.name || 'Unknown'}
                        </div>
                        <div className="ledger-activity-meta">
                          {format(new Date(settlement.createdAt), "MMM d, h:mm a")} via {settlement.method}
                        </div>
                      </div>
                      <div className="ledger-activity-right">
                        <div className="ledger-activity-amount credit">${settlement.amount.toFixed(2)}</div>
                        <div className="ledger-activity-split">
                          {settlement.status === 'completed' ? (
                            <span className="flex items-center gap-1 text-emerald-600">
                              <CheckCircle2 className="h-3 w-3" /> Completed
                            </span>
                          ) : (
                            <span className="flex items-center gap-1 text-amber-600">
                              <Clock className="h-3 w-3" /> Pending
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>

        <div>
          <div className="ledger-settle-card">
            <button 
              className="ledger-settle-header ledger-settle-header-clickable"
              onClick={() => setSettleCollapsed(!settleCollapsed)}
              data-testid="button-toggle-settle"
            >
              <div>
                <div className="ledger-settle-title">Quick Settle</div>
                <div className="ledger-settle-subtitle">Suggested payments to balance the books</div>
              </div>
              {settleCollapsed ? (
                <ChevronDown className="h-5 w-5 text-[var(--ledger-muted)]" />
              ) : (
                <ChevronUp className="h-5 w-5 text-[var(--ledger-muted)]" />
              )}
            </button>

            {!settleCollapsed && <div className="ledger-settle-list">
              {suggestedSettlements.length === 0 ? (
                <div className="text-center text-muted-foreground py-6 text-sm">
                  No outstanding balances to settle
                </div>
              ) : (
                suggestedSettlements.map((settlement, index) => (
                  <div key={index} className="ledger-settle-item" data-testid={`settle-item-${index}`}>
                    <div className="ledger-settle-item-header">
                      <div className="ledger-settle-avatars">
                        <div className="ledger-settle-avatar">{getInitials(settlement.from.memberName)}</div>
                        <div className="ledger-settle-arrow">
                          <ArrowRight />
                        </div>
                        <div className="ledger-settle-avatar">{getInitials(settlement.to.memberName)}</div>
                      </div>
                      <div className="ledger-settle-item-info">
                        <div className="ledger-settle-item-names">
                          {settlement.from.memberName.split(' ')[0]} to {settlement.to.memberName.split(' ')[0]}
                        </div>
                        <div className="ledger-settle-item-reason">{settlement.reason}</div>
                      </div>
                      <div className="ledger-settle-item-amount">${settlement.amount.toFixed(0)}</div>
                    </div>
                    <div className="ledger-settle-item-actions">
                      <button
                        className="ledger-settle-btn venmo"
                        onClick={() => handleVenmoPayment(
                          settlement.from.memberName,
                          settlement.to.memberName,
                          settlement.amount,
                          settlement.reason
                        )}
                        data-testid={`button-venmo-${index}`}
                      >
                        <VenmoIcon />
                        Venmo
                      </button>
                      <button
                        className="ledger-settle-btn mark-paid"
                        onClick={() => {
                          setSelectedBalance(settlement.from);
                          setPaymentDialogOpen(true);
                        }}
                        data-testid={`button-mark-paid-${index}`}
                      >
                        <Check className="h-3.5 w-3.5" />
                        Mark Paid
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>}
          </div>
        </div>
      </div>

      <button className="ledger-fab" data-testid="button-fab-camera">
        <Camera />
      </button>

      <RecordPaymentDialog
        open={paymentDialogOpen}
        onOpenChange={setPaymentDialogOpen}
        balance={selectedBalance}
        members={members || []}
        paymentMethods={paymentMethods || []}
        onSubmit={handleSubmitPayment}
      />
    </div>
  );
}
