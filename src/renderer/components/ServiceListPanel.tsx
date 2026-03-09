import React, { useState } from 'react';
import { Plus, Trash2, Folder, ChevronRight, Settings, CheckSquare, Square } from 'lucide-react';
import { ServiceItem } from '@/types/swagger';
import { cn } from '@/utils/cn';

interface ServiceListPanelProps {
    services: ServiceItem[];
    selectedServiceId: string | null;
    checkedServiceIds: string[];
    onSelect: (service: ServiceItem) => void;
    onCheck: (id: string, checked: boolean) => void;
    onAdd: (name: string, baseUrl: string) => void;
    onRemove: (id: string) => void;
}

const ServiceListPanel: React.FC<ServiceListPanelProps> = ({
    services,
    selectedServiceId,
    checkedServiceIds,
    onSelect,
    onCheck,
    onAdd,
    onRemove,
}) => {
    const [isAdding, setIsAdding] = useState(false);
    const [newName, setNewName] = useState('');
    const FIXED_BASE_URL = 'http://dev.console.trombone.okestro.cloud';

    const handleAdd = () => {
        if (newName) {
            onAdd(newName, FIXED_BASE_URL);
            setNewName('');
            setIsAdding(false);
        }
    };

    return (
        <div className="flex flex-col h-full bg-sidebar">
            {/* Header */}
            <div className="p-4 flex items-center justify-between border-b border-sidebar-border bg-sidebar-accent/50">
                <h2 className="text-sm font-semibold text-sidebar-foreground flex items-center gap-2">
                    <Folder className="w-4 h-4" />
                    Services
                </h2>
                <button
                    onClick={() => setIsAdding(!isAdding)}
                    className="p-1 hover:bg-sidebar-accent rounded-md transition-colors"
                    title="Add Service"
                >
                    <Plus className="w-4 h-4" />
                </button>
            </div>

            {/* Add Form */}
            {isAdding && (
                <div className="p-4 border-b border-sidebar-border bg-sidebar-accent/30 space-y-2">
                    <input
                        autoFocus
                        type="text"
                        placeholder="Service Name (e.g. auth)"
                        className="w-full px-2 py-1 text-xs border border-sidebar-border rounded bg-background"
                        value={newName}
                        onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
                        onChange={(e) => setNewName(e.target.value)}
                    />
                    <div className="text-[9px] text-muted-foreground opacity-50 px-1 truncate">
                        Target: {FIXED_BASE_URL}
                    </div>
                    <div className="flex gap-2 pt-1">
                        <button
                            onClick={handleAdd}
                            className="flex-1 px-2 py-1 bg-primary text-primary-foreground text-xs rounded hover:opacity-90 font-bold"
                        >
                            Add Service
                        </button>
                        <button
                            onClick={() => setIsAdding(false)}
                            className="px-2 py-1 bg-secondary text-secondary-foreground text-xs rounded hover:bg-secondary/80"
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            )}

            {/* List */}
            <div className="flex-1 overflow-y-auto py-2">
                {services.length === 0 ? (
                    <div className="p-4 text-xs text-sidebar-foreground/50 text-center italic">
                        등록된 서비스가 없습니다.
                    </div>
                ) : (
                    services.map((service) => {
                        const isChecked = checkedServiceIds.includes(service.id);
                        return (
                            <div
                                key={service.id}
                                className={cn(
                                    "group flex items-center px-4 py-2 cursor-pointer transition-colors relative",
                                    selectedServiceId === service.id
                                        ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                                        : 'hover:bg-sidebar-accent/50 text-sidebar-foreground/80'
                                )}
                                onClick={() => onSelect(service)}
                            >
                                {selectedServiceId === service.id && (
                                    <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary" />
                                )}

                                {/* Checkbox */}
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onCheck(service.id, !isChecked);
                                    }}
                                    className={cn(
                                        "mr-3 transition-colors",
                                        isChecked ? "text-primary" : "text-muted-foreground/30 group-hover:text-muted-foreground/60"
                                    )}
                                >
                                    {isChecked ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                                </button>

                                <div className="flex-1 min-w-0 pr-2">
                                    <div className="text-xs font-medium truncate">{service.name}</div>
                                    <div className="text-[10px] opacity-60 truncate">{service.baseUrl}</div>
                                </div>

                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onRemove(service.id);
                                    }}
                                    className="opacity-0 group-hover:opacity-100 p-1 hover:text-destructive transition-all"
                                    title="Remove"
                                >
                                    <Trash2 className="w-3 h-3" />
                                </button>
                                <ChevronRight className={cn(
                                    "w-3 h-3 opacity-20 ml-1 transition-opacity",
                                    selectedServiceId === service.id && "opacity-100"
                                )} />
                            </div>
                        );
                    })
                )}
            </div>

            {/* Footer Info */}
            <div className="p-4 border-t border-sidebar-border mt-auto h-12 flex items-center">
                <div className="flex items-center justify-between w-full">
                    <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                        <Settings className="w-3 h-3" />
                        <span>v1.0.0</span>
                    </div>
                    {checkedServiceIds.length > 0 && (
                        <span className="text-[10px] font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded-full">
                            {checkedServiceIds.length} Selected
                        </span>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ServiceListPanel;
