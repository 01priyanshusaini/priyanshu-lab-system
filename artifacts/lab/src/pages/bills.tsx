import { useState } from "react";
import { useLocation } from "wouter";
import { format } from "date-fns";
import { Search, ChevronRight, ReceiptText } from "lucide-react";
import { useListBills, ListBillsPaymentStatus } from "@workspace/api-client-react";
import { useCurrency } from "@/hooks/use-currency";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function Bills() {
  const [_, setLocation] = useLocation();
  const [status, setStatus] = useState<ListBillsPaymentStatus>("all");
  const { data: bills, isLoading } = useListBills({ paymentStatus: status === "all" ? undefined : status });
  const { format: formatCurrency } = useCurrency();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Billing</h1>
          <p className="text-muted-foreground">Manage invoices and track payments.</p>
        </div>
      </div>

      <Card className="bg-card/60 backdrop-blur-xl">
        <CardHeader className="pb-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Tabs value={status} onValueChange={(v) => setStatus(v as ListBillsPaymentStatus)} className="w-full max-w-[500px]">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="paid">Paid</TabsTrigger>
              <TabsTrigger value="partial">Partial</TabsTrigger>
              <TabsTrigger value="unpaid">Unpaid</TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50 hover:bg-muted/50">
                  <TableHead>Bill No.</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-right">Paid</TableHead>
                  <TableHead className="text-right">Due</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-16 rounded-full" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : bills?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="h-32 text-center text-muted-foreground">
                      <div className="flex flex-col items-center justify-center">
                        <ReceiptText className="h-10 w-10 mb-2 opacity-20" />
                        <p>No bills found.</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  bills?.map((bill) => (
                    <TableRow 
                      key={bill.id} 
                      className="cursor-pointer transition-colors hover:bg-muted/50"
                      onClick={() => setLocation(`/bills/${bill.id}`)}
                    >
                      <TableCell className="font-medium text-primary">{bill.billCode}</TableCell>
                      <TableCell>{format(new Date(bill.createdAt), "MMM d, yyyy")}</TableCell>
                      <TableCell>
                        <div className="font-medium">{bill.patientName}</div>
                        <div className="text-xs text-muted-foreground">{bill.patientCode}</div>
                      </TableCell>
                      <TableCell className="text-right font-medium">{formatCurrency(bill.total)}</TableCell>
                      <TableCell className="text-right text-emerald-500 font-medium">{formatCurrency(bill.amountPaid)}</TableCell>
                      <TableCell className={`text-right font-medium ${bill.balanceDue > 0 ? "text-destructive" : ""}`}>
                        {formatCurrency(bill.balanceDue)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={bill.paymentStatus === 'paid' ? 'default' : bill.paymentStatus === 'partial' ? 'secondary' : 'destructive'} className="w-fit">
                          {bill.paymentStatus.toUpperCase()}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon">
                          <ChevronRight className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}