import { useEffect } from "react";
import { Save, Building2, UserCircle, Receipt } from "lucide-react";
import { 
  useGetSettings, getGetSettingsQueryKey,
  useUpdateSettings
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Separator } from "@/components/ui/separator";

const settingsSchema = z.object({
  labName: z.string().min(1, "Required"),
  labAddress: z.string().min(1, "Required"),
  labPhone: z.string().min(1, "Required"),
  labEmail: z.string().email(),
  labLicense: z.string().optional(),
  doctorName: z.string().min(1, "Required"),
  doctorQualification: z.string().min(1, "Required"),
  doctorRegistration: z.string().optional(),
  doctorSignature: z.string().optional(),
  reportFooter: z.string().optional(),
  currencySymbol: z.string().min(1, "Required"),
});

type SettingsFormValues = z.infer<typeof settingsSchema>;

export default function Settings() {
  const { data: settings, isLoading } = useGetSettings();
  const updateMutation = useUpdateSettings();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const form = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      labName: "", labAddress: "", labPhone: "", labEmail: "", labLicense: "",
      doctorName: "", doctorQualification: "", doctorRegistration: "", doctorSignature: "",
      reportFooter: "", currencySymbol: "₹"
    }
  });

  useEffect(() => {
    if (settings) {
      form.reset({
        labName: settings.labName,
        labAddress: settings.labAddress,
        labPhone: settings.labPhone,
        labEmail: settings.labEmail,
        labLicense: settings.labLicense || "",
        doctorName: settings.doctorName,
        doctorQualification: settings.doctorQualification,
        doctorRegistration: settings.doctorRegistration || "",
        doctorSignature: settings.doctorSignature || "",
        reportFooter: settings.reportFooter || "",
        currencySymbol: settings.currencySymbol
      });
    }
  }, [settings, form]);

  const onSubmit = (data: SettingsFormValues) => {
    updateMutation.mutate({ data }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetSettingsQueryKey() });
        toast({ title: "Settings saved successfully" });
      }
    });
  };

  if (isLoading) {
    return <div className="space-y-6"><Skeleton className="h-8 w-32" /><Skeleton className="h-[600px] w-full" /></div>;
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Lab Settings</h1>
        <p className="text-muted-foreground">Configure lab identity, doctor details, and print templates.</p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <Card className="bg-card/60 backdrop-blur-xl">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-primary" />
                <CardTitle>Lab Information</CardTitle>
              </div>
              <CardDescription>This information appears on reports and invoices.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="labName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Lab Name</FormLabel>
                      <FormControl><Input {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="labLicense"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>License / Reg No.</FormLabel>
                      <FormControl><Input {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="labAddress"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Address</FormLabel>
                    <FormControl><Textarea {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="labPhone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phone Number</FormLabel>
                      <FormControl><Input {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="labEmail"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email Address</FormLabel>
                      <FormControl><Input type="email" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card/60 backdrop-blur-xl">
            <CardHeader>
              <div className="flex items-center gap-2">
                <UserCircle className="h-5 w-5 text-primary" />
                <CardTitle>Doctor Information</CardTitle>
              </div>
              <CardDescription>Details of the primary pathologist signing the reports.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="doctorName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Doctor Name</FormLabel>
                      <FormControl><Input placeholder="Dr. Jane Doe" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="doctorQualification"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Qualifications</FormLabel>
                      <FormControl><Input placeholder="MBBS, MD (Pathology)" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="doctorRegistration"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Registration Number</FormLabel>
                      <FormControl><Input {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="doctorSignature"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Signature (Base64 Image URL)</FormLabel>
                      <FormControl><Input placeholder="data:image/png;base64,..." {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card/60 backdrop-blur-xl">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Receipt className="h-5 w-5 text-primary" />
                <CardTitle>Regional & Formatting</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="currencySymbol"
                render={({ field }) => (
                  <FormItem className="max-w-[200px]">
                    <FormLabel>Currency Symbol</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="reportFooter"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Report Footer Text</FormLabel>
                    <FormControl><Textarea placeholder="Thank you. Valid for court purposes." {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <div className="flex justify-end pt-4">
            <Button type="submit" size="lg" className="gap-2 px-8" disabled={updateMutation.isPending}>
              <Save className="h-4 w-4" />
              Save Settings
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}