import { useState } from "react";
import { useParams, Link } from "wouter";
import { format } from "date-fns";
import { ArrowLeft, Printer, CreditCard } from "lucide-react";
import { 
  useGetBill, getGetBillQueryKey,
  useUpdatePayment,
  useGetSettings
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useCurrency } from "@/hooks/use-currency";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

export default function BillDetail() {
  const params = useParams();
  const id = params.id as string;
  const { data: bill, isLoading } = useGetBill(id);
  const { data: settings } = useGetSettings();
  const { format: formatCurrency } = useCurrency();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const updatePaymentMutation = useUpdatePayment();
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState("");

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-32" />
        <Card><CardContent className="h-96 pt-6"><Skeleton className="h-full w-full" /></CardContent></Card>
      </div>
    );
  }

  if (!bill) {
    return <div>Bill not found</div>;
  }

  const handlePrint = () => {
    window.print();
  };

  const handlePayment = () => {
    const amount = parseFloat(paymentAmount);
    if (isNaN(amount) || amount <= 0) {
      toast({ title: "Invalid amount", variant: "destructive" });
      return;
    }
    
    // We add to existing amountPaid
    const newAmountPaid = bill.amountPaid + amount;

    updatePaymentMutation.mutate({ id, data: { amountPaid: newAmountPaid } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetBillQueryKey(id) });
        setIsPaymentOpen(false);
        setPaymentAmount("");
        toast({ title: "Payment recorded successfully" });
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between no-print">
        <div className="flex items-center gap-4">
          <Link href="/bills">
            <Button variant="outline" size="icon" className="h-8 w-8">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Invoice {bill.billCode}</h1>
            <Badge variant={bill.paymentStatus === 'paid' ? 'default' : bill.paymentStatus === 'partial' ? 'secondary' : 'destructive'} className="mt-1">
              {bill.paymentStatus.toUpperCase()}
            </Badge>
          </div>
        </div>
        <div className="flex gap-2">
          {bill.balanceDue > 0 && (
            <Button onClick={() => { setPaymentAmount(bill.balanceDue.toString()); setIsPaymentOpen(true); }} className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white">
              <CreditCard className="h-4 w-4" />
              Record Payment
            </Button>
          )}
          <Button variant="outline" onClick={handlePrint} className="gap-2">
            <Printer className="h-4 w-4" />
            Print Invoice
          </Button>
        </div>
      </div>

      <div id="print-section" className="bg-white text-black p-8 rounded-xl shadow-sm border mx-auto max-w-4xl dark:bg-card dark:text-card-foreground print:shadow-none print:border-none print:p-0">
        {/* Print Header */}
        <div className="flex justify-between items-start border-b pb-6 mb-6">
          <div>
            <h2 className="text-2xl font-serif font-bold text-primary print:text-black">{settings?.labName || "PathLab Pro"}</h2>
            <p className="text-sm text-muted-foreground whitespace-pre-wrap mt-1">{settings?.labAddress}</p>
            <p className="text-sm text-muted-foreground mt-1">Phone: {settings?.labPhone} | Email: {settings?.labEmail}</p>
            {settings?.labLicense && <p className="text-sm text-muted-foreground">Lic No: {settings.labLicense}</p>}
          </div>
          <div className="text-right">
            <h1 className="text-3xl font-light text-muted-foreground tracking-widest uppercase print:text-gray-500">Invoice</h1>
            <p className="font-medium mt-2 text-lg">{bill.billCode}</p>
            <p className="text-sm text-muted-foreground">Date: {format(new Date(bill.createdAt), "MMM d, yyyy")}</p>
          </div>
        </div>

        {/* Patient Details */}
        <div className="flex justify-between mb-8">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Bill To</p>
            <p className="font-bold text-lg">{bill.patient.name}</p>
            <p className="text-sm">Patient ID: {bill.patient.patientCode}</p>
            <p className="text-sm">{bill.patient.age} Yrs / {bill.patient.gender.charAt(0).toUpperCase() + bill.patient.gender.slice(1)}</p>
            <p className="text-sm">{bill.patient.phone}</p>
          </div>
          {bill.patient.referredBy && (
            <div className="space-y-1 text-right">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Referred By</p>
              <p className="font-medium text-base">{bill.patient.referredBy}</p>
            </div>
          )}
        </div>

        {/* Line Items */}
        <Table className="mb-8">
          <TableHeader>
            <TableRow className="border-b-2 border-black dark:border-white print:border-black">
              <TableHead className="font-bold text-black dark:text-white print:text-black">Test Code</TableHead>
              <TableHead className="font-bold text-black dark:text-white print:text-black">Test Name</TableHead>
              <TableHead className="text-right font-bold text-black dark:text-white print:text-black">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {bill.lines.map((line, i) => (
              <TableRow key={i} className="border-b">
                <TableCell className="font-medium">{line.testCode}</TableCell>
                <TableCell>{line.testName}</TableCell>
                <TableCell className="text-right">{formatCurrency(line.price)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {/* Totals */}
        <div className="flex justify-end">
          <div className="w-64 space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span>{formatCurrency(bill.subtotal)}</span>
            </div>
            {bill.discount > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Discount</span>
                <span className="text-destructive">-{formatCurrency(bill.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-bold border-t border-black dark:border-white print:border-black pt-2">
              <span>Total</span>
              <span>{formatCurrency(bill.total)}</span>
            </div>
            <div className="flex justify-between text-sm pt-2">
              <span className="text-muted-foreground">Amount Paid</span>
              <span className="text-emerald-600 dark:text-emerald-400 print:text-black">{formatCurrency(bill.amountPaid)}</span>
            </div>
            <div className="flex justify-between text-base font-bold bg-muted/50 p-2 rounded-md">
              <span>Balance Due</span>
              <span className={bill.balanceDue > 0 ? "text-destructive print:text-black" : ""}>{formatCurrency(bill.balanceDue)}</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-16 text-center text-sm text-muted-foreground border-t pt-8">
          <p>Thank you for choosing {settings?.labName || "PathLab Pro"}.</p>
        </div>
      </div>

      <Dialog open={isPaymentOpen} onOpenChange={setIsPaymentOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Record Payment</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="flex justify-between p-3 bg-muted rounded-lg font-medium text-sm">
              <span>Total Due:</span>
              <span className="text-destructive">{formatCurrency(bill.balanceDue)}</span>
            </div>
            <div className="space-y-2">
              <Label>Payment Amount</Label>
              <Input 
                type="number" 
                value={paymentAmount} 
                onChange={(e) => setPaymentAmount(e.target.value)} 
                autoFocus
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsPaymentOpen(false)}>Cancel</Button>
            <Button onClick={handlePayment} disabled={updatePaymentMutation.isPending}>
              Confirm Payment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}