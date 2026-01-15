import { useQuery, useMutation } from "@tanstack/react-query";
import { useTripContext } from "@/contexts/trip-context";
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
  Receipt
} from "lucide-react";
import { format } from "date-fns";
import type { LedgerSummary, LedgerBalance, LedgerEntry, PaymentMethod, Settlement, TripMember } from "@shared/domain";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import "./ledger-page.css";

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
          <DialogTitle className="flex items-center gap-2 font-serif text-xl">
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
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} data-testid="button-cancel-payment">
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={!toMemberId || !amount || !method} 
              className="bg-[var(--bg-accent)] text-[var(--bg-primary)] hover:bg-[#B8911F]"
              data-testid="button-submit-payment"
            >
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
  const { tripId } = useTripContext();
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [selectedBalance, setSelectedBalance] = useState<LedgerBalance | null>(null);

  const { toast } = useToast();

  const { data: summary, isLoading: summaryLoading } = useQuery<LedgerSummary>({
    queryKey: ['/api/trips', tripId, 'ledger'],
    enabled: !!tripId,
  });

  const { data: entries, isLoading: entriesLoading } = useQuery<LedgerEntry[]>({
    queryKey: ['/api/trips', tripId, 'ledger', 'entries'],
    enabled: !!tripId,
  });

  const { data: settlements } = useQuery<Settlement[]>({
    queryKey: ['/api/trips', tripId, 'ledger', 'settlements'],
    enabled: !!tripId,
  });

  const { data: paymentMethods } = useQuery<PaymentMethod[]>({
    queryKey: ['/api/payment-methods'],
  });

  const { data: members } = useQuery<TripMember[]>({
    queryKey: ['/api/trips', tripId, 'members'],
    enabled: !!tripId,
  });

  const createSettlementMutation = useMutation({
    mutationFn: async (data: { fromMemberId: string; toMemberId: string; amount: number; method: string }) => {
      return apiRequest('POST', `/api/trips/${tripId}/ledger/settlements`, {
        ...data,
        status: 'completed',
        completedAt: new Date().toISOString(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/trips', tripId, 'ledger'] });
      queryClient.invalidateQueries({ queryKey: ['/api/trips', tripId, 'ledger', 'settlements'] });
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

  const getInitials = (name: string) => name.split(' ').map(n => n[0]).join('');

  if (summaryLoading) {
    return (
      <div className="ledger-page" data-testid="ledger-page-loading">
        <div className="ledger-header">
          <div className="ledger-header-content">
            <Skeleton className="h-12 w-48 mb-2" />
            <Skeleton className="h-5 w-32" />
          </div>
        </div>
        <div className="ledger-overview">
          {[1, 2, 3].map(i => (
            <div key={i} className="ledger-overview-card">
              <Skeleton className="h-4 w-24 mb-3" />
              <Skeleton className="h-10 w-32 mb-2" />
              <Skeleton className="h-4 w-20" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const balances = summary?.balances || [];
  const unsettledCount = balances.filter(b => b.netBalance !== 0).length;
  const owingBalances = balances.filter(b => b.netBalance > 0);
  const owedBalances = balances.filter(b => b.netBalance < 0);

  const suggestedSettlements = owingBalances.slice(0, 3).map(owing => {
    const owedTo = owedBalances.find(o => Math.abs(o.netBalance) >= owing.netBalance) || owedBalances[0];
    return {
      from: owing,
      to: owedTo,
      amount: Math.min(owing.netBalance, owedTo ? Math.abs(owedTo.netBalance) : owing.netBalance),
      reason: `Trip expenses`,
    };
  }).filter(s => s.to);

  const hasData = balances.length > 0 || (entries && entries.length > 0);

  return (
    <div className="ledger-page" data-testid="ledger-page">
      {/* Page Header */}
      <header className="ledger-header">
        <div className="ledger-header-content">
          <h1 data-testid="text-page-title">Ledger</h1>
          <p className="ledger-header-subtitle">Pinehurst Invitational</p>
        </div>
        <div className="ledger-header-actions">
          <button className="ledger-btn ledger-btn-outline" data-testid="button-export">
            <Download />
            Export
          </button>
          <button className="ledger-btn ledger-btn-gold" data-testid="button-add-expense">
            <Plus />
            Add Expense
          </button>
          <button 
            className="ledger-btn ledger-btn-gold" 
            onClick={() => {
              if (owingBalances[0]) handleRecordPayment(owingBalances[0]);
            }}
            data-testid="button-record-payment"
          >
            <ArrowRightLeft />
            Record Payment
          </button>
        </div>
      </header>

      {/* Financial Overview Cards */}
      <div className="ledger-overview">
        <div className="ledger-overview-card primary" data-testid="card-total-expenses">
          <div className="ledger-overview-label">Total Expenses</div>
          <div className="ledger-overview-value" data-testid="text-total-expenses">
            ${(summary?.totalPooled || 0).toLocaleString()}
          </div>
          <div className="ledger-overview-meta">
            <Users className="h-3.5 w-3.5" />
            {balances.length} members
          </div>
        </div>
        
        <div className="ledger-overview-card" data-testid="card-amount-collected">
          <div className="ledger-overview-label">Amount Collected</div>
          <div className="ledger-overview-value positive" data-testid="text-amount-collected">
            ${(summary?.totalSettled || 0).toLocaleString()}
          </div>
          <div className="ledger-overview-meta">
            {summary?.totalSettled && summary.totalPooled ? (
              <span className="ledger-overview-badge success">
                <CheckCircle2 className="h-3 w-3" />
                {Math.round((summary.totalSettled / summary.totalPooled) * 100)}% collected
              </span>
            ) : (
              <span>From payments received</span>
            )}
          </div>
        </div>
        
        <div className="ledger-overview-card" data-testid="card-outstanding-balance">
          <div className="ledger-overview-label">Outstanding Balance</div>
          <div className="ledger-overview-value negative" data-testid="text-outstanding-balance">
            ${(summary?.totalOutstanding || 0).toLocaleString()}
          </div>
          <div className="ledger-overview-meta">
            {unsettledCount > 0 && (
              <span className="ledger-overview-badge">
                <AlertCircle className="h-3 w-3" />
                {unsettledCount} unsettled
              </span>
            )}
          </div>
        </div>
      </div>

      {!hasData ? (
        /* Empty State */
        <div className="ledger-empty" data-testid="empty-state">
          <div className="ledger-empty-icon">
            <Receipt />
          </div>
          <h3 className="ledger-empty-title">No Transactions Yet</h3>
          <p className="ledger-empty-text">
            Start tracking your trip expenses by adding your first expense or recording a payment.
          </p>
        </div>
      ) : (
        <div className="ledger-main-grid">
          <div className="ledger-main-content">
            {/* Member Balance Section */}
            <div className="ledger-members-section">
              <div className="ledger-members-header">
                <h2 className="ledger-section-title" data-testid="text-members-title">Member Balances</h2>
              </div>
              <div className="ledger-members-grid">
                {balances
                  .sort((a, b) => b.netBalance - a.netBalance)
                  .map(balance => {
                    const initials = getInitials(balance.memberName);
                    const isOwing = balance.netBalance > 0;
                    const isOwed = balance.netBalance < 0;
                    const isSettled = balance.netBalance === 0;
                    
                    let statusClass = 'settled';
                    if (isOwed) statusClass = 'positive';
                    if (isOwing) statusClass = 'negative';

                    return (
                      <div
                        key={balance.memberId}
                        className={`ledger-member-card ${statusClass}`}
                        data-testid={`member-card-${balance.memberId}`}
                      >
                        <div className="ledger-member-avatar">{initials}</div>
                        <div className="ledger-member-info">
                          <div className="ledger-member-name" data-testid={`text-member-name-${balance.memberId}`}>
                            {balance.memberName}
                          </div>
                          <div className="ledger-member-status">
                            {isSettled ? 'All settled' : isOwing ? 'Owes money' : 'Is owed'}
                          </div>
                        </div>
                        <div className="ledger-member-balance">
                          <div className={`ledger-member-amount ${statusClass}`} data-testid={`text-balance-${balance.memberId}`}>
                            {isSettled ? '$0' : isOwing ? `-$${balance.netBalance.toFixed(0)}` : `+$${Math.abs(balance.netBalance).toFixed(0)}`}
                          </div>
                          <div className="ledger-member-label">
                            {isSettled ? 'Settled' : isOwing ? 'Owes' : 'Owed'}
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* Transaction History Table */}
            <div className="ledger-transactions-section">
              <h2 className="ledger-section-title" data-testid="text-transactions-title">Transaction History</h2>
              <div className="ledger-table-container">
                {entriesLoading ? (
                  <div className="p-6 space-y-3">
                    {[1, 2, 3, 4, 5].map(i => (
                      <div key={i} className="flex items-center gap-3">
                        <Skeleton className="h-10 w-10 rounded-full" />
                        <div className="flex-1">
                          <Skeleton className="h-4 w-48 mb-1" />
                          <Skeleton className="h-3 w-24" />
                        </div>
                        <Skeleton className="h-4 w-16" />
                      </div>
                    ))}
                  </div>
                ) : !entries || entries.length === 0 ? (
                  <div className="ledger-empty" data-testid="empty-transactions">
                    <div className="ledger-empty-icon">
                      <Receipt />
                    </div>
                    <h3 className="ledger-empty-title">No Transactions</h3>
                    <p className="ledger-empty-text">
                      Transactions will appear here as they are recorded.
                    </p>
                  </div>
                ) : (
                  <table className="ledger-table" data-testid="transactions-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Description</th>
                        <th>Category</th>
                        <th>Member</th>
                        <th className="amount">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {entries.slice(0, 15).map(entry => {
                        const isCredit = entry.amount < 0;
                        const CategoryIcon = categoryIcons[entry.category] || CircleDollarSign;
                        const member = members?.find(m => m.id === entry.memberId);
                        const memberName = member?.profile.name || 'Unknown';
                        const initials = getInitials(memberName);

                        return (
                          <tr key={entry.id} data-testid={`transaction-row-${entry.id}`}>
                            <td className="ledger-table-date">
                              {format(new Date(entry.date), "MMM d, yyyy")}
                            </td>
                            <td className="ledger-table-description" data-testid={`text-description-${entry.id}`}>
                              {entry.description}
                            </td>
                            <td>
                              <span className="ledger-table-category">
                                <CategoryIcon />
                                {entry.category.replace(/_/g, ' ')}
                              </span>
                            </td>
                            <td>
                              <div className="ledger-table-member">
                                <span className="ledger-table-avatar">{initials}</span>
                                {memberName}
                              </div>
                            </td>
                            <td className={`ledger-table-amount ${isCredit ? 'credit' : 'debit'}`} data-testid={`text-amount-${entry.id}`}>
                              {isCredit ? '+' : '-'}${Math.abs(entry.amount).toFixed(2)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar - Quick Settle */}
          <div className="ledger-sidebar">
            <div className="ledger-settle-section" data-testid="quick-settle-section">
              <div className="ledger-settle-header">
                <h3 className="ledger-settle-title">Quick Settle</h3>
              </div>
              {suggestedSettlements.length === 0 ? (
                <div className="ledger-empty" style={{ padding: '32px 16px' }} data-testid="empty-settlements">
                  <div className="ledger-empty-icon" style={{ width: 48, height: 48 }}>
                    <CheckCircle2 />
                  </div>
                  <h3 className="ledger-empty-title" style={{ fontSize: '1.125rem' }}>All Balanced</h3>
                  <p className="ledger-empty-text" style={{ fontSize: '0.8125rem' }}>
                    No outstanding balances to settle.
                  </p>
                </div>
              ) : (
                <div className="ledger-settle-list">
                  {suggestedSettlements.map((settlement, index) => (
                    <div key={index} className="ledger-settle-item" data-testid={`settle-item-${index}`}>
                      <div className="ledger-settle-item-row">
                        <div className="ledger-settle-avatars">
                          <div className="ledger-settle-avatar">{getInitials(settlement.from.memberName)}</div>
                          <div className="ledger-settle-arrow">
                            <ArrowRight />
                          </div>
                          <div className="ledger-settle-avatar">{getInitials(settlement.to.memberName)}</div>
                        </div>
                        <div className="ledger-settle-info">
                          <div className="ledger-settle-names">
                            {settlement.from.memberName.split(' ')[0]} to {settlement.to.memberName.split(' ')[0]}
                          </div>
                          <div className="ledger-settle-reason">{settlement.reason}</div>
                        </div>
                        <div className="ledger-settle-amount" data-testid={`text-settle-amount-${index}`}>
                          ${settlement.amount.toFixed(0)}
                        </div>
                      </div>
                      <div className="ledger-settle-actions">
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
                  ))}
                </div>
              )}
            </div>

            {/* Recent Payments */}
            {settlements && settlements.length > 0 && (
              <div className="ledger-settle-section" data-testid="recent-payments-section">
                <div className="ledger-settle-header">
                  <h3 className="ledger-settle-title">Recent Payments</h3>
                </div>
                <div className="ledger-settle-list">
                  {settlements.slice(0, 3).map(settlement => {
                    const fromMember = members?.find(m => m.id === settlement.fromMemberId);
                    const toMember = members?.find(m => m.id === settlement.toMemberId);
                    
                    return (
                      <div key={settlement.id} className="ledger-settle-item" data-testid={`payment-item-${settlement.id}`}>
                        <div className="ledger-settle-item-row">
                          <div className="ledger-settle-avatars">
                            <div className="ledger-settle-avatar">
                              {getInitials(fromMember?.profile.name || 'U')}
                            </div>
                            <div className="ledger-settle-arrow">
                              <ArrowRight />
                            </div>
                            <div className="ledger-settle-avatar">
                              {getInitials(toMember?.profile.name || 'U')}
                            </div>
                          </div>
                          <div className="ledger-settle-info">
                            <div className="ledger-settle-names">
                              {fromMember?.profile.name?.split(' ')[0] || 'Unknown'} to {toMember?.profile.name?.split(' ')[0] || 'Unknown'}
                            </div>
                            <div className="ledger-settle-reason">
                              {format(new Date(settlement.createdAt), "MMM d")} via {settlement.method}
                            </div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <div className="ledger-settle-amount" style={{ color: 'var(--ledger-positive)' }}>
                              ${settlement.amount.toFixed(0)}
                            </div>
                            <div style={{ fontSize: '0.6875rem', color: 'var(--ledger-muted)', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 4 }}>
                              {settlement.status === 'completed' ? (
                                <>
                                  <CheckCircle2 className="h-3 w-3" style={{ color: 'var(--ledger-positive)' }} />
                                  Done
                                </>
                              ) : (
                                <>
                                  <Clock className="h-3 w-3" />
                                  Pending
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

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
