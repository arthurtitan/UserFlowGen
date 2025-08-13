import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface ImportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function ImportModal({ open, onOpenChange }: ImportModalProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const importMutation = useMutation({
    mutationFn: async (file: File) => {
      // Parse CSV client-side and send leads to the API
      const text = await file.text();
      const lines = text.split("\n");
      const headers = lines[0].split(",").map(h => h.trim().toLowerCase());
      
      const leads = [];
      for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        
        const values = line.split(",").map(v => v.trim().replace(/"/g, ""));
        const lead: any = {};
        
        headers.forEach((header, index) => {
          const value = values[index] || "";
          if (header === "name" || header === "nome") lead.name = value;
          else if (header === "email") lead.email = value || null;
          else if (header === "phone" || header === "telefone") lead.phone = value || null;
          else if (header === "source" || header === "origem") lead.source = value || null;
          else if (header === "notes" || header === "observacoes" || header === "observações") lead.notes = value || null;
        });
        
        if (lead.name) {
          leads.push(lead);
        }
      }

      // Import each lead
      const results = [];
      for (const lead of leads) {
        try {
          const response = await apiRequest("POST", "/api/leads", lead);
          results.push(await response.json());
        } catch (error) {
          console.error("Error importing lead:", lead, error);
        }
      }

      return { imported: results.length, total: leads.length };
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      toast({ 
        title: "Importação concluída!", 
        description: `${result.imported} de ${result.total} leads importados com sucesso.` 
      });
      setSelectedFile(null);
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({
        title: "Erro na importação",
        description: error.message || "Não foi possível importar os leads",
        variant: "destructive",
      });
    },
  });

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && (file.type === "text/csv" || file.name.endsWith(".csv"))) {
      setSelectedFile(file);
    } else {
      toast({
        title: "Formato inválido",
        description: "Por favor, selecione um arquivo CSV",
        variant: "destructive",
      });
    }
  };

  const handleImport = () => {
    if (selectedFile) {
      importMutation.mutate(selectedFile);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Importar Leads</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
            <div className="space-y-2">
              <div className="text-3xl text-gray-400">📁</div>
              <p className="text-sm text-gray-600">
                {selectedFile ? selectedFile.name : "Selecione seu arquivo CSV"}
              </p>
              <p className="text-xs text-gray-500">Formato aceito: CSV (máx. 10MB)</p>
              <input
                type="file"
                accept=".csv"
                onChange={handleFileSelect}
                className="hidden"
                id="file-input"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => document.getElementById("file-input")?.click()}
              >
                Selecionar Arquivo
              </Button>
            </div>
          </div>
          
          <div className="bg-blue-50 p-4 rounded-md">
            <h4 className="font-medium text-blue-900 mb-2">Formato do arquivo:</h4>
            <ul className="text-sm text-blue-700 space-y-1">
              <li>• <strong>Obrigatórios:</strong> name (ou nome)</li>
              <li>• <strong>Opcionais:</strong> email, phone (ou telefone), source (ou origem), notes (ou observações)</li>
              <li>• Primeira linha deve conter os cabeçalhos</li>
            </ul>
          </div>
          
          <div className="flex justify-end space-x-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={handleImport}
              disabled={!selectedFile || importMutation.isPending}
            >
              {importMutation.isPending ? "Importando..." : "Importar"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}