import { useQuery, useMutation } from "@tanstack/react-query";
import { useTripContext } from "@/contexts/trip-context";
import { useState } from "react";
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
import { Button } from "@/components/ui/button";
import { 
  DollarSign, 
  CreditCard, 
  Banknote,
  Trophy,
  Utensils,
  Wine,
  CircleDollarSign,
  ArrowRightLeft,
  Wallet,
  Plus,
  Users,
  ArrowRight,
  Car,
  Building,
  Flag,
  Coffee,
  Beer
} from "lucide-react";
import { format } from "date-fns";
import type { LedgerSummary, LedgerBalance, LedgerEntry, PaymentMethod, Settlement, TripMember } from "@shared/domain";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const categoryIcons: Record<string, typeof DollarSign> = {
  food: Utensils,
  golf: Flag,
  entertainment: Wine,
  tournament_winnings: Trophy,
  game_winnings: Trophy,
  side_game_winnings: Trophy,
  tips: Banknote,
  lodging: Building,
  transport: Car,
  drinks: Beer,
  other: CircleDollarSign,
};

const paymentMethodIcons: Record<string, typeof DollarSign> = {
  cash: Banknote,
  venmo: Wallet,
  zelle: CreditCard,
  card: CreditCard,
  other: CircleDollarSign,
};

function VenmoIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
      <path d="M19.5 3c.9 1.5 1.3 3 1.3 5 0 5.5-4.7 12.7-8.5 17H5l-2-14.5L9.3 9l1 8c1.8-3 4-7.5 4-10.3 0-1.3-.2-2.2-.5-3l5.7-.7z"/>
    </svg>
  );
}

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
      <DialogContent className="max-w-md bg-[#1A3A2E] border-[#2A4A3E] text-white">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-serif text-xl text-white">
            <ArrowRightLeft className="h-5 w-5" />
            Record Payment
          </DialogTitle>
          <DialogDescription className="text-[#8A9A8F]">
            Record a payment from {balance?.memberName}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label className="text-[#8A9A8F]">Payment To</Label>
            <Select value={toMemberId} onValueChange={setToMemberId}>
              <SelectTrigger data-testid="select-payment-to" className="bg-[#0A1612] border-[#2A4A3E] text-white">
                <SelectValue placeholder="Select recipient" />
              </SelectTrigger>
              <SelectContent className="bg-[#1A3A2E] border-[#2A4A3E]">
                {otherMembers.map(member => (
                  <SelectItem key={member.id} value={member.id} className="text-white hover:bg-[#2A4A3E]">
                    {member.profile.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label className="text-[#8A9A8F]">Amount</Label>
            <div className="relative">
              <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8A9A8F]" />
              <Input 
                type="number" 
                step="0.01"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="pl-9 bg-[#0A1612] border-[#2A4A3E] text-white"
                data-testid="input-payment-amount"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label className="text-[#8A9A8F]">Payment Method</Label>
            <Select value={method} onValueChange={setMethod}>
              <SelectTrigger data-testid="select-payment-method" className="bg-[#0A1612] border-[#2A4A3E] text-white">
                <SelectValue placeholder="Select method" />
              </SelectTrigger>
              <SelectContent className="bg-[#1A3A2E] border-[#2A4A3E]">
                {paymentMethods.map(pm => {
                  const Icon = paymentMethodIcons[pm.type] || CircleDollarSign;
                  return (
                    <SelectItem key={pm.id} value={pm.type} className="text-white hover:bg-[#2A4A3E]">
                      <div className="flex items-center gap-2">
                        <Icon className="h-4 w-4" />
                        {pm.label}
                      </div>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} className="border-[#2A4A3E] text-white hover:bg-[#2A4A3E]" data-testid="button-cancel-payment">
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={!toMemberId || !amount || !method} 
              className="bg-[#C9A227] text-[#0A1612] hover:bg-[#B8911F]"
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

type TabType = 'balances' | 'activity' | 'settle';

export default function Ledger() {
  const { tripId } = useTripContext();
  const [activeTab, setActiveTab] = useState<TabType>('balances');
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

  const handleSubmitPayment = (data: { fromMemberId: string; toMemberId: string; amount: number; method: string }) => {
    createSettlementMutation.mutate(data);
  };

  const handleVenmoPayment = (fromName: string, toName: string, amount: number, reason: string) => {
    const venmoUsername = toName.toLowerCase().replace(/\s+/g, '-');
    const note = encodeURIComponent(reason);
    const venmoUrl = `venmo://paycharge?txn=pay&recipients=${venmoUsername}&amount=${amount}&note=${note}`;
    window.open(venmoUrl, '_blank');
  };

  const getInitials = (name: string) => name.split(' ').map(n => n[0]).join('').toUpperCase();

  if (summaryLoading) {
    return (
      <div className="min-h-screen bg-[#0A1612] p-6" data-testid="ledger-page-loading">
        <div className="max-w-lg mx-auto">
          <Skeleton className="h-40 w-full mb-4 bg-[#1A3A2E]" />
          <Skeleton className="h-12 w-full mb-4 bg-[#1A3A2E]" />
          <Skeleton className="h-24 w-full mb-2 bg-[#1A3A2E]" />
          <Skeleton className="h-24 w-full mb-2 bg-[#1A3A2E]" />
          <Skeleton className="h-24 w-full bg-[#1A3A2E]" />
        </div>
      </div>
    );
  }

  const balances = summary?.balances || [];
  const owingBalances = balances.filter(b => b.netBalance > 0);
  const owedBalances = balances.filter(b => b.netBalance < 0);

  const suggestedSettlements = owingBalances.slice(0, 5).map(owing => {
    const owedTo = owedBalances.find(o => Math.abs(o.netBalance) >= owing.netBalance) || owedBalances[0];
    return {
      from: owing,
      to: owedTo,
      amount: Math.min(owing.netBalance, owedTo ? Math.abs(owedTo.netBalance) : owing.netBalance),
      reason: `Trip expenses`,
    };
  }).filter(s => s.to);

  const totalExpenses = summary?.totalPooled || 0;

  return (
    <div className="min-h-screen bg-[#0A1612]" data-testid="ledger-page">
      {/* Hero Card */}
      <div className="bg-gradient-to-br from-[#1A3A2E] to-[#0D1F18] p-6 pb-8">
        <div className="max-w-lg mx-auto">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[#8A9A8F] text-sm font-medium uppercase tracking-wider">Trip Total</span>
            <span className="text-[#8A9A8F] text-sm">{balances.length} members</span>
          </div>
          <div className="text-white font-serif text-5xl font-medium mb-1" data-testid="text-total-expenses">
            ${totalExpenses.toLocaleString()}
          </div>
          <div className="flex items-center gap-2 text-[#C9A227] text-sm">
            <Users className="h-4 w-4" />
            <span>Split evenly</span>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="max-w-lg mx-auto px-4">
        <div className="flex bg-[#1A3A2E]/50 rounded-xl p-1 -mt-4 relative z-10">
          {(['balances', 'activity', 'settle'] as TabType[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-3 px-4 rounded-lg text-sm font-medium transition-all ${
                activeTab === tab 
                  ? 'bg-[#1A3A2E] text-white shadow-lg' 
                  : 'text-[#8A9A8F] hover:text-white'
              }`}
              data-testid={`tab-${tab}`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="mt-6 pb-24">
          {activeTab === 'balances' && (
            <div className="space-y-3" data-testid="balances-tab">
              {balances.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-16 h-16 bg-[#1A3A2E] rounded-full flex items-center justify-center mx-auto mb-4">
                    <Users className="h-8 w-8 text-[#8A9A8F]" />
                  </div>
                  <p className="text-[#8A9A8F]">No balances yet</p>
                </div>
              ) : (
                balances.sort((a, b) => b.netBalance - a.netBalance).map(balance => {
                  const isOwing = balance.netBalance > 0;
                  const isOwed = balance.netBalance < 0;
                  const isSettled = balance.netBalance === 0;

                  return (
                    <div
                      key={balance.memberId}
                      className="bg-[#1A3A2E] rounded-xl p-4 flex items-center gap-4"
                      data-testid={`balance-card-${balance.memberId}`}
                    >
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center text-lg font-serif font-medium ${
                        isOwed ? 'bg-[#C9A227]/20 text-[#C9A227]' : 
                        isOwing ? 'bg-[#2A4A3E] text-[#8A9A8F]' : 
                        'bg-[#2A4A3E] text-[#8A9A8F]'
                      }`}>
                        {getInitials(balance.memberName)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-white font-medium" data-testid={`text-member-name-${balance.memberId}`}>
                          {balance.memberName}
                        </div>
                        <div className="text-[#8A9A8F] text-sm">
                          {isSettled ? 'All settled' : isOwing ? 'Owes the group' : 'Is owed by group'}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className={`font-serif text-xl font-medium ${
                          isOwed ? 'text-[#C9A227]' : 
                          isOwing ? 'text-[#8A9A8F]' : 
                          'text-[#8A9A8F]'
                        }`} data-testid={`text-balance-${balance.memberId}`}>
                          {isSettled ? '$0' : isOwed ? `+$${Math.abs(balance.netBalance).toFixed(0)}` : `-$${balance.netBalance.toFixed(0)}`}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {activeTab === 'activity' && (
            <div className="space-y-3" data-testid="activity-tab">
              {entriesLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3, 4, 5].map(i => (
                    <Skeleton key={i} className="h-20 w-full bg-[#1A3A2E]" />
                  ))}
                </div>
              ) : !entries || entries.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-16 h-16 bg-[#1A3A2E] rounded-full flex items-center justify-center mx-auto mb-4">
                    <CircleDollarSign className="h-8 w-8 text-[#8A9A8F]" />
                  </div>
                  <p className="text-[#8A9A8F]">No transactions yet</p>
                </div>
              ) : (
                entries.slice(0, 20).map(entry => {
                  const CategoryIcon = categoryIcons[entry.category] || CircleDollarSign;
                  const member = members?.find(m => m.id === entry.memberId);
                  const memberName = member?.profile.name || 'Unknown';
                  const isCredit = entry.amount < 0;

                  return (
                    <div
                      key={entry.id}
                      className="bg-[#1A3A2E] rounded-xl p-4 flex items-center gap-4"
                      data-testid={`activity-card-${entry.id}`}
                    >
                      <div className="w-10 h-10 rounded-full bg-[#2A4A3E] flex items-center justify-center text-[#C9A227]">
                        <CategoryIcon className="h-5 w-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-white font-medium truncate" data-testid={`text-description-${entry.id}`}>
                          {entry.description}
                        </div>
                        <div className="text-[#8A9A8F] text-sm flex items-center gap-2">
                          <span>{memberName} paid</span>
                          <span className="text-[#6A7A6F]">•</span>
                          <span className="flex items-center gap-1">
                            <Users className="h-3 w-3" />
                            {balances.length}
                          </span>
                        </div>
                      </div>
                      <div className={`font-serif text-lg font-medium ${isCredit ? 'text-[#C9A227]' : 'text-white'}`} data-testid={`text-amount-${entry.id}`}>
                        ${Math.abs(entry.amount).toFixed(0)}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {activeTab === 'settle' && (
            <div className="space-y-3" data-testid="settle-tab">
              {suggestedSettlements.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-16 h-16 bg-[#C9A227]/20 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg className="h-8 w-8 text-[#C9A227]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <p className="text-[#C9A227] font-medium">All Balanced!</p>
                  <p className="text-[#8A9A8F] text-sm mt-1">No outstanding balances to settle</p>
                </div>
              ) : (
                suggestedSettlements.map((settlement, index) => (
                  <div
                    key={index}
                    className="bg-[#1A3A2E] rounded-xl p-4"
                    data-testid={`settle-card-${index}`}
                  >
                    <div className="flex items-center gap-3 mb-4">
                      {/* From Avatar */}
                      <div className="w-10 h-10 rounded-full bg-[#2A4A3E] flex items-center justify-center text-[#8A9A8F] font-serif font-medium">
                        {getInitials(settlement.from.memberName)}
                      </div>
                      {/* Arrow */}
                      <div className="text-[#8A9A8F]">
                        <ArrowRight className="h-5 w-5" />
                      </div>
                      {/* To Avatar */}
                      <div className="w-10 h-10 rounded-full bg-[#C9A227]/20 flex items-center justify-center text-[#C9A227] font-serif font-medium">
                        {getInitials(settlement.to.memberName)}
                      </div>
                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="text-white font-medium">
                          {settlement.from.memberName.split(' ')[0]} to {settlement.to.memberName.split(' ')[0]}
                        </div>
                        <div className="text-[#8A9A8F] text-sm">{settlement.reason}</div>
                      </div>
                      {/* Amount */}
                      <div className="text-[#C9A227] font-serif text-xl font-medium" data-testid={`text-settle-amount-${index}`}>
                        ${settlement.amount.toFixed(0)}
                      </div>
                    </div>
                    {/* Action Buttons */}
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleVenmoPayment(
                          settlement.from.memberName,
                          settlement.to.memberName,
                          settlement.amount,
                          settlement.reason
                        )}
                        className="flex-1 py-3 px-4 rounded-lg bg-[#1A3A2E] border border-[#2A4A3E] text-white font-medium text-sm flex items-center justify-center gap-2 hover:bg-[#2A4A3E] transition-colors"
                        data-testid={`button-venmo-${index}`}
                      >
                        <VenmoIcon />
                        Venmo
                      </button>
                      <button
                        onClick={() => {
                          setSelectedBalance(settlement.from);
                          setPaymentDialogOpen(true);
                        }}
                        className="flex-1 py-3 px-4 rounded-lg bg-transparent border border-[#2A4A3E] text-white font-medium text-sm flex items-center justify-center gap-2 hover:bg-[#2A4A3E] transition-colors"
                        data-testid={`button-cash-${index}`}
                      >
                        <Banknote className="h-4 w-4" />
                        Cash
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* FAB */}
      <button
        onClick={() => {
          if (owingBalances[0]) {
            setSelectedBalance(owingBalances[0]);
            setPaymentDialogOpen(true);
          }
        }}
        className="fixed bottom-6 right-6 w-14 h-14 bg-[#C9A227] rounded-2xl flex items-center justify-center text-[#0A1612] shadow-lg shadow-[#C9A227]/30 hover:bg-[#B8911F] transition-colors z-50"
        data-testid="button-add-expense"
      >
        <Plus className="h-6 w-6" />
      </button>

      {/* Payment Dialog */}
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
