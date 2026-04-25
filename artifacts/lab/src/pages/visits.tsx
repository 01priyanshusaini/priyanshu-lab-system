import { useState } from "react";
import { useLocation, Link } from "wouter";
import { format } from "date-fns";
import { Plus, Search, ClipboardList, ChevronRight, CheckCircle2, Clock } from "lucide-react";
import { 
  useListVisits, getListVisitsQueryKey,
  useCreateVisit,
  useListPatients,
  useListTests,
  ListVisitsStatus
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useCurrency } from "@/hooks/use-currency";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";

const visitSchema = z.object({
  patientId: z.string().min(1, "Patient is required"),
  testIds: z.array(z.string()).min(1, "At least one test must be selected"),
  discount: z.coerce.number().min(0).optional(),
  amountPaid: z.coerce.number().min(0).optional(),
  notes: z.string().optional(),
});

type VisitFormValues = z.infer<typeof visitSchema>;

export default function Visits() {
  const [_, setLocation] = useLocation();
  const [status, setStatus] = useState<ListVisitsStatus>("all");
  const { data: visits, isLoading } = useListVisits({ status: status === "all" ? undefined : status });
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { format: formatCurrency } = useCurrency();

  const [isFormOpen, setIsFormOpen] = useState(false);

  const createMutation = useCreateVisit();
  const { data: patients } = useListPatients();
  const { data: tests } = useListTests();

  const form = useForm<VisitFormValues>({
    resolver: zodResolver(visitSchema),
    defaultValues: {
      patientId: "",
      testIds: [],
      discount: 0,
      amountPaid: 0,
      notes: ""
    }
  });

  const selectedTestIds = form.watch("testIds");
  const discount = form.watch("discount") || 0;
  
  const subtotal = tests?.filter(t => selectedTestIds.includes(t.id)).reduce((sum, t) => sum + t.price, 0) || 0;
  const total = Math.max(0, subtotal - discount);

  const handleOpenForm = () => {
    form.reset({
      patientId: "",
      testIds: [],
      discount: 0,
      amountPaid: 0,
      notes: ""
    });
    setIsFormOpen(true);
  };

  const onSubmit = (data: VisitFormValues) => {
    createMutation.mutate({ data }, {
      onSuccess: (res) => {
        queryClient.invalidateQueries({ queryKey: getListVisitsQueryKey() });
        setIsFormOpen(false);
        toast({ title: "Visit created successfully" });
        setLocation(`/visits/${res.id}`);
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Visits</h1>
          <p className="text-muted-foreground">Manage patient visits and lab test orders.</p>
        </div>
        <Button onClick={() => handleOpenForm()} className="gap-2">
          <Plus className="h-4 w-4" />
          New Visit
        </Button>
      </div>

      <Card className="bg-card/60 backdrop-blur-xl">
        <CardHeader className="pb-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Tabs value={status} onValueChange={(v) => setStatus(v as ListVisitsStatus)} className="w-full max-w-[400px]">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="all">All Visits</TabsTrigger>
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
                  <TableHead>Visit Code</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead>Tests</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead>Reports</TableHead>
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
                      <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-16 rounded-full" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-16 rounded-full" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : visits?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="h-32 text-center text-muted-foreground">
                      <div className="flex flex-col items-center justify-center">
                        <ClipboardList className="h-10 w-10 mb-2 opacity-20" />
                        <p>No visits found.</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  visits?.map((visit) => (
                    <TableRow 
                      key={visit.id} 
                      className="cursor-pointer transition-colors hover:bg-muted/50"
                      onClick={() => setLocation(`/visits/${visit.id}`)}
                    >
                      <TableCell className="font-medium">{visit.visitCode}</TableCell>
                      <TableCell>{format(new Date(visit.createdAt), "MMM d, yyyy HH:mm")}</TableCell>
                      <TableCell>
                        <div className="font-medium">{visit.patientName}</div>
                        <div className="text-xs text-muted-foreground">{visit.patientCode}</div>
                      </TableCell>
                      <TableCell>{visit.testCount}</TableCell>
                      <TableCell className="font-medium">{formatCurrency(visit.totalAmount)}</TableCell>
                      <TableCell>
                        <Badge variant={visit.paymentStatus === 'paid' ? 'default' : visit.paymentStatus === 'partial' ? 'secondary' : 'destructive'} className="w-fit">
                          {visit.paymentStatus.toUpperCase()}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={visit.reportStatus === 'completed' ? 'default' : visit.reportStatus === 'partial' ? 'secondary' : 'outline'} className="w-fit gap-1">
                          {visit.reportStatus === 'completed' ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                          {visit.reportStatus.toUpperCase()}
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

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>New Visit</DialogTitle>
            <DialogDescription>Create a new visit and order lab tests.</DialogDescription>
          </DialogHeader>
          
          <div className="overflow-y-auto flex-1 pr-2 pb-4">
            <Form {...form}>
              <form id="visit-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="patientId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Patient</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select patient" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {patients?.map((p) => (
                            <SelectItem key={p.id} value={p.id}>
                              {p.name} ({p.patientCode})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="testIds"
                  render={() => (
                    <FormItem>
                      <FormLabel>Select Tests</FormLabel>
                      <ScrollArea className="h-[200px] w-full rounded-md border p-4">
                        <div className="space-y-4">
                          {tests?.map((test) => (
                            <FormField
                              key={test.id}
                              control={form.control}
                              name="testIds"
                              render={({ field }) => {
                                return (
                                  <FormItem
                                    key={test.id}
                                    className="flex flex-row items-start space-x-3 space-y-0 rounded-md border bg-card/50 p-3 shadow-sm hover:bg-muted/50 cursor-pointer"
                                  >
                                    <FormControl>
                                      <Checkbox
                                        checked={field.value?.includes(test.id)}
                                        onCheckedChange={(checked) => {
                                          return checked
                                            ? field.onChange([...field.value, test.id])
                                            : field.onChange(
                                                field.value?.filter(
                                                  (value) => value !== test.id
                                                )
                                              )
                                        }}
                                      />
                                    </FormControl>
                                    <div className="flex-1 flex justify-between">
                                      <div className="space-y-1 leading-none">
                                        <FormLabel className="cursor-pointer font-medium">
                                          {test.name}
                                        </FormLabel>
                                        <p className="text-xs text-muted-foreground">{test.code} • {test.category}</p>
                                      </div>
                                      <div className="font-medium">{formatCurrency(test.price)}</div>
                                    </div>
                                  </FormItem>
                                )
                              }}
                            />
                          ))}
                        </div>
                      </ScrollArea>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="bg-muted/30 p-4 rounded-lg border space-y-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="font-medium">{formatCurrency(subtotal)}</span>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="discount"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Discount Amount</FormLabel>
                          <FormControl><Input type="number" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="amountPaid"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Initial Payment</FormLabel>
                          <FormControl><Input type="number" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="flex justify-between text-lg font-bold border-t pt-4">
                    <span>Total Amount</span>
                    <span className="text-primary">{formatCurrency(total)}</span>
                  </div>
                </div>

                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notes (Optional)</FormLabel>
                      <FormControl><Input placeholder="Any specific instructions..." {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </form>
            </Form>
          </div>
          
          <DialogFooter className="pt-4 border-t mt-auto">
            <Button type="button" variant="outline" onClick={() => setIsFormOpen(false)}>Cancel</Button>
            <Button type="submit" form="visit-form" disabled={createMutation.isPending}>
              Create Visit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}