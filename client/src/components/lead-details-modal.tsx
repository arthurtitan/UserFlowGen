import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import AddInteractionModal from "./add-interaction-modal";
import type { Lead, Interaction } from "@shared/schema";

const leadSchema = z.object({
  name: z.string().min(2, "Nome deve ter pelo menos 2 caracteres"),
  email: z.string().email("Email inválido").optional().or(z.literal("")),
  phone: z.string().optional(),
  source: z.string().optional(),
  stage: z.string(),
  notes: z.string().optional(),
});

interface LeadDetailsModalProps {
  lead: Lead;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function LeadDetailsModal({ lead, open, onOpenChange }: LeadDetailsModalProps) {
  const [showAddInteraction, setShowAddInteraction] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm({
    resolver: zodResolver(leadSchema),
    defaultValues: {
      name: lead.name,
      email: lead.email || "",
      phone: lead.phone || "",
      source: lead.source || "",
      stage: lead.stage,
      notes: lead.notes || "",
    },
  });

  const { data: interactions = [] } = useQuery({
    queryKey: ["/api/leads", lead.id, "interactions"],
    enabled: open,
  }) as { data: Interaction[] };

  const updateLeadMutation = useMutation({
    mutationFn: async (data: z.infer<typeof leadSchema>) => {
      const response = await apiRequest("PUT", `/api/leads/${lead.id}`, {
        ...data,
        email: data.email || null,
        phone: data.phone || null,
        source: data.source || null,
        notes: data.notes || null,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      toast({ title: "Lead atualizado com sucesso!" });
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao atualizar lead",
        description: error.message || "Não foi possível atualizar o lead",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: z.infer<typeof leadSchema>) => {
    updateLeadMutation.mutate(data);
  };

  const formatDate = (date: string | Date | null) => {
    if (!date) return "";
    return new Date(date).toLocaleString("pt-BR");
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Detalhes do Lead</DialogTitle>
          </DialogHeader>
          
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Lead Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="name">Nome</Label>
                  <Input id="name" {...form.register("name")} />
                  {form.formState.errors.name && (
                    <p className="text-sm text-red-600 mt-1">
                      {form.formState.errors.name.message}
                    </p>
                  )}
                </div>
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" {...form.register("email")} />
                  {form.formState.errors.email && (
                    <p className="text-sm text-red-600 mt-1">
                      {form.formState.errors.email.message}
                    </p>
                  )}
                </div>
                <div>
                  <Label htmlFor="phone">Telefone</Label>
                  <Input id="phone" {...form.register("phone")} />
                </div>
              </div>
              
              <div className="space-y-4">
                <div>
                  <Label htmlFor="stage">Estágio</Label>
                  <Select
                    value={form.watch("stage")}
                    onValueChange={(value) => form.setValue("stage", value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="novo">Novo</SelectItem>
                      <SelectItem value="em_contato">Em Contato</SelectItem>
                      <SelectItem value="negociacao">Negociação</SelectItem>
                      <SelectItem value="fechado">Fechado</SelectItem>
                      <SelectItem value="perdido">Perdido</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="source">Origem</Label>
                  <Input id="source" {...form.register("source")} readOnly className="bg-gray-50" />
                </div>
                <div>
                  <Label htmlFor="createdAt">Data de Criação</Label>
                  <Input
                    id="createdAt"
                    value={formatDate(lead.createdAt)}
                    readOnly
                    className="bg-gray-50"
                  />
                </div>
              </div>
            </div>

            {/* Observações */}
            <div>
              <Label htmlFor="notes">Observações</Label>
              <Textarea id="notes" {...form.register("notes")} rows={3} />
            </div>

            {/* Histórico de Interações */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h4 className="font-medium text-gray-900">Histórico de Interações</h4>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setShowAddInteraction(true)}
                >
                  <i className="fas fa-plus mr-1"></i>
                  Adicionar
                </Button>
              </div>
              
              <div className="space-y-3 max-h-60 overflow-y-auto">
                {interactions.length === 0 ? (
                  <div className="text-center text-gray-500 py-4">
                    <p className="text-sm">Nenhuma interação registrada</p>
                  </div>
                ) : (
                  interactions.map((interaction: Interaction) => (
                    <div key={interaction.id} className="bg-gray-50 p-3 rounded-md">
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-sm font-medium text-gray-900">
                          Interação
                        </span>
                        <span className="text-xs text-gray-500">
                          {formatDate(interaction.date)}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">{interaction.description}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Action Buttons */}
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
                disabled={updateLeadMutation.isPending}
              >
                {updateLeadMutation.isPending ? "Salvando..." : "Salvar Alterações"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <AddInteractionModal
        leadId={lead.id}
        open={showAddInteraction}
        onOpenChange={setShowAddInteraction}
      />
    </>
  );
}
