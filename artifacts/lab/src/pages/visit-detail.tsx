import { useParams, Link, useLocation } from "wouter";
import { format } from "date-fns";
import { ArrowLeft, User, Phone, ClipboardList, CheckCircle2, Clock, ReceiptText, FileText } from "lucide-react";
import { useGetVisit } from "@workspace/api-client-react";
import { useCurrency } from "@/hooks/use-currency";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";

export default function VisitDetail() {
  const params = useParams();
  const id = params.id as string;
  const [_, setLocation] = useLocation();
  const { data: visit, isLoading } = useGetVisit(id);
  const { format: formatCurrency } = useCurrency();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-32" />
        <div className="grid gap-6 md:grid-cols-2">
          <Card><CardContent className="h-48 pt-6"><Skeleton className="h-full w-full" /></CardContent></Card>
          <Card><CardContent className="h-48 pt-6"><Skeleton className="h-full w-full" /></CardContent></Card>
        </div>
        <Card><CardContent className="h-64 pt-6"><Skeleton className="h-full w-full" /></CardContent></Card>
      </div>
    );
  }

  if (!visit) {
    return <div>Visit not found</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/visits">
          <Button variant="outline" size="icon" className="h-8 w-8">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{visit.visitCode}</h1>
          <p className="text-muted-foreground">Visit on {format(new Date(visit.createdAt), "MMMM d, yyyy 'at' HH:mm")}</p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="bg-card/60 backdrop-blur-xl">
          <CardHeader>
            <CardTitle>Patient Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-start">
              <div>
                <Link href={`/patients/${visit.patient.id}`}>
                  <h3 className="font-semibold text-lg hover:underline cursor-pointer text-primary">{visit.patient.name}</h3>
                </Link>
                <p className="text-sm text-muted-foreground">{visit.patient.patientCode}</p>
              </div>
              <Badge variant="outline">{visit.patient.age} yrs / <span className="capitalize">{visit.patient.gender}</span></Badge>
            </div>
            <Separator />
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="space-y-1">
                <span className="text-muted-foreground flex items-center gap-1"><Phone className="h-3 w-3" /> Phone</span>
                <p className="font-medium">{visit.patient.phone}</p>
              </div>
              {visit.patient.referredBy && (
                <div className="space-y-1">
                  <span className="text-muted-foreground flex items-center gap-1"><User className="h-3 w-3" /> Referred By</span>
                  <p className="font-medium">{visit.patient.referredBy}</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card/60 backdrop-blur-xl">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div className="space-y-1">
              <CardTitle>Billing Summary</CardTitle>
              <CardDescription>{visit.bill.billCode}</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={() => setLocation(`/bills/${visit.bill.id}`)}>
              <ReceiptText className="h-4 w-4 mr-2" />
              View Bill
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Total Amount</span>
              <span className="font-medium">{formatCurrency(visit.bill.total)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Amount Paid</span>
              <span className="font-medium text-emerald-500">{formatCurrency(visit.bill.amountPaid)}</span>
            </div>
            <div className="flex justify-between text-sm font-medium">
              <span className="text-muted-foreground">Balance Due</span>
              <span className={visit.bill.balanceDue > 0 ? "text-destructive" : ""}>{formatCurrency(visit.bill.balanceDue)}</span>
            </div>
            <Separator />
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">Payment Status</span>
              <Badge variant={visit.bill.paymentStatus === 'paid' ? 'default' : visit.bill.paymentStatus === 'partial' ? 'secondary' : 'destructive'} className="w-fit">
                {visit.bill.paymentStatus.toUpperCase()}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-card/60 backdrop-blur-xl">
        <CardHeader>
          <CardTitle>Test Reports</CardTitle>
          <CardDescription>Enter results for ordered tests.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {visit.reports.map((report) => (
              <div key={report.id} className="flex items-center justify-between p-4 rounded-lg border bg-card/50 transition-colors hover:bg-muted/50">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{report.testName}</span>
                    <Badge variant={report.status === 'completed' ? 'default' : 'outline'} className="text-[10px] h-5 gap-1">
                      {report.status === 'completed' ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                      {report.status.toUpperCase()}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{report.testCode} • {report.reportCode}</p>
                </div>
                <Button onClick={() => setLocation(`/reports/${report.id}`)} variant={report.status === 'completed' ? "outline" : "default"}>
                  <FileText className="h-4 w-4 mr-2" />
                  {report.status === 'completed' ? "View Report" : "Enter Results"}
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}