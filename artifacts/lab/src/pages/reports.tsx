import { useState } from "react";
import { useLocation } from "wouter";
import { format } from "date-fns";
import { ChevronRight, FileText, CheckCircle2, Clock } from "lucide-react";
import { useListReports, ListReportsStatus } from "@workspace/api-client-react";

import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function Reports() {
  const [_, setLocation] = useLocation();
  const [status, setStatus] = useState<ListReportsStatus>("all");
  const { data: reports, isLoading } = useListReports({ status: status === "all" ? undefined : status });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Reports</h1>
          <p className="text-muted-foreground">Manage and enter test results.</p>
        </div>
      </div>

      <Card className="bg-card/60 backdrop-blur-xl">
        <CardHeader className="pb-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Tabs value={status} onValueChange={(v) => setStatus(v as ListReportsStatus)} className="w-full max-w-[400px]">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="pending">Pending</TabsTrigger>
              <TabsTrigger value="completed">Completed</TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50 hover:bg-muted/50">
                  <TableHead>Report ID</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead>Test</TableHead>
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
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : reports?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                      <div className="flex flex-col items-center justify-center">
                        <FileText className="h-10 w-10 mb-2 opacity-20" />
                        <p>No reports found.</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  reports?.map((report) => (
                    <TableRow 
                      key={report.id} 
                      className="cursor-pointer transition-colors hover:bg-muted/50"
                      onClick={() => setLocation(`/reports/${report.id}`)}
                    >
                      <TableCell className="font-medium text-primary">{report.reportCode}</TableCell>
                      <TableCell>{format(new Date(report.createdAt), "MMM d, yyyy")}</TableCell>
                      <TableCell>
                        <div className="font-medium">{report.patientName}</div>
                        <div className="text-xs text-muted-foreground">{report.patientCode}</div>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">{report.testName}</div>
                        <div className="text-xs text-muted-foreground">{report.testCode}</div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={report.status === 'completed' ? 'default' : 'outline'} className="gap-1 w-fit">
                          {report.status === 'completed' ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                          {report.status.toUpperCase()}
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