import { useParams, Link } from "wouter";
import { format } from "date-fns";
import { ArrowLeft, User, Phone, MapPin, Mail, Clock, FileText } from "lucide-react";
import { useGetPatient } from "@workspace/api-client-react";
import { useCurrency } from "@/hooks/use-currency";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

export default function PatientDetail() {
  const params = useParams();
  const id = params.id as string;
  const { data: patient, isLoading } = useGetPatient(id);
  const { format: formatCurrency } = useCurrency();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-32" />
        <Card><CardContent className="h-48 pt-6"><Skeleton className="h-full w-full" /></CardContent></Card>
        <Card><CardContent className="h-64 pt-6"><Skeleton className="h-full w-full" /></CardContent></Card>
      </div>
    );
  }

  if (!patient) {
    return <div>Patient not found</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/patients">
          <Button variant="outline" size="icon" className="h-8 w-8">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{patient.name}</h1>
          <p className="text-muted-foreground">{patient.patientCode} • Registered {format(new Date(patient.createdAt), "MMM d, yyyy")}</p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="bg-card/60 backdrop-blur-xl md:col-span-1">
          <CardHeader>
            <CardTitle>Profile</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3 text-sm">
              <User className="h-4 w-4 text-muted-foreground" />
              <span className="font-medium">{patient.age} years / <span className="capitalize">{patient.gender}</span></span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <Phone className="h-4 w-4 text-muted-foreground" />
              <span>{patient.phone}</span>
            </div>
            {patient.email && (
              <div className="flex items-center gap-3 text-sm">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <span>{patient.email}</span>
              </div>
            )}
            {patient.address && (
              <div className="flex items-start gap-3 text-sm">
                <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                <span>{patient.address}</span>
              </div>
            )}
            {patient.referredBy && (
              <div className="mt-4 pt-4 border-t">
                <p className="text-xs text-muted-foreground mb-1">Referred By</p>
                <p className="text-sm font-medium">{patient.referredBy}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-card/60 backdrop-blur-xl md:col-span-2">
          <CardHeader>
            <CardTitle>Visit History</CardTitle>
          </CardHeader>
          <CardContent>
            {patient.visits && patient.visits.length > 0 ? (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50 hover:bg-muted/50">
                      <TableHead>Visit</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Tests</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {patient.visits.map((visit) => (
                      <TableRow key={visit.id}>
                        <TableCell>
                          <Link href={`/visits/${visit.id}`}>
                            <span className="font-medium text-primary hover:underline cursor-pointer">
                              {visit.visitCode}
                            </span>
                          </Link>
                        </TableCell>
                        <TableCell>{format(new Date(visit.createdAt), "MMM d, yyyy")}</TableCell>
                        <TableCell>{visit.testCount} tests</TableCell>
                        <TableCell>{formatCurrency(visit.totalAmount)}</TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-1">
                            <Badge variant={visit.paymentStatus === 'paid' ? 'default' : visit.paymentStatus === 'partial' ? 'secondary' : 'destructive'} className="w-fit">
                              {visit.paymentStatus.toUpperCase()}
                            </Badge>
                            <Badge variant={visit.reportStatus === 'completed' ? 'default' : 'outline'} className="w-fit">
                              {visit.reportStatus === 'completed' ? 'REPORT READY' : 'PENDING'}
                            </Badge>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-48 text-muted-foreground">
                <Clock className="h-8 w-8 mb-2 opacity-20" />
                <p>No visits recorded yet.</p>
                <Link href="/visits">
                  <Button variant="link" className="mt-2 text-primary">Create a visit</Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}