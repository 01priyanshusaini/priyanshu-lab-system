import { useState, useRef } from "react";
import { Download, Upload, AlertTriangle, Trash2 } from "lucide-react";
import { exportBackup, useImportBackup, useResetDatabase } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";

export default function Backup() {
  const [isExporting, setIsExporting] = useState(false);
  const importMutation = useImportBackup();
  const resetMutation = useResetDatabase();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isResetOpen, setIsResetOpen] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState("");

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const data = await exportBackup();
      const json = JSON.stringify(data, null, 2);
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `pathlab-backup-${new Date().toISOString().split("T")[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast({ title: "Backup exported successfully" });
    } catch (err) {
      toast({ title: "Export failed", description: String(err), variant: "destructive" });
    } finally {
      setIsExporting(false);
    }
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        importMutation.mutate({ data: json }, {
          onSuccess: () => {
            queryClient.invalidateQueries();
            toast({ title: "Data imported successfully" });
          },
          onError: () => {
            toast({ title: "Import failed", description: "Invalid backup format.", variant: "destructive" });
          }
        });
      } catch (err) {
        toast({ title: "Import failed", description: "File must be valid JSON.", variant: "destructive" });
      }
      if (fileInputRef.current) fileInputRef.current.value = "";
    };
    reader.readAsText(file);
  };

  const handleReset = () => {
    if (resetConfirmText !== "DELETE ALL") return;
    
    resetMutation.mutate({ data: { confirmation: "DELETE ALL" } }, {
      onSuccess: () => {
        queryClient.clear();
        setIsResetOpen(false);
        setResetConfirmText("");
        toast({ title: "Database reset completely" });
      }
    });
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Backup & Restore</h1>
        <p className="text-muted-foreground">Export your data safely or restore from a previous backup.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="bg-card/60 backdrop-blur-xl border-primary/20">
          <CardHeader>
            <CardTitle>Export Backup</CardTitle>
            <CardDescription>Download a complete snapshot of all lab data including patients, tests, visits, and settings.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={handleExport} disabled={isExporting} className="w-full gap-2">
              <Download className="h-4 w-4" />
              Download Backup JSON
            </Button>
          </CardContent>
        </Card>

        <Card className="bg-card/60 backdrop-blur-xl">
          <CardHeader>
            <CardTitle>Import Data</CardTitle>
            <CardDescription>Restore the database from a previously exported JSON backup file. This replaces existing data.</CardDescription>
          </CardHeader>
          <CardContent>
            <input 
              type="file" 
              accept=".json" 
              className="hidden" 
              ref={fileInputRef}
              onChange={handleFileChange}
            />
            <Button onClick={handleImportClick} disabled={importMutation.isPending} variant="secondary" className="w-full gap-2">
              <Upload className="h-4 w-4" />
              Upload Backup File
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card className="border-destructive/50 bg-destructive/5 mt-12">
        <CardHeader>
          <div className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-5 w-5" />
            <CardTitle>Danger Zone</CardTitle>
          </div>
          <CardDescription>Irreversible actions that destroy data.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="destructive" onClick={() => setIsResetOpen(true)} className="gap-2">
            <Trash2 className="h-4 w-4" />
            Reset Entire Database
          </Button>
        </CardContent>
      </Card>

      <AlertDialog open={isResetOpen} onOpenChange={setIsResetOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-destructive">Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete ALL patients, tests, visits, bills, and reports from the system.
              <br /><br />
              To confirm, type <strong>DELETE ALL</strong> below:
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-4">
            <Input 
              value={resetConfirmText}
              onChange={(e) => setResetConfirmText(e.target.value)}
              placeholder="DELETE ALL"
              className="border-destructive focus-visible:ring-destructive"
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setResetConfirmText("")}>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleReset} 
              disabled={resetConfirmText !== "DELETE ALL" || resetMutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Wipe Database
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}