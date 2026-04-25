import { useState } from "react";
import { Plus, Search, Trash2, Edit2, FlaskConical, PlusCircle } from "lucide-react";
import { 
  useListTests, getListTestsQueryKey,
  useCreateTest, useUpdateTest, useDeleteTest
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useCurrency } from "@/hooks/use-currency";
import { Badge } from "@/components/ui/badge";

const parameterSchema = z.object({
  name: z.string().min(1, "Required"),
  unit: z.string().min(1, "Required"),
  referenceRange: z.string().min(1, "Required"),
});

const testSchema = z.object({
  code: z.string().min(1, "Required"),
  name: z.string().min(1, "Required"),
  category: z.string().min(1, "Required"),
  price: z.coerce.number().min(0),
  sampleType: z.string().min(1, "Required"),
  parameters: z.array(parameterSchema).min(1, "At least one parameter is required"),
});

type TestFormValues = z.infer<typeof testSchema>;

export default function Tests() {
  const [search, setSearch] = useState("");
  const { data: tests, isLoading } = useListTests({ search: search || undefined });
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { format } = useCurrency();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const createMutation = useCreateTest();
  const updateMutation = useUpdateTest();
  const deleteMutation = useDeleteTest();

  const form = useForm<TestFormValues>({
    resolver: zodResolver(testSchema),
    defaultValues: {
      code: "", name: "", category: "", price: 0, sampleType: "Blood",
      parameters: [{ name: "", unit: "", referenceRange: "" }]
    }
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "parameters"
  });

  const handleOpenForm = (test?: any) => {
    if (test) {
      setEditingId(test.id);
      form.reset({
        code: test.code,
        name: test.name,
        category: test.category,
        price: test.price,
        sampleType: test.sampleType,
        parameters: test.parameters,
      });
    } else {
      setEditingId(null);
      form.reset({
        code: "", name: "", category: "", price: 0, sampleType: "Blood",
        parameters: [{ name: "", unit: "", referenceRange: "" }]
      });
    }
    setIsFormOpen(true);
  };

  const onSubmit = (data: TestFormValues) => {
    if (editingId) {
      updateMutation.mutate({ id: editingId, data }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListTestsQueryKey() });
          setIsFormOpen(false);
          toast({ title: "Test updated successfully" });
        }
      });
    } else {
      createMutation.mutate({ data }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListTestsQueryKey() });
          setIsFormOpen(false);
          toast({ title: "Test created successfully" });
        }
      });
    }
  };

  const handleDelete = () => {
    if (!deletingId) return;
    deleteMutation.mutate({ id: deletingId }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListTestsQueryKey() });
        setIsDeleteOpen(false);
        toast({ title: "Test deleted" });
      },
      onError: (err: any) => {
        toast({ title: "Failed to delete", description: err.message, variant: "destructive" });
        setIsDeleteOpen(false);
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Test Catalog</h1>
          <p className="text-muted-foreground">Manage your lab tests, parameters, and pricing.</p>
        </div>
        <Button onClick={() => handleOpenForm()} className="gap-2">
          <Plus className="h-4 w-4" />
          Add Test
        </Button>
      </div>

      <Card className="bg-card/60 backdrop-blur-xl">
        <CardHeader className="pb-4">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search tests by name or code..."
              className="pl-8 bg-background/50"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50 hover:bg-muted/50">
                  <TableHead>Code</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Sample Type</TableHead>
                  <TableHead>Params</TableHead>
                  <TableHead className="text-right">Price</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-8" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-16 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : tests?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                      <div className="flex flex-col items-center justify-center">
                        <FlaskConical className="h-10 w-10 mb-2 opacity-20" />
                        <p>No tests found.</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  tests?.map((test) => (
                    <TableRow key={test.id} className="transition-colors hover:bg-muted/50">
                      <TableCell className="font-medium">{test.code}</TableCell>
                      <TableCell className="font-medium">{test.name}</TableCell>
                      <TableCell><Badge variant="outline">{test.category}</Badge></TableCell>
                      <TableCell>{test.sampleType}</TableCell>
                      <TableCell>{test.parameters?.length || 0}</TableCell>
                      <TableCell className="text-right font-medium">{format(test.price)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="icon" onClick={() => handleOpenForm(test)}>
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => { setDeletingId(test.id); setIsDeleteOpen(true); }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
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
            <DialogTitle>{editingId ? "Edit Test" : "Add Test"}</DialogTitle>
          </DialogHeader>
          
          <div className="overflow-y-auto flex-1 pr-2 pb-4">
            <Form {...form}>
              <form id="test-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="code"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Test Code</FormLabel>
                        <FormControl><Input placeholder="e.g. CBC01" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Test Name</FormLabel>
                        <FormControl><Input placeholder="Complete Blood Count" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="category"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Category</FormLabel>
                        <FormControl><Input placeholder="Hematology" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="sampleType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Sample Type</FormLabel>
                        <FormControl><Input placeholder="Blood" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="price"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Price</FormLabel>
                        <FormControl><Input type="number" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-medium">Test Parameters</h4>
                    <Button 
                      type="button" 
                      variant="outline" 
                      size="sm" 
                      onClick={() => append({ name: "", unit: "", referenceRange: "" })}
                      className="gap-1 h-8"
                    >
                      <PlusCircle className="h-3.5 w-3.5" /> Add
                    </Button>
                  </div>
                  
                  <div className="space-y-3">
                    {fields.map((item, index) => (
                      <div key={item.id} className="flex items-start gap-2 bg-muted/30 p-3 rounded-lg border">
                        <div className="flex-1 grid grid-cols-3 gap-2">
                          <FormField
                            control={form.control}
                            name={`parameters.${index}.name`}
                            render={({ field }) => (
                              <FormItem>
                                <FormControl><Input placeholder="Parameter Name (e.g. Hemoglobin)" className="h-8 text-sm" {...field} /></FormControl>
                                <FormMessage className="text-xs" />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name={`parameters.${index}.unit`}
                            render={({ field }) => (
                              <FormItem>
                                <FormControl><Input placeholder="Unit (e.g. g/dL)" className="h-8 text-sm" {...field} /></FormControl>
                                <FormMessage className="text-xs" />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name={`parameters.${index}.referenceRange`}
                            render={({ field }) => (
                              <FormItem>
                                <FormControl><Input placeholder="Range (e.g. 13.0 - 17.0)" className="h-8 text-sm" {...field} /></FormControl>
                                <FormMessage className="text-xs" />
                              </FormItem>
                            )}
                          />
                        </div>
                        {fields.length > 1 && (
                          <Button 
                            type="button" 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 text-destructive hover:bg-destructive/10" 
                            onClick={() => remove(index)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    ))}
                    {form.formState.errors.parameters?.root && (
                      <p className="text-sm text-destructive">{form.formState.errors.parameters.root.message}</p>
                    )}
                  </div>
                </div>
              </form>
            </Form>
          </div>
          
          <DialogFooter className="pt-4 border-t mt-auto">
            <Button type="button" variant="outline" onClick={() => setIsFormOpen(false)}>Cancel</Button>
            <Button type="submit" form="test-form" disabled={createMutation.isPending || updateMutation.isPending}>
              {editingId ? "Save Changes" : "Create Test"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this test from the catalog. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}