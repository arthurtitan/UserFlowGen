import { useMutation, useQueryClient } from "@tanstack/react-query";
import { DndContext, DragEndEvent, DragOverlay, DragStartEvent, closestCenter, useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { useState } from "react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import LeadCard from "./lead-card";
import type { Lead } from "@shared/schema";

interface KanbanBoardProps {
  leads: Lead[];
  onLeadClick: (lead: Lead) => void;
}

const stages = [
  { id: "novo", title: "Novo", color: "bg-blue-50", dotColor: "bg-blue-500" },
  { id: "em_contato", title: "Em Contato", color: "bg-purple-50", dotColor: "bg-purple-500" },
  { id: "negociacao", title: "Negociação", color: "bg-orange-50", dotColor: "bg-orange-500" },
  { id: "fechado", title: "Fechado", color: "bg-green-50", dotColor: "bg-green-500" },
  { id: "perdido", title: "Perdido", color: "bg-red-50", dotColor: "bg-red-500" },
];

// Droppable stage component
function DroppableStage({ stage, children }: { stage: { id: string; title: string; color: string; dotColor: string }; children: React.ReactNode }) {
  const { setNodeRef } = useDroppable({
    id: stage.id,
  });

  return (
    <div
      ref={setNodeRef}
      className="bg-white rounded-lg shadow-sm border border-gray-200 flex flex-col"
    >
      {children}
    </div>
  );
}

export default function KanbanBoard({ leads, onLeadClick }: KanbanBoardProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const updateLeadMutation = useMutation({
    mutationFn: async ({ id, stage }: { id: string; stage: string }) => {
      const response = await apiRequest("PUT", `/api/leads/${id}`, { stage });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      toast({ title: "Lead atualizado com sucesso!" });
    },
    onError: () => {
      toast({
        title: "Erro ao atualizar lead",
        description: "Não foi possível mover o lead",
        variant: "destructive",
      });
    },
  });

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    
    if (!over) {
      setActiveId(null);
      return;
    }
    
    const leadId = active.id as string;
    const newStage = over.id as string;
    
    if (stages.find(s => s.id === newStage)) {
      updateLeadMutation.mutate({ id: leadId, stage: newStage });
    }
    
    setActiveId(null);
  };

  const getLeadsByStage = (stage: string) => {
    return leads.filter(lead => lead.stage === stage);
  };

  const activeLead = activeId ? leads.find(lead => lead.id === activeId) : null;

  return (
    <DndContext 
      onDragStart={handleDragStart} 
      onDragEnd={handleDragEnd}
      collisionDetection={closestCenter}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 h-[calc(100vh-240px)]">
        {stages.map((stage) => {
          const stageLeads = getLeadsByStage(stage.id);
          
          return (
            <DroppableStage key={stage.id} stage={stage}>
              <div className={`p-4 border-b border-gray-200 ${stage.color}`}>
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-gray-900 flex items-center">
                    <div className={`w-3 h-3 ${stage.dotColor} rounded-full mr-2`}></div>
                    {stage.title}
                  </h3>
                  <span className="text-sm text-gray-500 bg-white px-2 py-1 rounded">
                    {stageLeads.length}
                  </span>
                </div>
              </div>
              
              <SortableContext items={stageLeads.map(lead => lead.id)} strategy={verticalListSortingStrategy}>
                <div className="p-4 flex-1 overflow-y-auto space-y-3 min-h-[200px]">
                  {stageLeads.map((lead) => (
                    <LeadCard
                      key={lead.id}
                      lead={lead}
                      onClick={() => onLeadClick(lead)}
                    />
                  ))}
                  {stageLeads.length === 0 && (
                    <div className="text-center text-gray-500 py-8">
                      <p className="text-sm">Nenhum lead neste estágio</p>
                    </div>
                  )}
                </div>
              </SortableContext>
            </DroppableStage>
          );
        })}
      </div>
      
      <DragOverlay>
        {activeLead ? (
          <LeadCard lead={activeLead} onClick={() => {}} isDragging />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}