import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { Lead } from "@shared/schema";

interface LeadCardProps {
  lead: Lead;
  onClick: () => void;
  isDragging?: boolean;
}

const sourceColors = {
  website: "bg-blue-100 text-blue-800",
  facebook: "bg-blue-100 text-blue-800",
  google: "bg-yellow-100 text-yellow-800",
  referencia: "bg-green-100 text-green-800",
  default: "bg-gray-100 text-gray-800",
};

export default function LeadCard({ lead, onClick, isDragging = false }: LeadCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging: sortableIsDragging,
  } = useSortable({ id: lead.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: sortableIsDragging ? 0.5 : 1,
  };

  const sourceColor = sourceColors[lead.source as keyof typeof sourceColors] || sourceColors.default;
  
  const timeAgo = lead.createdAt 
    ? formatDistanceToNow(new Date(lead.createdAt), { 
        addSuffix: true, 
        locale: ptBR 
      })
    : "";

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      className={`bg-white border border-gray-200 rounded-lg p-3 shadow-sm hover:shadow-md transition-shadow cursor-pointer ${
        isDragging ? "rotate-3 shadow-lg" : ""
      }`}
      onClick={onClick}
    >
      <div className="flex justify-between items-start mb-2">
        <h4 className="font-medium text-gray-900 truncate flex-1 mr-2">{lead.name}</h4>
        <span className="text-xs text-gray-500 whitespace-nowrap">{timeAgo}</span>
      </div>
      
      {lead.email && (
        <p className="text-sm text-gray-600 mb-2 truncate">{lead.email}</p>
      )}
      
      <div className="flex items-center justify-between">
        {lead.source && (
          <span className={`text-xs px-2 py-1 rounded ${sourceColor}`}>
            {lead.source.charAt(0).toUpperCase() + lead.source.slice(1)}
          </span>
        )}
        <div
          {...listeners}
          className="text-gray-400 hover:text-gray-600 cursor-grab active:cursor-grabbing p-1"
          onClick={(e) => e.stopPropagation()}
        >
          ⋮⋮
        </div>
      </div>
    </div>
  );
}