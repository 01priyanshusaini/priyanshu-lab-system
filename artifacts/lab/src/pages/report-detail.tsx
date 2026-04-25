import { useState, useEffect } from "react";
import { useParams, Link } from "wouter";
import { format } from "date-fns";
import { ArrowLeft, Printer, Save, CheckCircle2 } from "lucide-react";
import { 
  useGetReport, getGetReportQueryKey,
  useUpdateReport,
  useGetSettings,
  ReportResultValue,
  ReportResultValueFlag
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

export default function ReportDetail() {
  const params = useParams();
  const id = params.id as string;
  const { data: report, isLoading } = useGetReport(id);
  const { data: settings } = useGetSettings();
  const updateMutation = useUpdateReport();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [results, setResults] = useState<ReportResultValue[]>([]);
  const [notes, setNotes] = useState("");

  // Initialize form state from report data once loaded
  useEffect(() => {
    if (report) {
      if (report.results && report.results.length > 0) {
        setResults(report.results);
      } else {
        // Initialize from test parameters
        setResults(report.test.parameters.map(p => ({
          name: p.name,
          unit: p.unit,
          referenceRange: p.referenceRange,
          value: "",
          flag: "normal" as ReportResultValueFlag
        })));
      }
      setNotes(report.notes || "");
    }
  }, [report]);

  if (isLoading || !report) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-32" />
        <Card><CardContent className="h-96 pt-6"><Skeleton className="h-full w-full" /></CardContent></Card>
      </div>
    );
  }

  const handleResultChange = (index: number, field: keyof ReportResultValue, value: any) => {
    const newResults = [...results];
    newResults[index] = { ...newResults[index], [field]: value };
    setResults(newResults);
  };

  const handleSave = (status: "pending" | "completed") => {
    updateMutation.mutate({
      id,
      data: {
        results,
        notes,
        status
      }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetReportQueryKey(id) });
        toast({ title: `Report ${status === 'completed' ? 'completed' : 'saved'} successfully` });
      }
    });
  };

  const handlePrint = () => {
    window.print();
  };

  const isCompleted = report.status === "completed";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between no-print">
        <div className="flex items-center gap-4">
          <Link href="/reports">
            <Button variant="outline" size="icon" className="h-8 w-8">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold tracking-tight">Report {report.reportCode}</h1>
              <Badge variant={isCompleted ? 'default' : 'outline'} className="h-6">
                {report.status.toUpperCase()}
              </Badge>
            </div>
            <p className="text-muted-foreground">{report.test.name} for {report.patient.name}</p>
          </div>
        </div>
        <div className="flex gap-2">
          {!isCompleted && (
            <>
              <Button variant="outline" onClick={() => handleSave("pending")} disabled={updateMutation.isPending}>
                <Save className="h-4 w-4 mr-2" /> Save Draft
              </Button>
              <Button onClick={() => handleSave("completed")} disabled={updateMutation.isPending} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                <CheckCircle2 className="h-4 w-4 mr-2" /> Mark as Completed
              </Button>
            </>
          )}
          {isCompleted && (
            <>
              <Button variant="outline" onClick={() => handleSave("pending")} disabled={updateMutation.isPending}>
                Edit Results
              </Button>
              <Button onClick={handlePrint} className="gap-2">
                <Printer className="h-4 w-4" /> Print Report
              </Button>
            </>
          )}
        </div>
      </div>

      <div id="print-section" className="bg-white text-black p-8 rounded-xl shadow-sm border mx-auto max-w-4xl dark:bg-card dark:text-card-foreground print:shadow-none print:border-none print:p-0">
        {/* Print Header */}
        <div className="flex justify-between items-start border-b pb-6 mb-6">
          <div>
            <h2 className="text-2xl font-serif font-bold text-primary print:text-black">{settings?.labName || "PathLab Pro"}</h2>
            <p className="text-sm text-muted-foreground whitespace-pre-wrap mt-1">{settings?.labAddress}</p>
            <p className="text-sm text-muted-foreground mt-1">Phone: {settings?.labPhone}</p>
          </div>
          <div className="text-right">
            <h1 className="text-3xl font-light text-muted-foreground tracking-widest uppercase print:text-gray-500">Lab Report</h1>
            <p className="font-medium mt-2">{report.reportCode}</p>
            <p className="text-sm text-muted-foreground">Date: {format(new Date(report.createdAt), "MMM d, yyyy")}</p>
          </div>
        </div>

        {/* Patient Details Row */}
        <div className="grid grid-cols-2 gap-8 mb-8 bg-muted/30 p-4 rounded-lg print:bg-transparent print:p-0 print:border-b print:pb-4 print:mb-6 print:rounded-none">
          <div>
            <table className="text-sm w-full">
              <tbody>
                <tr><td className="text-muted-foreground w-24 py-1">Patient Name:</td><td className="font-bold text-base">{report.patient.name}</td></tr>
                <tr><td className="text-muted-foreground py-1">Age/Gender:</td><td className="font-medium">{report.patient.age} Yrs / {report.patient.gender}</td></tr>
                <tr><td className="text-muted-foreground py-1">Patient ID:</td><td className="font-medium">{report.patient.patientCode}</td></tr>
              </tbody>
            </table>
          </div>
          <div>
            <table className="text-sm w-full">
              <tbody>
                <tr><td className="text-muted-foreground w-24 py-1">Referred By:</td><td className="font-medium">{report.patient.referredBy || "Self"}</td></tr>
                <tr><td className="text-muted-foreground py-1">Sample:</td><td className="font-medium">{report.test.sampleType}</td></tr>
                {report.completedAt && (
                  <tr><td className="text-muted-foreground py-1">Reported:</td><td className="font-medium">{format(new Date(report.completedAt), "MMM d, yyyy HH:mm")}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Test Name Header */}
        <div className="text-center border-y-2 border-black dark:border-white print:border-black py-2 mb-6">
          <h3 className="text-lg font-bold uppercase tracking-wider">{report.test.name}</h3>
        </div>

        {/* Results Table */}
        <Table className="mb-8">
          <TableHeader>
            <TableRow className="border-b-2 border-black dark:border-white print:border-black">
              <TableHead className="font-bold text-black dark:text-white print:text-black">Investigation</TableHead>
              <TableHead className="font-bold text-black dark:text-white print:text-black">Result</TableHead>
              <TableHead className="font-bold text-black dark:text-white print:text-black">Reference Range</TableHead>
              <TableHead className="font-bold text-black dark:text-white print:text-black">Unit</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {results.map((result, index) => (
              <TableRow key={index} className="border-b">
                <TableCell className="font-medium align-top py-3">{result.name}</TableCell>
                <TableCell className="align-top py-3">
                  {!isCompleted ? (
                    <div className="flex gap-2 items-center">
                      <Input 
                        value={result.value} 
                        onChange={(e) => handleResultChange(index, "value", e.target.value)}
                        className="w-32 h-8"
                        placeholder="Value"
                      />
                      <Select 
                        value={result.flag || "normal"} 
                        onValueChange={(val) => handleResultChange(index, "flag", val)}
                      >
                        <SelectTrigger className="w-24 h-8">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="normal">Normal</SelectItem>
                          <SelectItem value="high">High</SelectItem>
                          <SelectItem value="low">Low</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  ) : (
                    <span className={`font-bold text-base ${result.flag === 'high' ? 'text-destructive' : result.flag === 'low' ? 'text-blue-600' : ''}`}>
                      {result.value} {result.flag !== 'normal' ? (result.flag === 'high' ? '(H)' : '(L)') : ''}
                    </span>
                  )}
                </TableCell>
                <TableCell className="align-top py-3 whitespace-pre-wrap text-muted-foreground">{result.referenceRange}</TableCell>
                <TableCell className="align-top py-3">{result.unit}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {/* Notes */}
        <div className="mb-12">
          <p className="font-bold mb-2">Remarks / Notes</p>
          {!isCompleted ? (
            <Textarea 
              value={notes} 
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add clinical interpretation or remarks..."
              className="min-h-[100px]"
            />
          ) : (
            <p className="text-sm whitespace-pre-wrap border p-4 rounded-md min-h-[60px] print:border-none print:p-0">
              {notes || "No remarks."}
            </p>
          )}
        </div>

        {/* Print Signatures */}
        <div className="hidden print:flex justify-between items-end mt-24">
          <div className="text-center w-48">
            <div className="border-t border-black mb-2"></div>
            <p className="font-medium text-sm">Checked By</p>
            <p className="text-xs text-gray-500">Technician</p>
          </div>
          <div className="text-center w-64">
            {settings?.doctorSignature ? (
              <img src={settings.doctorSignature} alt="Signature" className="h-16 mx-auto mb-2 object-contain" />
            ) : (
              <div className="h-16 mb-2"></div>
            )}
            <div className="border-t border-black mb-2"></div>
            <p className="font-bold text-sm">{settings?.doctorName || "Doctor Signature"}</p>
            <p className="text-xs text-gray-800">{settings?.doctorQualification}</p>
            <p className="text-xs text-gray-500">{settings?.doctorRegistration}</p>
          </div>
        </div>

        {/* Print Footer Text */}
        {settings?.reportFooter && (
          <div className="hidden print:block mt-8 text-center text-xs text-gray-500 border-t pt-2">
            {settings.reportFooter}
          </div>
        )}
        <div className="hidden print:block mt-2 text-center text-[10px] text-gray-400">
          *** End of Report ***
        </div>
      </div>
    </div>
  );
}