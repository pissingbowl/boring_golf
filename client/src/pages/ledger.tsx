import { useQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
  TrendingUp, 
  TrendingDown, 
  CreditCard, 
  Banknote,
  Trophy,
  Utensils,
  Wine,
  CircleDollarSign,
  ArrowRightLeft,
  CheckCircle2,
  Clock,
  Wallet
} from "lucide-react";
import { format } from "date-fns";
import type { LedgerSummary, LedgerBalance, LedgerEntry, PaymentMethod, Settlement, TripMember } from "@shared/domain";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const TRIP_ID = "trip-001";

const categoryIcons: Record<string, typeof DollarSign> = {
  food: Utensils,
  golf: Trophy,
  entertainment: Wine,
  tournament_winnings: Trophy,
  game_winnings: Trophy,
  side_game_winnings: Trophy,
  tips: Banknote,
  other: CircleDollarSign,
};

const paymentMethodIcons: Record<string, typeof DollarSign> = {
  cash: Banknote,
  venmo: Wallet,
  zelle: CreditCard,
  card: CreditCard,
  other: CircleDollarSign,
};

function SummaryCard({ 
  title, 
  value, 
  icon: Icon, 
  variant = "default",
  subtitle 
}: { 
  title: string; 
  value: string; 
  icon: typeof DollarSign;
  variant?: "default" | "positive" | "negative";
  subtitle?: string;
}) {
  const colorClasses = {
    default: "text-foreground",
    positive: "text-emerald-600 dark:text-emerald-400",
    negative: "text-red-600 dark:text-red-400",
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className={`text-2xl font-bold ${colorClasses[variant]}`}>{value}</div>
        {subtitle && <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>}
      </CardContent>
    </Card>
  );
}

function BalanceRow({ balance, onRecordPayment }: { balance: LedgerBalance; onRecordPayment: (balance: LedgerBalance) => void }) {
  const initials = balance.memberName.split(' ').map(n => n[0]).join('');
  const isOwing = balance.netBalance > 0;
  const isOwed = balance.netBalance < 0;
  const isSettled = balance.netBalance === 0;

  return (
    <div className="flex items-center justify-between py-3 border-b last:border-0">
      <div className="flex items-center gap-3">
        <Avatar className="h-10 w-10">
          <AvatarFallback className="text-sm">{initials}</AvatarFallback>
        </Avatar>
        <div>
          <p className="font-medium" data-testid={`text-member-name-${balance.memberId}`}>{balance.memberName}</p>
          <div className="flex gap-3 text-xs text-muted-foreground">
            <span>Expenses: ${balance.totalExpenses.toFixed(0)}</span>
            {balance.totalWinnings > 0 && (
              <span className="text-emerald-600 dark:text-emerald-400">Won: ${balance.totalWinnings.toFixed(0)}</span>
            )}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <div className="text-right">
          {isSettled ? (
            <Badge variant="outline" className="gap-1">
              <CheckCircle2 className="h-3 w-3" />
              Settled
            </Badge>
          ) : isOwing ? (
            <div className="flex flex-col items-end">
              <span className="font-semibold text-red-600 dark:text-red-400" data-testid={`text-balance-${balance.memberId}`}>
                Owes ${balance.netBalance.toFixed(2)}
              </span>
              <Button 
                variant="ghost" 
                size="sm" 
                className="h-6 text-xs px-2"
                onClick={() => onRecordPayment(balance)}
                data-testid={`button-record-payment-${balance.memberId}`}
              >
                Record Payment
              </Button>
            </div>
          ) : (
            <span className="font-semibold text-emerald-600 dark:text-emerald-400" data-testid={`text-balance-${balance.memberId}`}>
              Owed ${Math.abs(balance.netBalance).toFixed(2)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function EntryRow({ entry }: { entry: LedgerEntry }) {
  const isCredit = entry.amount < 0;
  const CategoryIcon = categoryIcons[entry.category] || CircleDollarSign;

  return (
    <div className="flex items-center justify-between py-2 border-b last:border-0">
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-md ${isCredit ? 'bg-emerald-100 dark:bg-emerald-900/30' : 'bg-muted'}`}>
          <CategoryIcon className={`h-4 w-4 ${isCredit ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'}`} />
        </div>
        <div>
          <p className="text-sm font-medium">{entry.description}</p>
          <p className="text-xs text-muted-foreground">
            {format(new Date(entry.date), "MMM d, h:mm a")}
          </p>
        </div>
      </div>
      <div className={`font-medium ${isCredit ? 'text-emerald-600 dark:text-emerald-400' : ''}`}>
        {isCredit ? '+' : '-'}${Math.abs(entry.amount).toFixed(2)}
      </div>
    </div>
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

function SettlementRow({ settlement, members }: { settlement: Settlement; members: TripMember[] }) {
  const fromMember = members.find(m => m.id === settlement.fromMemberId);
  const toMember = members.find(m => m.id === settlement.toMemberId);
  const Icon = paymentMethodIcons[settlement.method] || CircleDollarSign;

  return (
    <div className="flex items-center justify-between py-2 border-b last:border-0">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-md bg-emerald-100 dark:bg-emerald-900/30">
          <Icon className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
        </div>
        <div>
          <p className="text-sm font-medium">
            {fromMember?.profile.name || 'Unknown'} paid {toMember?.profile.name || 'Unknown'}
          </p>
          <p className="text-xs text-muted-foreground">
            {format(new Date(settlement.createdAt), "MMM d, h:mm a")} via {settlement.method}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span className="font-medium">${settlement.amount.toFixed(2)}</span>
        {settlement.status === 'completed' ? (
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
        ) : (
          <Clock className="h-4 w-4 text-amber-600" />
        )}
      </div>
    </div>
  );
}

export default function Ledger() {
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [selectedBalance, setSelectedBalance] = useState<LedgerBalance | null>(null);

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

  if (summaryLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <Skeleton className="h-4 w-24" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-20" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const balances = summary?.balances || [];
  const totalOwed = balances.filter(b => b.netBalance > 0).reduce((sum, b) => sum + b.netBalance, 0);
  const totalOwedTo = balances.filter(b => b.netBalance < 0).reduce((sum, b) => sum + Math.abs(b.netBalance), 0);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-page-title">Ledger</h1>
          <p className="text-muted-foreground">Track winnings, expenses, and settle up</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <SummaryCard
          title="Total Expenses"
          value={`$${(summary?.totalPooled || 0).toFixed(0)}`}
          icon={DollarSign}
          subtitle="All trip charges"
        />
        <SummaryCard
          title="Winnings Distributed"
          value={`$${(summary?.totalWinningsDistributed || 0).toFixed(0)}`}
          icon={Trophy}
          variant="positive"
          subtitle="Tournament & game prizes"
        />
        <SummaryCard
          title="Settled"
          value={`$${(summary?.totalSettled || 0).toFixed(0)}`}
          icon={CheckCircle2}
          variant="positive"
          subtitle="Payments completed"
        />
        <SummaryCard
          title="Outstanding"
          value={`$${(summary?.totalOutstanding || 0).toFixed(0)}`}
          icon={Clock}
          variant={summary?.totalOutstanding && summary.totalOutstanding > 0 ? "negative" : "default"}
          subtitle="Still to settle"
        />
      </div>

      <Tabs defaultValue="balances" className="space-y-4">
        <TabsList>
          <TabsTrigger value="balances" data-testid="tab-balances">Balances</TabsTrigger>
          <TabsTrigger value="activity" data-testid="tab-activity">Activity</TabsTrigger>
          <TabsTrigger value="payments" data-testid="tab-payments">Payments</TabsTrigger>
        </TabsList>

        <TabsContent value="balances">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Wallet className="h-5 w-5" />
                Member Balances
              </CardTitle>
              <CardDescription>
                Who owes what after expenses and winnings
              </CardDescription>
            </CardHeader>
            <CardContent>
              {balances.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No balance data yet</p>
              ) : (
                <div className="divide-y">
                  {balances
                    .sort((a, b) => b.netBalance - a.netBalance)
                    .map(balance => (
                      <BalanceRow 
                        key={balance.memberId} 
                        balance={balance} 
                        onRecordPayment={handleRecordPayment}
                      />
                    ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="activity">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Recent Activity
              </CardTitle>
              <CardDescription>
                Expenses, winnings, and charges
              </CardDescription>
            </CardHeader>
            <CardContent>
              {entriesLoading ? (
                <div className="space-y-3">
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
                <div className="divide-y">
                  {entries?.slice(0, 20).map(entry => (
                    <EntryRow key={entry.id} entry={entry} />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payments">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ArrowRightLeft className="h-5 w-5" />
                Payment History
              </CardTitle>
              <CardDescription>
                Recorded settlements between members
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!settlements || settlements.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No payments recorded yet</p>
              ) : (
                <div className="divide-y">
                  {settlements.map(settlement => (
                    <SettlementRow 
                      key={settlement.id} 
                      settlement={settlement} 
                      members={members || []}
                    />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="mt-4">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                Payment Options
              </CardTitle>
              <CardDescription>
                Accepted payment methods for settling up
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {paymentMethods?.map(method => {
                  const Icon = paymentMethodIcons[method.type] || CircleDollarSign;
                  return (
                    <div 
                      key={method.id} 
                      className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 border"
                    >
                      <div className="p-2 rounded-md bg-background">
                        <Icon className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium text-sm">{method.label}</p>
                        {method.details && (
                          <p className="text-xs text-muted-foreground">{method.details}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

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
