import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

const interactionSchema = z.object({
  date: z.string(),
  description: z.string().min(5, "Descrição deve ter pelo menos 5 caracteres"),
});

interface AddInteractionModalProps {
  leadId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function AddInteractionModal({ leadId, open, onOpenChange }: AddInteractionModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm({
    resolver: zodResolver(interactionSchema),
    defaultValues: {
      date: new Date().toISOString().slice(0, 16), // Current datetime in HTML format
      description: "",
    },
  });

  const createInteractionMutation = useMutation({
    mutationFn: async (data: z.infer<typeof interactionSchema>) => {
      const response = await apiRequest("POST", `/api/leads/${leadId}/interactions`, {
        date: new Date(data.date).toISOString(),
        description: data.description,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leads", leadId, "interactions"] });
      toast({ title: "Interação adicionada com sucesso!" });
      form.reset({
        date: new Date().toISOString().slice(0, 16),
        description: "",
      });
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao adicionar interação",
        description: error.message || "Não foi possível adicionar a interação",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: z.infer<typeof interactionSchema>) => {
    createInteractionMutation.mutate(data);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Adicionar Interação</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <Label htmlFor="date">Data e Hora</Label>
            <Input
              id="date"
              type="datetime-local"
              {...form.register("date")}
            />
          </div>

          <div>
            <Label htmlFor="description">Descrição *</Label>
            <Textarea
              id="description"
              {...form.register("description")}
              placeholder="Descreva a interação com o lead..."
              rows={4}
            />
            {form.formState.errors.description && (
              <p className="text-sm text-red-600 mt-1">
                {form.formState.errors.description.message}
              </p>
            )}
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
              type="submit"
              disabled={createInteractionMutation.isPending}
            >
              {createInteractionMutation.isPending ? "Salvando..." : "Salvar Interação"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}